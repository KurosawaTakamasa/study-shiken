/*
  ================================================================
  Amplify の秘密の値（secret）を、スクリプトから読み書きする
  ================================================================
  `npx ampx sandbox secret set <名前>` で登録した値は、AWS の SSM Parameter Store
  （設定値を安全にしまっておく AWS のサービス）に、暗号化して保存されています。
  Stripe の設定スクリプトは、ここから秘密鍵を読み、Webhook の署名シークレットをここへ書きます。
  こうすると、秘密の値を画面に表示したり、手で写したりせずに済みます（CLAUDE.md の「絶対に守るルール」3）。

  保存場所（パラメーターの名前）の決まり（Amplify Gen 2）：
    sandbox … /amplify/<package.json の name から記号を除いたもの>/<利用者名>-sandbox-<ランダムな文字>/<秘密の名前>
    ブランチ … /amplify/<Amplify のアプリID>/<ブランチ名>-branch-<ランダムな文字>/<秘密の名前>（そのブランチ専用）
               /amplify/shared/<Amplify のアプリID>/<秘密の名前>（全ブランチ共通。専用のものがなければこちらが使われる）
  sandbox の「ランダムな文字」は外から分からないので、すでに登録済みの STRIPE_SECRET_KEY を探して、その場所を使います。
  ブランチの「ランダムな文字」も外から分からないので、そのブランチに配置された Lambda の環境変数
  AMPLIFY_SSM_ENV_CONFIG（Lambda が秘密を読みに行く場所が書いてある）から読み取ります（branchSecretPrefix）。
  2026-11-11 まで、ブランチ専用の場所を /amplify/<アプリID>/<ブランチ名> だと思い込んで書いていたため、
  main の Webhook の署名シークレットを Lambda が見つけられず、本番の Webhook がすべての通知を断っていた。
*/

import { GetFunctionConfigurationCommand, LambdaClient, ListFunctionsCommand, ListTagsCommand } from "@aws-sdk/client-lambda";
import {
  DescribeParametersCommand,
  GetParameterCommand,
  PutParameterCommand,
  SSMClient,
  type DescribeParametersCommandOutput,
} from "@aws-sdk/client-ssm";

/** 秘密の値の置き場所（フォルダにあたる部分）。例："/amplify/kamokubapp/KurosawaTakamasa-sandbox-9e998d0032" */
export type SecretScope = { region: string; prefix: string };

/**
 * sandbox の秘密の置き場所を探す。
 *
 * @param region AWS のリージョン
 * @param anchor 登録済みのはずの秘密の名前（これが見つかった場所を使う）
 * @throws 見つからない・2つ以上ある（どれか決められない）ときはエラー
 */
export async function findSandboxScope(region: string, anchor = "STRIPE_SECRET_KEY"): Promise<SecretScope> {
  const ssm = new SSMClient({ region });
  const names: string[] = [];
  let next: string | undefined;
  do {
    const res: DescribeParametersCommandOutput = await ssm.send(
      new DescribeParametersCommand({
        ParameterFilters: [{ Key: "Name", Option: "Contains", Values: [`-sandbox-`] }],
        NextToken: next,
      }),
    );
    for (const p of res.Parameters ?? []) if (p.Name?.endsWith(`/${anchor}`)) names.push(p.Name);
    next = res.NextToken;
  } while (next);

  if (names.length === 0) {
    throw new Error(`sandbox の ${anchor} が見つかりません。先に \`npx ampx sandbox secret set ${anchor}\` で登録してください。`);
  }
  if (names.length > 1) throw new Error(`sandbox の ${anchor} が複数あります（${names.join("、")}）`);
  return { region, prefix: names[0].slice(0, -(anchor.length + 1)) };
}

/**
 * ブランチ（Amplify Hosting）の秘密の置き場所。
 * そのブランチ専用の場所に STRIPE_SECRET_KEY があればそこを、なければ全ブランチ共通の場所を使います
 * （Amplify も、専用のものがなければ共通のものを Lambda に渡すため）。
 *
 * @param region AWS のリージョン
 * @param appId Amplify のアプリID（例："d2qyfr6ai85ouq"）
 * @param branch ブランチ名（例："dev"）
 */
export async function branchScope(region: string, appId: string, branch: string): Promise<SecretScope> {
  const own: SecretScope = { region, prefix: await branchSecretPrefix(region, appId, branch) };
  if (await getSecret(own, "STRIPE_SECRET_KEY")) return own;
  return { region, prefix: `/amplify/shared/${appId}` };
}

/**
 * ブランチ専用の秘密の置き場所（/amplify/<アプリID>/<ブランチ名>-branch-<ランダムな文字>）を、
 * そのブランチに配置された Lambda（stripeWebhook）の環境変数 AMPLIFY_SSM_ENV_CONFIG から読み取る。
 *
 * Lambda は、この環境変数に書かれた場所から秘密を読みます。同じ場所を使えば、取り違えが起きません。
 * どの Lambda がどのブランチのものかは、Amplify が付ける名札（タグ）の amplify:app-id と amplify:branch-name で見分けます。
 *
 * @throws そのブランチの stripeWebhook が見つからない（まだデプロイしていない）ときはエラー
 */
export async function branchSecretPrefix(region: string, appId: string, branch: string): Promise<string> {
  const lambda = new LambdaClient({ region });
  let marker: string | undefined;
  do {
    const res = await lambda.send(new ListFunctionsCommand({ Marker: marker }));
    for (const fn of res.Functions ?? []) {
      if (!fn.FunctionName?.includes("stripeWebhook") || !fn.FunctionArn) continue;
      const { Tags } = await lambda.send(new ListTagsCommand({ Resource: fn.FunctionArn }));
      if (Tags?.["amplify:app-id"] !== appId || Tags?.["amplify:branch-name"] !== branch) continue;
      const cfg = await lambda.send(new GetFunctionConfigurationCommand({ FunctionName: fn.FunctionName }));
      const ssmConfig = JSON.parse(cfg.Environment?.Variables?.AMPLIFY_SSM_ENV_CONFIG ?? "{}") as Record<
        string,
        { path?: string }
      >;
      const path = ssmConfig.STRIPE_WEBHOOK_SECRET?.path;
      if (!path) throw new Error(`${fn.FunctionName} の AMPLIFY_SSM_ENV_CONFIG に STRIPE_WEBHOOK_SECRET の置き場所がありません`);
      return path.slice(0, path.lastIndexOf("/"));
    }
    marker = res.NextMarker;
  } while (marker);
  throw new Error(`ブランチ ${branch} の stripeWebhook が見つかりません（先にデプロイしてください）`);
}

/**
 * 秘密の値を読む（暗号化を解いて読む）。値は呼び出し側でだけ使い、表示しないこと。
 *
 * @returns 値。登録されていなければ null
 */
export async function getSecret(scope: SecretScope, name: string): Promise<string | null> {
  const ssm = new SSMClient({ region: scope.region });
  try {
    const res = await ssm.send(new GetParameterCommand({ Name: `${scope.prefix}/${name}`, WithDecryption: true }));
    return res.Parameter?.Value ?? null;
  } catch (e) {
    if ((e as { name?: string }).name === "ParameterNotFound") return null;
    throw e;
  }
}

/**
 * 秘密の値を書く（暗号化して保存。同じ名前があれば上書き）。
 * SecureString ＝ SSM が暗号化して保存する種類の値。
 */
export async function putSecret(scope: SecretScope, name: string, value: string): Promise<void> {
  const ssm = new SSMClient({ region: scope.region });
  await ssm.send(
    new PutParameterCommand({ Name: `${scope.prefix}/${name}`, Value: value, Type: "SecureString", Overwrite: true }),
  );
}
