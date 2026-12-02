/*
  ================================================================
  /mypage：マイページ（AWS AI の成績。ログインした人だけ）
  ================================================================
  成績は本人ごとに違うので、サーバーでは作らず、ブラウザ側の部品 MyPageView が API の操作 getAifMyStats から読みます
  （CLAUDE.md の Next.js 16 の注意：利用者ごとのデータは "use cache" の中で読まない）。
  サーバー側では、だれが見ても同じ「回の名前の一覧」だけを渡します（履歴に回の名前を出すため。正解は入っていない）。
*/

import { MyPageView } from "@/components/mypage/MyPageView";
import { PageHeader } from "@/components/ui/Card";
import { loadSets } from "@/lib/questions.server";

export const metadata = { title: "マイページ", robots: { index: false, follow: false } };

/** マイページ */
export default function MyPage() {
  // 画面に渡すのは、回の ID・種類・分野・番号・名前だけ（問題の ID の並びは要らない）
  const sets = loadSets().map(({ id, mode, domain, number, title }) => ({ id, mode, domain, number, title }));
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <PageHeader title="マイページ" description="AWS AI プラクティショナーの成績です。" />
      <MyPageView sets={sets} />
    </main>
  );
}
