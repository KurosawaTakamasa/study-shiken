/*
  ================================================================
  /mypage：マイページ（M9）
  ================================================================
  docs/spec/03-features.md の 4-2。受験日・プランの状態・受験の履歴・得点の推移・
  分野別の正答率・間違えた問題を、1つの画面にまとめて表示します。

  このファイルは「サーバーコンポーネント」（サーバーで HTML を作る部品）で、
  ページの題名（metadata）と見出しだけを受け持ちます。
  中身は人によって違う（ログイン状態・有料会員かどうか・自分の成績）ので、
  ブラウザ側の部品（MyPageScreen）が、ログインしている本人の分だけを読みます。

  なぜ "use cache" を使わないか：
    "use cache" は「だれが見ても同じデータ」を使い回すしくみです。
    ここで成績をキャッシュすると、ある人の成績が別の人に表示されるおそれがあるため、
    利用者ごとのデータはブラウザ側で、本人のログイン情報を使って読みます（CLAUDE.md の注意）。
*/

import { MyPageScreen } from "./MyPageScreen";

export const metadata = { title: "マイページ" };

/** マイページ（見出しと、ブラウザ側の部品を並べるだけ） */
export default function MyPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold text-navy">マイページ</h1>
      <p className="mb-6 text-sub">受験日までの日数や、これまでの成績を確かめられます。</p>
      <MyPageScreen />
    </main>
  );
}
