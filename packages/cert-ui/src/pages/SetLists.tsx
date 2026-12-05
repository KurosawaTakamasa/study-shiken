/*
  ================================================================
  回の一覧のページ（/mock：模擬試験、/practice：分野別の練習）の中身（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI のページ（apps/aif/src/app/mock/page.tsx・practice/page.tsx）と同じ形です。
  各アプリの src/app/mock/page.tsx・practice/page.tsx から、サイトの設定と回の一覧を渡して使います。
  見出し（h1）に試験の名前を入れるのは、検索から来た人と検索エンジンに、何の試験のページかを伝えるためです
  （見た目を短く保つため、試験の名前は h1 の中の小さい行にする。AWS AI と同じ）。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。
*/

import type { CertSet } from "@study-shiken/cert-core/sets";

import { Breadcrumbs } from "../components/Breadcrumbs";
import { SetList } from "../components/sets/SetList";
import { PageHeader } from "../components/ui/Card";
import { pageMetadata } from "../lib/seo";
import { mockBasisWord, specOf, weightWord, type CertSite } from "../site";

/**
 * 試験の名前の小さい行（h1 の中の上の行）。
 *
 * @param site サイトの設定
 */
function ExamLine({ site }: { site: CertSite }) {
  return (
    <span className="block text-sm font-normal text-sub">
      {site.examLabel}（{specOf(site).code}）
    </span>
  );
}

/**
 * /mock の metadata。
 *
 * @param site サイトの設定
 * @param shortName 題名の頭に付ける短い試験の名前（例：「AWS クラウドプラクティショナー」）
 */
export function mockMetadata(site: CertSite, shortName: string) {
  const spec = specOf(site);
  return pageMetadata(site, {
    title: `${shortName}模擬試験（${spec.mock.total}問・${spec.mock.minutes}分）`,
    description: `${site.examLabel}（${spec.code}）の無料の模擬試験。${mockBasisWord(site)}と同じ${spec.mock.total}問・${spec.mock.minutes}分で、分野の${weightWord(site)}どおりに出題します。全問に解説つきで、第1回は登録なしで解けます。`,
    path: "/mock",
  });
}

/**
 * 模擬試験の回の一覧のページ。
 *
 * @param props.site サイトの設定
 * @param props.sets すべての回（この中から模擬試験だけを並べる）
 */
export function MockListPage({ site, sets }: { site: CertSite; sets: readonly CertSet[] }) {
  const spec = specOf(site);
  const mocks = sets.filter((s) => s.mode === "mock");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "模擬試験", href: "/mock" }]} />
      <PageHeader
        title={
          <>
            <ExamLine site={site} />
            模擬試験（全{mocks.length}回）
          </>
        }
        description={`${mockBasisWord(site)}と同じ${spec.mock.total}問・${spec.mock.minutes}分です。分野の${weightWord(site)}どおりに出題します。回ごとに問題が違います（同じ問題は、ほかの回には出ません）。第1回は登録なしで解けます。`}
      />
      <SetList exam={site.exam} sets={mocks} testId="mock-sets" />
    </main>
  );
}

/**
 * /practice の metadata。
 *
 * @param site サイトの設定
 * @param shortName 題名の頭に付ける短い試験の名前
 */
export function practiceMetadata(site: CertSite, shortName: string) {
  const spec = specOf(site);
  return pageMetadata(site, {
    title: `${shortName}分野別の練習問題`,
    description: `${site.examLabel}（${spec.code}）の${spec.domains.length}つの分野ごとに、${spec.practice.total}問ずつ時間の制限なしで練習できる無料の問題集です。全問に解説つきで、各分野の第1回は登録なしで解けます。`,
    path: "/practice",
  });
}

/**
 * 分野別の練習の回の一覧のページ（分野ごとに見出しを分ける）。
 *
 * @param props.site サイトの設定
 * @param props.sets すべての回（この中から練習だけを並べる）
 */
export function PracticeListPage({ site, sets }: { site: CertSite; sets: readonly CertSet[] }) {
  const spec = specOf(site);
  const practices = sets.filter((s) => s.mode === "practice");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8">
      <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "分野別の練習", href: "/practice" }]} />
      <PageHeader
        title={
          <>
            <ExamLine site={site} />
            分野別の練習
          </>
        }
        description={`1つの分野から${spec.practice.total}問を、時間の制限なしで解きます。苦手な分野をくり返し練習できます。各分野の第1回は登録なしで解けます。`}
      />
      <div className="space-y-8">
        {spec.domains.map((d) => (
          <section key={d.id} aria-labelledby={`domain-${d.id}`}>
            <h2 id={`domain-${d.id}`} className="mb-1 text-lg font-bold text-navy">
              分野{d.id}：{d.name}
            </h2>
            <p className="mb-3 text-sm text-sub">{weightWord(site)} {d.weight}%</p>
            <SetList exam={site.exam} sets={practices.filter((s) => s.domain === d.id)} testId={`practice-sets-${d.id}`} />
          </section>
        ))}
      </div>
    </main>
  );
}
