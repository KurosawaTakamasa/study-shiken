/*
  解説記事の一覧（/articles）── 記事を書くまでの「準備中」のページ（2026-12-15 の PY-4。G検定の GK-4 のときと同じ形）

  ■ なぜ、記事がないのにこのページを置くのか
    ヘッダーのリンクとスマホの下のタブバー（packages/cert-ui/src/pages/Shell.tsx の NAV・TAB_ITEMS）は全サイトで共通で、
    「解説記事」（/articles）へのリンクが入っています。Python 3 実践試験の記事は PY-5 で書くので（docs/spec/22-python-jissen.md 5章）、
    このページがないと、そのリンクを押した人が「ページが見つかりません」の画面で行き止まりになります。
    そこで、記事を書くまでは「準備中」と、すぐに解ける回への案内だけを出します。共有の部品は変えません（ほかのサイトに響かないように）。
  ■ 検索に載せない
    中身のないページなので、公開のあとも検索に出さない（robots の index: false）。記事を書くとき（PY-5）に、G検定と同じ一覧のページに置きかえます。
*/

import { LinkButton } from "@study-shiken/ui/Button";
import { Card } from "@study-shiken/ui/Card";

import { SETS } from "@/lib/sets";

/** タブの題名と、検索に載せない指定 */
export const metadata = { title: "解説記事", robots: { index: false, follow: true } };

/** 解説記事の一覧（準備中） */
export default function ArticlesPage() {
  // 登録しなくても解ける回（模擬試験の第1回）へ案内する。回の一覧（sets.json）から探すので、回の ID を書き写さない
  const firstMock = SETS.find((s) => s.mode === "mock" && s.number === 1);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <h1 className="mb-4 text-2xl font-bold text-navy">解説記事</h1>
      <Card>
        <p data-testid="articles-preparing">Python 3 実践試験の解説記事は、いま準備しています。先に、模擬試験と分野別の練習で問題を解いてみてください。</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <LinkButton href={firstMock ? `/sets/${firstMock.id}` : "/mock"}>模擬試験を解く</LinkButton>
          <LinkButton href="/practice" variant="secondary">
            分野別の練習の一覧へ
          </LinkButton>
        </div>
      </Card>
    </main>
  );
}
