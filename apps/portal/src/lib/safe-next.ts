/*
  ================================================================
  ログインのあとの戻り先（?next=）を、安全なものだけにする（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  ログイン画面（src/app/login/LoginScreen.tsx）は、ログインが終わると ?next= に書かれた画面へ移動します。
  ここに外のサイトの URL を書けてしまうと、「study-shiken.com のログイン画面」のリンクを使って、
  ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）ができてしまいます。
  そこで、このサイトの中のパス（"/" で始まるもの）だけを受け付けます。

  ■ 受け付けないもの
    "https://…"  … 外のサイトの URL
    "//evil.com" … "//" で始まると、ブラウザは「同じ通信のしかた（https）で、別のサイトへ」と読む
    "/\evil.com" … ブラウザは URL の中の「\」を「/」と同じに読むので、"//evil.com" と同じ意味になる
  AWS AI のアプリ（apps/aif の LoginScreen）と同じ決まりに、「\」の確認を1つ足しています。
  （純粋な関数にして、単体テスト safe-next.test.ts で確かめています。）
*/

/** 戻り先がないとき・使えないときに移動する画面 */
export const DEFAULT_NEXT = "/mypage";

/**
 * 戻り先として使ってよい URL か確かめ、使ってよければそのまま、だめなら /mypage を返す。
 *
 * @param next ?next= の値（なければ null）
 * @returns 移動してよいパス（このサイトの中の画面だけ）
 */
export function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/")) return DEFAULT_NEXT;
  if (next.startsWith("//") || next.includes("\\")) return DEFAULT_NEXT;
  return next;
}
