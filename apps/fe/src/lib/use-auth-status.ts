/*
  ================================================================
  useAuthStatus：ログイン状態（ログイン中か・ゲストか）を読む小さなフック
  ================================================================
  ヘッダーの「マイページ・ログアウト」の表示、開始画面の分岐、前回の結果の読み分けなどに使います。

  ■ 中身は共通の部品（Cloudflare 移行の CF-6）
    以前はこのファイルで、Amplify の getCurrentUser（今ログインしている人を返す関数）と
    Hub（ログイン・ログアウトの知らせ）を使って、ログイン状態を読んでいました。
    新しいログインのしくみ（Better Auth。API の Worker の /auth/*）に移ったので、
    3つのアプリで共通の部品 packages/ui/src/api/use-auth-status.ts に中身を移しました。
    ここでは、それをそのまま「再エクスポート」（ほかのファイルの export を、このファイルからも export すること）しています。
    こうすると、12の画面の部品が書いている import { useAuthStatus } from "@/lib/use-auth-status" を変えずに済みます。

  ■ 返す値（以前と同じ3つ）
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
