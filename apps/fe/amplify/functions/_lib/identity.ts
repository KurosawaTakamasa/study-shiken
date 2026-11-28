/*
  ================================================================
  「だれが呼んだか」を取り出す（Lambda で共通）
  ================================================================
  AppSync から Lambda が呼ばれるとき、event.identity に「呼んだ人」の情報が入っています。
    - ログインしている人（userPool）… sub（利用者ごとの ID）などが入る
    - ゲスト（identityPool）       … sub はなく、ゲスト用の ID（cognitoIdentityId）などが入る

  ここで取り出した sub だけを「本人の ID」として使います。
  画面から送られてくる値（引数）に userId を入れさせないのは、他人の ID を名乗れてしまうためです。
*/

/**
 * ログインしている人の sub を返す。ゲストなら null。
 *
 * @param identity event.identity（AppSync が入れたもの。画面からは書き換えられない）
 */
export function subOf(identity: unknown): string | null {
  if (identity && typeof identity === "object" && "sub" in identity) {
    const sub = (identity as { sub?: unknown }).sub;
    if (typeof sub === "string" && sub.length > 0) return sub;
  }
  return null;
}

/**
 * ログインしている人の sub を返す。ゲストならエラーにする（ログインが必要な API で使う）。
 * AppSync の認可ルールでもゲストは断っているが、念のため Lambda でも確かめる。
 */
export function requireSub(identity: unknown): string {
  const sub = subOf(identity);
  if (!sub) throw new Error("ログインが必要です");
  return sub;
}
