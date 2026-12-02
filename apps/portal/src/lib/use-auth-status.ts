/*
  ================================================================
  useAuthStatus：ログイン状態（ログイン中か・ゲストか）を読む小さなフック（入口のサイト）
  ================================================================
  ヘッダーの「マイページ・ログアウト」の表示や、マイページ・アカウントの設定の「ログインの案内か、中身か」の出し分けに使います。

  ■ 中身は共通の部品にある（Cloudflare 移行の CF-6）
    以前は、このファイルに Amplify の getCurrentUser と Hub（ログイン・ログアウトの知らせ）で読むしくみを書いていました。
    新しいログインのしくみ（Better Auth。apps/api の /auth/*）に移ったので、3つのアプリで共通の
    packages/ui/src/api/use-auth-status.ts に中身をまとめ、ここではそれをそのまま渡す（再エクスポートする）だけにしました。
    再エクスポート ＝ ほかのファイルの関数や型を、このファイルから export し直すこと。
    使う側の部品（HeaderAuth・MobileMenu など）は、今までどおり "@/lib/use-auth-status" から読めます。

  ■ 返す値
    "configuring"     … まだ確かめている途中（サーバーで HTML を作るときと、ブラウザの最初の表示もこれ）
    "authenticated"   … ログイン中
    "unauthenticated" … ゲスト（ログインしていない）
  ここで分かるのは「画面の出し分け」のためのログイン状態だけです。本当に使ってよいかは、API が毎回確かめます（CLAUDE.md のルール2）。
*/

export {
  getAuthStatusSnapshot,
  getCurrentSessionUser,
  signOutUser,
  subscribeAuthStatus,
  useAuthStatus,
  type AuthStatus,
} from "@study-shiken/ui/api/use-auth-status";
