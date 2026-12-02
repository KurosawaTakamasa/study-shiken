/*
  ================================================================
  useAuthStatus：ログイン状態（ログイン中か・ゲストか）を読む小さなフック（共通の部品の再エクスポート）
  ================================================================
  ヘッダーの「マイページ・ログアウト」の表示、開始画面の分岐、前回の結果の読み分けなどに使います。

  ■ Cloudflare 移行の CF-6 で、中身を共通の部品にした
    以前は、このファイルに Amplify の getCurrentUser と Hub（ログイン・ログアウトの知らせ）を使う処理を書いていました
    （基本情報のアプリからのコピー）。ログインのしくみを Better Auth（apps/api の /auth/*）に替えたので、
    3つのアプリで共通の packages/ui/src/api/use-auth-status.ts に処理をまとめ、ここはそれを「再エクスポート」するだけにしました。
    再エクスポート ＝ ほかのファイルの関数や型を、このファイルから export し直すこと。
    使う側の部品（HeaderAuth・ExamRunner など）は、今までどおり "@/lib/use-auth-status" から読めます。

  返す値（"configuring"・"authenticated"・"unauthenticated"）と関数の名前は、以前と同じです。
  ここで分かるのは画面の出し分けのためのログイン状態だけで、本当に使ってよいかは API が毎回確かめます（CLAUDE.md のルール2）。
*/

export {
  getAuthStatusSnapshot,
  getCurrentSessionUser,
  signOutUser,
  subscribeAuthStatus,
  useAuthStatus,
  type AuthStatus,
} from "@study-shiken/ui/api/use-auth-status";
