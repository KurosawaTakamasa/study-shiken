/*
  ================================================================
  トップページ（/）：試験の概要・回の一覧・よくある質問
  ================================================================
  試験の事実（日付・時間・配点・プログラムの表記）は、大学入試センターの公式の資料で確かめたものだけを出し、
  出典と確認日を一緒に出します（src/lib/exam-facts.ts）。
  大問の形（第1問〜第4問）は公式の発表ではないので、「これまでの試験の形」として分けて書きます（docs/spec/12-joho1.md 3-2）。
  だれが見ても同じ内容なので、サーバーで HTML を作る部品（サーバーコンポーネント）です。

  ■ 出題の入口のタブ（2026-12-01 UI の見直し。参考：過去問道場の「試験回を指定／分野を指定／模擬試験形式」のタブ）
    「模擬試験」「論点の練習」「1問ずつ」を、ページを移らずにタブで選べるようにしています（packages/ui/src/Tabs.tsx）。
    タブは押したものを覚えるのでブラウザで動く部品ですが、各パネルの中身（回の一覧など）は、このサーバーの部品で作って渡します。
    選んでいないパネルも HTML に入っている（見えないだけ）ので、検索エンジンはどのパネルの見出し・リンクも読めます。
*/

import { MOCK_MINUTES, MOCK_PLAN, MOCK_POINTS } from "@study-shiken/joho1-core/sets";

import Link from "next/link";

import { AREAS, TOPICS } from "@study-shiken/joho1-core/topics";
import { WORDS } from "@study-shiken/joho1-core/words";
import { analyzeTable, bodyCellClass, headCellClass } from "@study-shiken/ui/table-layout";
import { Tabs, type TabItem } from "@study-shiken/ui/Tabs";

import { HomeRecordPanel } from "@/components/HomeRecordPanel";
import { JsonLd } from "@/components/JsonLd";
import { SetList } from "@/components/sets/SetList";
import { LinkButton } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { APP_DESCRIPTION, APP_NAME } from "@/lib/brand";
import { EXAM_FACTS, FACTS_CHECKED } from "@/lib/exam-facts";
import { FAQ } from "@/lib/faq";
import { loadSets, loadSingleCatalog } from "@/lib/questions.server";
import { groupLabel } from "@/lib/single-areas";
import { ARTICLES } from "@/lib/articles";
import { faqJsonLd, pageMetadata, WEBSITE } from "@/lib/seo";
import { topicsWithPage } from "@/lib/topic-pages";

/*
  題名・説明・正規の URL（canonical。layout.tsx の metadataBase の頭に付く）・SNS のカード。
  og:url（SNS で共有されたときの正規の URL）も入れるため、ほかのページと同じ pageMetadata で作ります。
  題名は「共通テスト 情報Ⅰ 模試｜無料の模擬試験と練習問題｜スタディしけん」（後ろのサイト名は pageMetadata が付ける）。
  アプリの名前のあとに、検索されそうな言葉（無料・模擬試験・練習問題）を足しています。
  画像は、同じ場所の opengraph-image.tsx・twitter-image.tsx が自動で使われます（withImage は要らない）。
*/
export const metadata = pageMetadata({ title: `${APP_NAME}｜無料の模擬試験と練習問題`, description: APP_DESCRIPTION, path: "/" });

/** リンクの見た目 */
const LINK = "text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/** 出題の入口のタブに出す、回の一覧の最初の数（全部は、それぞれの一覧のページで見る） */
const TAB_SETS = 4;

/** タブの中の見出し（パネルごとに1つ。検索エンジン向けに、前と同じ h2 の文言を残す） */
const TAB_H2 = "mb-2 text-lg font-bold text-navy";

/** タブの中の「一覧のページへ」の大きなボタン（スマホの幅では横いっぱい。指で押しやすく） */
const TAB_BUTTON = "mt-4 w-full sm:w-auto";

/** トップに出す、よく出る論点の数（重要度の上から） */
const TOP_TOPICS = 8;

/** 過去の試験の大問の形（開発者の過去問の分析。2025年・2026年の本試験・追再試験と試作問題で同じ形） */
const PAST_FORM: Record<string, string> = {
  "1": "小問集合（4つの分野から1問ずつ）",
  "2A": "身近な技術・情報システムのしくみを、図や会話から読み取る",
  "2B": "シミュレーション・データの表し方",
  "3": "プログラミング（プログラムを読む・空欄を埋める・改良する）",
  "4": "データの活用（散布図・箱ひげ図・回帰など）",
};

/** トップページ */
/*
  「これまでの試験の形」の表の中身。列の並べ方（短い「大問」「配点」の列は折り返さず・中央・幅は最小、
  「中身」の列は左寄せ）は、どのサイトの表とも同じ共通のルール（packages/ui/src/table-layout.ts）で決める（2026-12-03）。
*/
const FORM_HEAD = ["大問", "中身", "配点"];
const FORM_ROWS = MOCK_PLAN.map((p) => [p.title, PAST_FORM[p.slot], `${p.points}点`]);
const FORM_LAYOUT = analyzeTable(FORM_HEAD, FORM_ROWS);

export default function Home() {
  const sets = loadSets();
  const mocks = sets.filter((s) => s.mode === "mock");
  const topicSets = sets.filter((s) => s.mode === "topic");
  // 1問ずつで出せる問題（分野ごとの数をタブに出すため。正解は入っていない。src/lib/questions.server.ts）
  const catalog = loadSingleCatalog();

  /*
    出題の入口のタブ。各パネルは「短い説明 → 回の一覧の最初の数件（リンク）→ 一覧のページへの大きなボタン」の形にそろえる。
    一覧のページ（/mock・/practice・/single）の URL は今までのまま（ブックマークや検索からのリンクが切れないように）。
  */
  const entryTabs: TabItem[] = [
    {
      id: "mock",
      label: "模擬試験",
      content: (
        <section aria-labelledby="home-sets">
          <h2 id="home-sets" className={TAB_H2}>
            模擬試験の回
          </h2>
          <p className="mb-3 text-sm">
            本番と同じ{MOCK_MINUTES}分・{MOCK_POINTS}点で、第1問〜第4問を解きます。時間になると、それまでの解答で自動的に提出されます。
          </p>
          <SetList sets={mocks.slice(0, TAB_SETS)} testId="home-sets" scroll />
          <LinkButton href="/mock" size="lg" className={TAB_BUTTON}>
            模擬試験の一覧を見る（{mocks.length}回）
          </LinkButton>
        </section>
      ),
    },
    {
      id: "practice",
      label: "論点の練習",
      content: (
        <section aria-labelledby="home-practice">
          <h2 id="home-practice" className={TAB_H2}>
            論点ごとの練習
          </h2>
          <p className="mb-3 text-sm">1つの論点の短い問題を、時間の制限なしで解きます。苦手な論点をくり返し練習できます。</p>
          <SetList sets={topicSets.slice(0, TAB_SETS)} testId="home-practice-sets" scroll />
          <LinkButton href="/practice" size="lg" className={TAB_BUTTON}>
            論点の練習の一覧を見る（{topicSets.length}回）
          </LinkButton>
        </section>
      ),
    },
    {
      id: "single",
      label: "1問ずつ",
      content: (
        <section aria-labelledby="home-single">
          <h2 id="home-single" className={TAB_H2}>
            1問ずつ解く
          </h2>
          <p className="mb-3 text-sm">
            問題を1問ずつ解いて、すぐに正解と解説を確かめます。分野と出し方（おすすめ順・ランダム・まだ解いていない問題・前に間違えた問題）を選べます。
          </p>
          {/*
            分野ごとに始めるリンク（/single?area=1 など。押すと、その分野だけを選んだ状態で「はじめ」の画面が開く）。
            回の一覧の代わりに、1問ずつでは「どの分野から解くか」を最初の数件として並べる。
          */}
          <ul className="grid gap-3 sm:grid-cols-2" data-testid="home-single-areas">
            {AREAS.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/single?area=${a.id}`}
                  className="flex h-full min-h-11 flex-col gap-1 rounded-lg border border-line bg-paper p-4 shadow-sm hover:border-navy focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                >
                  {/* 呼び名は1問ずつの画面と同じ関数で作る（フックを読み込まない src/lib/single-areas.ts なので、サーバーの部品でも使える） */}
                  <span className="font-bold text-navy">{groupLabel(a.id)}</span>
                  <span className="text-sm text-sub">{catalog.filter((c) => c.group === a.id).length}問</span>
                </Link>
              </li>
            ))}
          </ul>
          <LinkButton href="/single" size="lg" className={TAB_BUTTON}>
            1問ずつ解く（全{catalog.length}問）
          </LinkButton>
        </section>
      ),
    },
  ];
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      {/* トップのいちばん上の枠（ヒーロー）。白からごく薄い紺へ変わる枠に、大きめの見出し（packages/ui/src/Card.tsx の PageHeader。2026-12-05 docs/design/brand.md） */}
      {/*
        home-top ＝ ヒーローと「あなたの欄」を包む箱。ブラウザに記録がある人には、欄をヒーローより上に出し、
        ヒーローは題名と memberLead の一文だけにする（札・ボタン・注記は出さない。packages/ui/src/mobile.css の 7章。2026-12-06）
      */}
      <div className="home-top">
        <PageHeader
          variant="hero"
          art="joho1"
          memberLead="共通テスト「情報Ⅰ」の対策を、続けていきましょう。"
          title={APP_NAME}
          description="大学入学共通テスト「情報Ⅰ」の対策を、本番と同じ60分・100点の模擬試験と、論点ごとの短い練習でできます。"
        >
          {/*
            主な操作（2026-12-01 の UI の点検。基本情報のアプリのトップと同じ形）。
            いちばん目立つボタンで模擬試験の第1回の回のページへ直接つなぎ、一覧のページは2番めのリンクにする。
            一覧を経ずに解き始められるようにして、はじめて来た人が迷わないようにするため。
            スマホ幅では縦に並べ（flex-col）、640px 以上で横に並べる（横にはみ出さないように）
          */}
          {mocks[0] && (
            <div className="mb-3 flex flex-col gap-3 sm:flex-row">
              <LinkButton href={`/sets/${mocks[0].id}`} size="lg" data-testid="home-first-mock">
                {mocks[0].title.replace("【見本】", "")}を解く（登録なし）
              </LinkButton>
              <LinkButton href="/mock" variant="secondary" size="lg">
                模擬試験の一覧へ
              </LinkButton>
            </div>
          )}
          {/*
            「登録しなくても解ける」の案内は、上のボタンの「（登録なし）」の1か所だけにする（2026-12-06 開発者の決定。
            前は説明の文・ボタン・この注記のいくつかに同じ案内が重なっていた。基本情報のトップと同じ直し）
          */}
          <p className="text-sm text-sub">
            すべて無料です。答えはマークシートと同じく、空欄（ア・イ…）ごとに番号や数字を選びます。解いた結果は、この端末のブラウザの中だけに残ります。
          </p>
        </PageHeader>

        {/*
          あなたの欄（記録があれば「次の回を解く」と最近の結果、なければはじめての人向けの案内）。
          記録はこの端末のブラウザの中にしかないので、ブラウザで読む部品（src/components/HomeRecordPanel.tsx）。
          渡すのは、だれが見ても同じ回の ID と名前だけ。
        */}
        <HomeRecordPanel mocks={mocks.map((m) => ({ id: m.id, title: m.title }))} />
      </div>

      {/* 出題の入口（タブ）。用語はタブにせず、下の「用語を覚える」の欄から入る */}
      <Card className="mb-10" data-testid="home-entry">
        <Tabs items={entryTabs} label="出題の入口" />
      </Card>

      <section aria-labelledby="home-exam" className="mb-10">
        <h2 id="home-exam" className="section-title mb-3">
          2027年（令和9年度）の試験の概要
        </h2>
        <Card>
          <dl className="space-y-3" data-testid="exam-facts">
            {EXAM_FACTS.map((f) => (
              <div key={f.label}>
                <dt className="font-bold">{f.label}</dt>
                <dd className="mt-0.5">
                  {f.value}
                  <span className="ml-1 text-xs text-sub">
                    （出典：
                    <a href={f.source.url} className="underline underline-offset-4 hover:no-underline" rel="noopener noreferrer" target="_blank">
                      {f.source.title}
                    </a>
                    ）
                  </span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-sub">確認日：{FACTS_CHECKED}。変わることがあるので、受験の前に大学入試センターの発表を確かめてください。</p>
        </Card>
      </section>

      <section aria-labelledby="home-form" className="mb-10">
        <h2 id="home-form" className="section-title mb-3">
          これまでの試験の形と、このサイトの模擬試験
        </h2>
        <Card>
          <p className="mb-3 text-sm">
            これまでの試験（2025年・2026年の本試験・追再試験と試作問題）は、どれも次の形でした。このサイトの模擬試験も、同じ形・{MOCK_MINUTES}分・{MOCK_POINTS}点で作っています。2027年の大問の形は、公式には発表されていません。
          </p>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {FORM_HEAD.map((h, i) => (
                    <th key={h} scope="col" className={`border border-line bg-bg px-2 py-1 ${headCellClass(FORM_LAYOUT, i, h)}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FORM_ROWS.map((row, r) => (
                  <tr key={MOCK_PLAN[r].slot}>
                    {row.map((cell, j) => (
                      <td key={j} className={`border border-line px-2 py-1 tabular-nums ${bodyCellClass(FORM_LAYOUT, j, cell)}`}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/*
        用語・論点・記事への入口（内部リンク。検索から来た人が、ほかのページにも進めるように。2026-11-29 の SEO の対策）
      */}
      <section aria-labelledby="home-words" className="mb-10">
        <h2 id="home-words" className="section-title mb-3">
          用語を覚える
        </h2>
        <Card>
          <p className="text-sm">
            よく出る用語{WORDS.length}語を、カードと4択で覚えられます。覚えた用語は1日後・3日後・7日後に、覚えていない用語はすぐにまた出ます。
          </p>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/words/cards">カードで覚える</LinkButton>
            <LinkButton href="/words/quiz" variant="secondary">
              4択で確かめる
            </LinkButton>
            <LinkButton href="/words" variant="secondary">
              用語集を見る
            </LinkButton>
          </div>
        </Card>
      </section>

      <section aria-labelledby="home-topics" className="mb-10">
        <h2 id="home-topics" className="section-title mb-3">
          よく出る論点
        </h2>
        <Card>
          <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="home-topics">
            {topicsWithPage()
              .filter((t) => t.rank !== null)
              .slice(0, TOP_TOPICS)
              .map((t) => (
                <li key={t.id}>
                  <Link href={`/topics/${t.id}`} className={LINK}>
                    {t.id} {t.name}
                  </Link>
                </li>
              ))}
          </ul>
          <p className="mt-3 text-sm">
            <Link href="/topics" className={LINK}>
              論点の一覧（{TOPICS.length}論点）を見る
            </Link>
          </p>
        </Card>
      </section>

      <section aria-labelledby="home-articles" className="mb-10">
        <h2 id="home-articles" className="section-title mb-3">
          解説記事
        </h2>
        <Card>
          <ul className="list-disc space-y-1 pl-5 text-sm" data-testid="home-articles">
            {ARTICLES.map((a) => (
              <li key={a.slug}>
                <Link href={`/articles/${a.slug}`} className={LINK}>
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section aria-labelledby="home-faq" className="mb-10">
        <h2 id="home-faq" className="section-title mb-3">
          よくある質問
        </h2>
        <div className="space-y-3">
          {FAQ.map((item) => (
            <Card key={item.q}>
              <h3 className="font-bold text-navy">{item.q}</h3>
              <p className="mt-2">{item.a}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* 検索エンジン向けの構造化データ（画面には出ない） */}
      <JsonLd data={WEBSITE} />
      <JsonLd data={faqJsonLd(FAQ)} />
    </main>
  );
}
