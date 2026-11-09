/*
  ================================================================
  Stripe の設定（npm run stripe:setup）
  ================================================================
  docs/spec/04-billing.md 3章。Stripe（テストモード）に、次のものを作ります。

    商品                 「科目B演習 プレミアム」
    価格（月額）          500円／月、lookup_key: monthly_500
    価格（3か月パック）   1,200円（1回払い）、lookup_key: pass_90d_1200
    Webhook の登録先      stripeWebhook（Lambda）の URL。受け取る通知は shared/billing.ts の WEBHOOK_EVENTS

  ■ 何度実行しても同じ結果になる（冪等性）
    冪等性（べきとうせい）＝ 同じ処理を何回やっても、結果が同じになること。
    商品は印（metadata）、価格は lookup_key、Webhook は URL で「もう作ってあるか」を探し、あれば作り直しません。
    価格の金額が仕様と違っていたら、黙って直さずに止めます（Stripe の価格は金額を変えられず、
    作り直すと「どちらが正しい価格か」が分かりにくくなるため。直し方は開発者と相談する）。

  ■ 秘密の値の扱い（CLAUDE.md の「絶対に守るルール」3・4）
    - Stripe の秘密鍵は、sandbox に登録した STRIPE_SECRET_KEY（SSM）から読みます。画面には出しません。
    - テストモードの鍵（sk_test_・rk_test_）でなければ、何もせずに止めます（本番の設定は開発者が手作業で行う）。
    - Webhook を新しく登録すると、Stripe が「署名シークレット」（whsec_…）を1回だけ返します。
      これも画面には出さず、SSM の STRIPE_WEBHOOK_SECRET に直接保存します。
      保存したあと、Lambda に反映するには sandbox をデプロイし直します（npx ampx sandbox --once）。

  使い方：
    npm run stripe:setup                                  … sandbox（amplify_outputs.json の Webhook の URL を登録）
    npm run stripe:setup -- --target dev --app-id <ID> --outputs <dev の amplify_outputs.json>
                                                          … Amplify Hosting の dev ブランチ
*/

import path from "node:path";

import Stripe from "stripe";

import {
  PLAN_CHECKOUT_MODES,
  PLAN_LOOKUP_KEYS,
  PLAN_PRICES,
  PRODUCT_METADATA,
  STRIPE_API_VERSION,
  WEBHOOK_EVENTS,
  type Plan,
} from "../shared/billing";

import { readAmplifyOutputs } from "./lib/amplify-outputs";
import { branchScope, findSandboxScope, getSecret, putSecret, type SecretScope } from "./lib/amplify-secrets";

/** コマンドラインの引数を読む */
function parseArgs(argv: string[]) {
  const get = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const target = get("--target") ?? "sandbox";
  if (target !== "sandbox" && target !== "dev") {
    // 本番（main）は、開発者がダッシュボードで確かめながら手作業で行う（04-billing.md 3章）
    throw new Error("--target は sandbox か dev です（本番の設定はこのスクリプトでは行いません）");
  }
  return { target, appId: get("--app-id"), outputs: get("--outputs") };
}

/**
 * 商品を探し、なければ作る。
 * 商品には印（metadata）を付けておき、それで探します（名前は変えることがあるため）。
 */
async function ensureProduct(stripe: Stripe): Promise<Stripe.Product> {
  /*
    一覧（list）を端から読んで、印で探します。
    Stripe には検索（search）もありますが、作ったばかりの商品が検索に出てくるまで少し時間がかかるため、
    続けて2回実行すると「まだない」と判断して二重に作ってしまうおそれがあります。
    for await ＝ 一覧の続き（次のページ）を、自動で読みながら1件ずつ取り出す書き方。
  */
  for await (const p of stripe.products.list({ active: true, limit: 100 })) {
    if (p.metadata.app === PRODUCT_METADATA.app && p.metadata.product === PRODUCT_METADATA.product) {
      console.log(`商品：作成済み（${p.id}）`);
      return p;
    }
  }
  const product = await stripe.products.create({
    name: "科目B演習 プレミアム",
    metadata: { ...PRODUCT_METADATA },
  });
  console.log(`商品：作りました（${product.id}）`);
  return product;
}

/**
 * プランの価格を探し、なければ作る。
 *
 * @param stripe Stripe の API を呼ぶ道具
 * @param product 商品
 * @param plan プラン
 * @returns 価格
 * @throws 同じ lookup_key の価格が、仕様と違う金額・種類だったらエラー
 */
async function ensurePrice(stripe: Stripe, product: Stripe.Product, plan: Plan): Promise<Stripe.Price> {
  const lookupKey = PLAN_LOOKUP_KEYS[plan];
  const amount = PLAN_PRICES[plan];
  const recurring = PLAN_CHECKOUT_MODES[plan] === "subscription";

  const found = await stripe.prices.list({ lookup_keys: [lookupKey], active: true });
  const existing = found.data[0];
  if (existing) {
    const ok =
      existing.unit_amount === amount &&
      existing.currency === "jpy" &&
      (recurring ? existing.recurring?.interval === "month" : existing.recurring === null);
    if (!ok) {
      throw new Error(
        `価格 ${lookupKey}（${existing.id}）が仕様と違います（${existing.unit_amount} ${existing.currency}）。` +
          "Stripe のダッシュボードで確かめてください。",
      );
    }
    console.log(`価格 ${lookupKey}：作成済み（${existing.id}）`);
    return existing;
  }

  const price = await stripe.prices.create({
    product: product.id,
    currency: "jpy",
    unit_amount: amount, // 日本円は小数のない通貨なので、500円は 500（50000 ではない）
    lookup_key: lookupKey,
    ...(recurring ? { recurring: { interval: "month" as const } } : {}),
  });
  console.log(`価格 ${lookupKey}：作りました（${price.id}、${amount}円${recurring ? "／月" : ""}）`);
  return price;
}

/**
 * Webhook の登録先を探し、なければ作る。あれば、受け取る通知の種類をそろえる。
 * 新しく作ったときだけ、署名シークレットを SSM に保存する。
 *
 * @returns 署名シークレットを新しく保存したか（保存したら、デプロイし直しが必要）
 */
async function ensureWebhook(stripe: Stripe, url: string, scope: SecretScope): Promise<boolean> {
  const events = [...WEBHOOK_EVENTS];
  const all = await stripe.webhookEndpoints.list({ limit: 100 });
  const existing = all.data.find((w) => w.url === url);

  if (existing) {
    await stripe.webhookEndpoints.update(existing.id, { enabled_events: events, disabled: false });
    console.log(`Webhook：登録済み（${existing.id}）。受け取る通知の種類をそろえました`);
    // 署名シークレットが SSM にまだなければ、作り直すしかない（Stripe は作ったときにしか返さない）
    if (!(await getSecret(scope, "STRIPE_WEBHOOK_SECRET"))) {
      throw new Error(
        "Webhook は登録済みですが、署名シークレットが保存されていません。" +
          "Stripe のダッシュボードでこの Webhook を消してから、もう一度実行してください。",
      );
    }
    return false;
  }

  const created = await stripe.webhookEndpoints.create({
    url,
    enabled_events: events,
    api_version: STRIPE_API_VERSION, // 通知の中身の形も、アプリと同じ API バージョンにそろえる
    description: "科目B演習（kamokub）の権利の更新",
  });
  if (!created.secret) throw new Error("Webhook の署名シークレットが返りませんでした");
  await putSecret(scope, "STRIPE_WEBHOOK_SECRET", created.secret); // 画面には出さない
  console.log(`Webhook：登録しました（${created.id}）。署名シークレットを ${scope.prefix}/STRIPE_WEBHOOK_SECRET に保存しました`);
  return true;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const outputs = readAmplifyOutputs(args.outputs ? path.resolve(args.outputs) : undefined);
  const region = outputs.auth.aws_region;

  // 秘密の値の置き場所（sandbox か、dev ブランチか）
  let scope: SecretScope;
  if (args.target === "sandbox") {
    if (outputs.custom.backendType !== "sandbox") throw new Error("amplify_outputs.json が sandbox のものではありません");
    scope = await findSandboxScope(region);
  } else {
    if (!args.appId) throw new Error("--target dev には --app-id（Amplify のアプリID）が必要です");
    if (outputs.custom.branchName !== "dev") throw new Error("amplify_outputs.json が dev ブランチのものではありません");
    scope = await branchScope(region, args.appId, "dev");
  }

  const key = await getSecret(scope, "STRIPE_SECRET_KEY");
  if (!key) throw new Error(`${scope.prefix}/STRIPE_SECRET_KEY が登録されていません`);
  // テストモードの鍵だけを使う（本番の鍵なら、何もせずに止める）
  if (!key.startsWith("sk_test_") && !key.startsWith("rk_test_")) {
    throw new Error("STRIPE_SECRET_KEY がテストモードの鍵ではありません。このスクリプトはテストモードでだけ動きます");
  }

  const stripe = new Stripe(key, { apiVersion: STRIPE_API_VERSION });
  console.log(`Stripe（テストモード）の設定を確かめます。秘密の値の置き場所：${scope.prefix}`);

  const product = await ensureProduct(stripe);
  await ensurePrice(stripe, product, "monthly");
  await ensurePrice(stripe, product, "pass");

  const webhookUrl = (outputs.custom as { stripeWebhookUrl?: string }).stripeWebhookUrl;
  if (!webhookUrl) {
    console.log("Webhook：amplify_outputs.json に URL がないので、登録を飛ばしました（stripeWebhook をデプロイしてから、もう一度実行）");
    return;
  }
  const saved = await ensureWebhook(stripe, webhookUrl, scope);
  if (saved) {
    console.log(
      args.target === "sandbox"
        ? "→ Lambda に反映するため、`npx ampx sandbox --once` でデプロイし直してください。"
        : "→ Lambda に反映するため、Amplify Hosting の dev ブランチをビルドし直してください。",
    );
  }
}

main().catch((e: unknown) => {
  console.error((e as Error).message);
  process.exit(1);
});
