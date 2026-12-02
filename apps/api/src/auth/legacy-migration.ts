/*
  ================================================================
  今の Cognito の利用者を、初めてログインしたときに移す（Cloudflare 移行の CF-3。計画書の D2・D5）
  ================================================================
  ログイン（/auth/sign-in/email）の前に呼ばれます（auth/index.ts のフック）。

  ■ 流れ
    1. 新しいログインの表に、そのメールアドレスの「パスワードの記録（account の credential）」があれば、何もしない
       （もう移った人・新しく登録した人。ふつうにログインの処理へ進む）
    2. なければ、入力されたメールアドレスとパスワードを、今の Cognito で確かめる（lib/cognito-srp.ts）
    3. 正しければ、
       - 利用者（user）がまだなければ作る。ID は Cognito の sub をそのまま使う
         （記録の表の userId は sub なので、書きかえずにそのまま本人の記録になる）
       - 入力されたパスワードを、Better Auth の方式でハッシュにして、パスワードの記録を作る
    4. そのあと Better Auth のふつうのログインの処理が動き、今作ったパスワードの記録で、ログインできる
    Cognito で確かめられなければ何もしません。ふつうのログインの処理が「メールアドレスかパスワードが違います」と返します。

  ■ 記録を移すとき（CF-9）との関係
    切り替えのときに、Cognito の利用者の一覧から、user の表に「パスワードなし」で利用者を入れておきます（ID は sub）。
    その人が初めてログインすると、ここでパスワードの記録が足されます。パスワードを忘れた人は、
    パスワードの再設定（確認コード）でも、パスワードの記録が作られて入れるようになります。

  ■ 安全のための決まり
    - 表の利用者の ID と、Cognito の sub が違うとき（ありえないはずの食い違い）は、移さずにログに残す
      （別の人の記録に入ってしまうのを防ぐ。ログには ID やメールアドレスを書かない）
    - パスワードの記録は「1人に1つ」（表の UNIQUE）。同じ人が同時に2回ログインしても、2つめは作られない
*/

import type { GenericEndpointContext } from "better-auth";

import type { LegacyVerifier } from "../lib/cognito-srp";

/**
 * まだ移っていない利用者なら、今の Cognito でパスワードを確かめて移す。
 *
 * @param ctx Better Auth の入口の情報（本文・表を読み書きする部品・パスワードのハッシュの部品）
 * @param verify 今の Cognito でメールアドレスとパスワードを確かめる関数
 */
export async function migrateFromCognito(ctx: GenericEndpointContext, verify: LegacyVerifier): Promise<void> {
  const body = (ctx.body ?? {}) as { email?: unknown; password?: unknown };
  if (typeof body.email !== "string" || typeof body.password !== "string") return;
  const email = body.email.trim().toLowerCase();
  const password = body.password;
  const db = ctx.context.internalAdapter;

  // 1. もうパスワードの記録があれば、移す必要はない
  const found = await db.findUserByEmail(email, { includeAccounts: true });
  if (found?.accounts.some((a) => a.providerId === "credential")) return;

  /*
    2. 今の Cognito で確かめる。
    Cognito への問い合わせや計算が失敗しても（通信の失敗・思いがけない応答など）、ログイン全体を 500 にはせず、
    「確かめられなかった」として、ふつうのログインの処理に進める（移っていない人は「違います」になる）。
    原因を探せるように、エラーの種類と文をログに残す（文は Cognito かこのプログラムが決めたもので、パスワードやメールアドレスは入らない）
  */
  let legacy: Awaited<ReturnType<LegacyVerifier>>;
  try {
    legacy = await verify(email, password);
  } catch (e) {
    console.error("Cognito での確かめに失敗しました", (e as Error).name, (e as Error).message);
    return;
  }
  if (!legacy) return;

  // 3. 利用者を用意する
  let userId: string;
  if (found) {
    if (found.user.id !== legacy.sub) {
      console.warn("Cognito から移せませんでした（利用者の ID が食い違っています）");
      return;
    }
    userId = found.user.id;
    // Cognito でログインできた ＝ メールアドレスの確認は済んでいる
    if (!found.user.emailVerified) await db.updateUser(userId, { emailVerified: true });
  } else {
    // 同じ sub の利用者が、別のメールアドレスでいる（Cognito 側でメールアドレスを変えたあと、など）なら、移さない
    if (await db.findUserById(legacy.sub)) {
      console.warn("Cognito から移せませんでした（同じ ID の利用者が、別のメールアドレスでいます）");
      return;
    }
    // 2つめの引数は「どの方法で作られた利用者か」（Better Auth の決まり）。メールアドレスとパスワードで作る
    await db.createUser(
      { id: legacy.sub, email, name: "", emailVerified: true, role: legacy.isAdmin ? "admin" : "user" },
      { method: "email-password" },
    );
    userId = legacy.sub;
  }

  // パスワードの記録を作る（accountId は Better Auth の決まりで、利用者の ID と同じ値）
  try {
    await db.linkAccount({
      userId,
      providerId: "credential",
      accountId: userId,
      password: await ctx.context.password.hash(password),
    });
  } catch {
    // 同時に来たもう1つのログインが先に作った（UNIQUE でぶつかった）。それを使えばよいので、何もしない
  }
}
