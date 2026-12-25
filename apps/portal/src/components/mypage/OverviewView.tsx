/*
  ================================================================
  OverviewView：入口のマイページの中身（今日のまとめと、試験ごとの状況の一覧）
  ================================================================
  API の操作 getPortalOverview が返したデータ（PortalOverview）を受け取って、表示するだけの部品です。
  データを読む部分（PortalMyPage.tsx）と分けているのは、表示の確かめをしやすくするため（サンプルのデータを渡せば、
  バックエンドがなくても見た目を確かめられる。OverviewView.test.tsx）と、それぞれの役割を読みやすくするためです。
  "use client" を付けていないので、ブラウザ側の部品（PortalMyPage）の中でも、サーバー側でも使えます。

  ■ 2026-12-05 の組み直し（開発者の依頼「長くて見にくいので、デザインを再構成して」）
    以前は「試験ごとの大きなカード」（数・合格の目安・苦手な分野・次にやること）を縦に並べていて、
    スマホでは1画面に1つの試験しか見えませんでした。試験が増える（今は記録の残る試験が6つ）と、さらに長くなります。
    そこで、次のように「まず全体が一目で分かり、くわしくは開いて見る」形にしました。

    1. 今日のまとめ … 連続学習日数・最長・今日勉強したか を、小さなタイル3つで横に並べる（試験をまたいで1つ）
    1.5 解いている途中（2026-12-06）… API の inProgress を、横に流れるカード（PC の見た目ではます目）で出す。
         答えた数と全部の数だけ（選んだ答えの中身・正解・解説は API が返さない）。押すと、その試験のサイトの続きへ
    2. 試験ごとの状況 … 1つの試験を2〜3行の「行」にする。最近解いた順。PC（1024px 以上）では2列
         1行め：試験の名前と「続きを解く」ボタン（いちばんのおすすめ＝ API の next の1つめへ）
         2行め：最後に解いた日（「今日」「3日前」）・最近の正答率・合格の目安までの小さなバー
         2行めを押すと開き（details/summary）、受験の数・解いた問題の数・合格の目安の説明・苦手な分野・
         次にやること（最大3つ）・各試験のマイページへのリンクが出る
    2.5 次のステップ（G-4。2026-12-06。docs/spec/17-growth.md 5-3）… いちばん最近解いた試験から先の道
         （「CLF の次は SAA」など）を、試験の絵柄つきのカードで最大3つ（packages/roadmap の recommendNext・packages/ui の NextSteps）
    3. まだ解いていない試験 … 下にまとめて、小さなリンク（「ほかの試験も始めてみる」）にする
    4. 注記 … 連続学習日数の数え方と、ここに出ない試験（登録なしで使う共通テストなど）
       どの試験もまだ解いていなければ、2 の代わりに「試験を選ぶ」案内を出す

  ■ details / summary（開け閉めできる部品）を使う理由
    HTML の <details> は、<summary>（見出しの行）を押すと中身が開き、もう一度押すと閉じる、ブラウザに元からある部品です。
    JavaScript を使わずに動くので、読み込みが遅いときや JavaScript が動かないときでも開け閉めでき、
    読み上げソフトにも「開いている・閉じている」が伝わります。

  ■ 縦の長さを詰めるための工夫
    スマホ（iPhone 13 の表示の高さ 664px）でも、最初の画面に試験の行が2つ以上入るよう、
    見出しは text-base（本文と同じ大きさの太字）、タイルの余白は小さめ、ページの説明文はなし、にしています。

  ■ スマホ・タブレットの見た目（2026-12-06 開発者の依頼「note のアプリのマイページのような雰囲気に」。docs/design/brand.md の 10章）
    PC の見た目では、上の 1〜4 の一覧の形のまま（mob:hidden ＝ スマホ・タブレットの見た目のときだけ隠す）。
    スマホ・タブレットの見た目では、かわりに MobileOverview（下）を出す（hidden mob:block）：
      ・丸い印の行（ProfileHeader）と、丸い枠のボタン2つ（アカウントの設定・表示の設定）
      ・連続学習日数の行（StatRow）と、右に「今日は済み／まだ」の札
      ・「試験ごとの状況 ＞」… 試験ごとのカードを横に流す（試験のアクセントの色のサムネイル・正答率・続きを解く）
      ・「次にやること ＞」… API の next のおすすめを、カードで横に流す
      ・各試験の記録（マイページ）への行の一覧（LinkList）
    中身のデータは同じもの（overview）を使い、新しく読むものや、今の画面に出していない情報（メールアドレスなど）は足さない。
    data-testid は PC の形の側にだけ付けて、二重にしない（通し確認〈E2E〉は PC の幅で動かしている）。

  ■ 色の意味（ページの中でそろえる）
    緑（ok）＋「◯」… 合格の目安に届いた・今日勉強した（できていること）
    紺（navy）    … まだ届いていない進み・ふつうの数字
    灰色（sub）   … 補足・「まだデータが少ない」
    色だけで伝えないよう、いつも記号か文字も添えます。色は直接の値（#177a42 など）ではなく、globals.css の
    色の名前（text-ok・bg-navy など）を使います。あとでサイト全体の色を変えても、この画面もそろって変わるようにするためです。
*/

import type { ReactNode } from "react";

import type { PortalExamOverview, PortalOverview } from "../../../../fe/shared/portal-overview";

import { recommendNext, type NextStep } from "@study-shiken/roadmap/recommend";
import { InProgressCards } from "@study-shiken/ui/InProgress";
import { HSCROLL, HSCROLL_ITEM, LinkList, PillLinks, ProfileHeader, SectionHead, StatRow, ThumbCard } from "@study-shiken/ui/MobileParts";
import { NextSteps } from "@study-shiken/ui/NextSteps";

import { buttonClass } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Card";
import { examHref, type ExamEntry } from "@/lib/exams";
import {
  artMotifOfExam,
  examEntry,
  examLook,
  examMyPageUrl,
  examShortLabel,
  formatRecentDay,
  formatStudyDate,
  guestOnlyExams,
  notStartedExams,
  PASS_HEADING,
  passProgress,
  passView,
  roadmapIdOfExam,
  sortByRecent,
} from "@/lib/mypage-format";

/** 文中のリンクの見た目（下線つき。キーボードで選んだときに太い枠を出す。docs/design/guidelines.md） */
const LINK =
  "inline-flex min-h-11 items-center font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 白い紙のような枠（行・タイル）の見た目。共通の部品 Card と同じ丸み・枠・影にそろえる。
 * Card をそのまま使わないのは、Card の内側の余白（p-4）が、行を詰めて並べるこの画面には大きすぎるためと、
 * <li>（一覧の1項目）として使いたいためです（Card は div・section・article だけ）。
 */
const PAPER = "rounded-xl border border-line/70 bg-paper shadow-[0_1px_2px_rgb(16_24_40/0.04),0_2px_8px_rgb(16_24_40/0.04)]";

/** 次にやることのリンクの数の上限（開発者の決定：最大3つ） */
const NEXT_MAX = 3;

/**
 * マイページの中身。
 *
 * @param props.overview API の操作 getPortalOverview の返り値
 * @param props.now 今の日時（「今日」「3日前」を数えるため。テストで決まった日を渡せるよう、引数で受け取る）
 */
export function OverviewView({ overview, now }: { overview: PortalOverview; now: Date }) {
  // 入口の一覧にない試験（API だけ先に足したときなど）は、名前もリンク先も分からないので出さない
  const rows = sortByRecent(overview.exams).flatMap((item) => {
    const entry = examEntry(item.exam);
    return entry ? [{ item, entry }] : [];
  });
  const notStarted = notStartedExams(overview.exams);
  const roadmap = roadmapSteps(rows);

  return (
    <>
      {/* スマホ・タブレットの見た目のときだけ出す、note のマイページの形（MobileOverview） */}
      <MobileOverview overview={overview} rows={rows} notStarted={notStarted} now={now} roadmap={roadmap} />
      {/* PC の見た目のときの形（今までの一覧）。スマホ・タブレットの見た目では隠す */}
      <div className="space-y-6 mob:hidden" data-testid="portal-mypage">
        <TodaySummary streak={overview.streak} />
        <InProgressSection overview={overview} titleId="in-progress-title" testId="portal-in-progress" />

        {rows.length === 0 ? (
          <NoExams exams={notStarted} />
        ) : (
          <section aria-labelledby="exams-title">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 id="exams-title" className="section-title">
                試験ごとの状況
              </h2>
              <p className="text-xs text-sub">最近解いた順です。2行めを押すと、くわしく出ます。</p>
            </div>
            {/*
              items-start ＝ 2列のとき、片方の行を開いても、となりの行が同じ高さまで伸びないようにする
              （伸びると、となりの行に大きな空白ができるため）
            */}
            <ul className="grid items-start gap-3 lg:grid-cols-2">
              {rows.map(({ item, entry }, i) => (
                // いちばん最近の試験のボタンだけを濃い色にする（濃いボタンは1画面に1つが目安。packages/ui の Button の説明）
                <ExamRow key={item.exam} item={item} entry={entry} now={now} primary={i === 0} />
              ))}
            </ul>
          </section>
        )}

        {/* 次のステップ（G-4）。目印は PC の側を "portal-roadmap"、スマホの側を "portal-roadmap-m" に分ける（同じ目印を2つ作らないため） */}
        <NextSteps steps={roadmap.steps} lead={roadmap.lead} testId="portal-roadmap" />

        {rows.length > 0 && notStarted.length > 0 && <NotStarted exams={notStarted} />}
        <GuestOnlyNote sme={overview.sme} />
      </div>
    </>
  );
}

/**
 * 「解いている途中」の段（全部の試験をまとめて、最後に触った順）。途中の回がなければ何も出さない。
 *
 * @param props.overview API の返り値（inProgress を使う。前の API で無いときは「途中なし」）
 * @param props.titleId 見出しの id
 * @param props.testId 並びの目印
 * @param props.mobile スマホ・タブレットの見た目の形か（見出しの形を、まわりの段にそろえる）
 */
function InProgressSection({ overview, titleId, testId, mobile = false }: { overview: PortalOverview; titleId: string; testId: string; mobile?: boolean }) {
  const items = overview.inProgress ?? [];
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={titleId}>
      {mobile ? (
        <SectionHead id={titleId} title="解いている途中" />
      ) : (
        <h2 id={titleId} className="section-title mb-2">
          解いている途中
        </h2>
      )}
      <InProgressCards
        items={items}
        testId={testId}
        labelOf={(i) => examShortLabel(i.exam)}
        artOf={(i) => artMotifOfExam(i.exam)}
        colorOf={(i) => `var(--color-exam-${i.exam})`}
      />
    </section>
  );
}

/** 試験の行（データと、入口の一覧の情報の組） */
type Row = { item: PortalExamOverview; entry: ExamEntry };

/**
 * 次のステップ（G-4）：いちばん最近解いた試験から先の道を選ぶ（packages/roadmap の recommendNext。最大3つ）。
 *   exam    … いちばん最近解いた試験（rows の先頭。最近解いた順に並んでいる）
 *   studied … 記録のあるすべての試験（もう勉強している試験は「次の試験」の後ろへ回す）
 *   exclude … API の「次にやること」（next）と同じ行き先は外す（同じリンクを2度出さないため）
 * データは、この画面がもう持っている overview だけを使う（新しく読むものはない）。
 * この部品はログインしている人のマイページ（PortalMyPage がログインを確かめてから出す）にだけ出るので、
 * ログインしていない人には出ない。データはブラウザで API から読んだもので、ページの HTML には入らない。
 *
 * @param rows 記録のある試験の行（最近解いた順）
 * @returns 出すもの（steps）と、見出しの下の説明（lead）。記録がなければ steps は空
 */
function roadmapSteps(rows: Row[]): { steps: NextStep[]; lead?: string } {
  const latest = rows[0];
  if (!latest) return { steps: [] };
  const steps = recommendNext({
    where: "mypage",
    // 道の ID に読みかえる（G検定は記録では "gk"、道では "g-kentei"。mypage-format.ts の roadmapIdOfExam）
    exam: roadmapIdOfExam(latest.item.exam),
    studied: rows.map((r) => roadmapIdOfExam(r.item.exam)),
    exclude: rows.flatMap((r) => r.item.next.map((n) => n.href)),
  });
  return { steps, lead: `いちばん最近解いた${examShortLabel(latest.item.exam)}から、次に進む道です。` };
}

/** 「次にやること」のカードの数の上限（横に流すので、多すぎると最後まで見ない。試験をまたいで6つまで） */
const MOBILE_NEXT_MAX = 6;

/**
 * スマホ・タブレットの見た目のときのマイページ（note のマイページの形。PC の見た目では出ない）。
 *
 * @param props.overview API の返り値
 * @param props.rows 記録のある試験の行（最近解いた順）
 * @param props.notStarted まだ解いていない試験
 * @param props.now 今の日時
 * @param props.roadmap 次のステップ（roadmapSteps の結果。PC の側と同じもの）
 */
function MobileOverview({
  overview,
  rows,
  notStarted,
  now,
  roadmap,
}: {
  overview: PortalOverview;
  rows: Row[];
  notStarted: ExamEntry[];
  now: Date;
  roadmap: { steps: NextStep[]; lead?: string };
}) {
  const streak = overview.streak;
  // 次にやること：試験ごとのおすすめを、最近解いた試験から順に並べる（試験の名前を補足に添える）
  const nexts = rows.flatMap(({ item, entry }) => item.next.slice(0, NEXT_MAX).map((n) => ({ n, entry }))).slice(0, MOBILE_NEXT_MAX);
  return (
    <div className="hidden space-y-7 mob:block" data-testid="portal-mypage-mobile">
      <div className="space-y-4">
        {/* 丸い印の行。印は人のアイコン（今の画面に出していない名前・メールアドレスは出さない） */}
        <ProfileHeader name="マイページ" sub="基本情報・支援士・AWS 認定の各サイトで共通のアカウント" href="/mypage/account" />
        <PillLinks
          items={[
            { href: "/mypage/account", label: "アカウントの設定", icon: "gear" },
            { href: "/mypage/account#display", label: "表示の設定", icon: "display" },
          ]}
        />
        <StatRow
          icon="flame"
          label="連続学習"
          value={
            <>
              {streak?.current ?? 0}
              <span className="num-unit">日</span>
            </>
          }
          badge={streak?.studiedToday ? "◯ 今日は済み" : "今日はまだ"}
          badgeTone={streak?.studiedToday ? "done" : "todo"}
        />
      </div>

      {/* 解いている途中（目印は PC の側と分ける。同じ目印が2つあると、通し確認でどちらか分からなくなるため） */}
      <InProgressSection overview={overview} titleId="m-in-progress-title" testId="portal-in-progress-m" mobile />

      {rows.length === 0 ? (
        <section aria-labelledby="m-start-title">
          <SectionHead id="m-start-title" title="試験を選んで始める" />
          <p className="mb-3 text-sm text-sub">解き始めると、ここに試験ごとの状況が出ます。</p>
          <ExamChips exams={notStarted} />
        </section>
      ) : (
        <>
          <section aria-labelledby="m-exams-title">
            <SectionHead id="m-exams-title" title="試験ごとの状況" />
            <ul className={HSCROLL}>
              {rows.map(({ item, entry }, i) => {
                const resume = item.next[0] ?? { label: `${entry.name}を開く`, href: entry.url };
                return (
                  <li key={item.exam} className={`${HSCROLL_ITEM} flex flex-col gap-2`}>
                    {/* カードを押すと、その試験のマイページ（くわしい記録）へ */}
                    <ThumbCard
                      href={examMyPageUrl(entry)}
                      title={entry.name}
                      meta={`正答率 ${item.recentRate === null ? "まだ" : `${item.recentRate}%`}・${formatRecentDay(item.lastStudiedAt, now)}`}
                      mark={item.exam.toUpperCase()}
                      caption="の記録"
                      color={`var(--color-exam-${item.exam})`}
                      // 絵柄：その試験のモチーフと、記録の模様（輪）。ExamArt.tsx（2026-12-06）
                      art={artMotifOfExam(item.exam)}
                      kind="record"
                      seed={i}
                    />
                    <a
                      href={resume.href}
                      aria-label={`続きを解く：${resume.label}`}
                      className={buttonClass("secondary", "md", "w-full text-sm")}
                    >
                      続きを解く
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>

          {nexts.length > 0 && (
            <section aria-labelledby="m-next-title">
              <SectionHead id="m-next-title" title="次にやること" />
              <ul className={HSCROLL}>
                {nexts.map(({ n, entry }, i) => (
                  <li key={n.href + n.label} className={HSCROLL_ITEM}>
                    <ThumbCard
                      href={n.href}
                      title={n.label}
                      meta={entry.name}
                      mark="次"
                      caption={examLook(entry).mark}
                      color={examLook(entry).color}
                      // 低いサムネイル：おすすめは数が多いので、1枚が画面の大半を占めないようにする
                      compact
                      // entry は記録のある試験（rows）から作る。G検定はまだ模様がないので、artMotifOfExam が undefined を返す
                      art={artMotifOfExam(examLook(entry).exam)}
                      kind="next"
                      seed={i}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* 次のステップ（G-4。PC の側と同じ中身。目印だけ分ける） */}
          <NextSteps steps={roadmap.steps} lead={roadmap.lead} testId="portal-roadmap-m" />

          {/* 各試験の記録（各サイトのマイページ）への行。文字と「＞」だけの行（LinkList） */}
          <LinkList
            label="試験ごとの記録"
            groups={[
              rows.flatMap(({ item, entry }) => {
                // 解き直し：おすすめ（next）の中に「間違えた問題」の解き直しがあれば、記録の行のすぐ下に並べる（新しい行き先は作らない）
                const retry = item.next.find((n) => n.href.includes("order=wrong"));
                return [
                  { href: examMyPageUrl(entry), label: `${entry.name}の記録`, icon: "history" as const },
                  ...(retry ? [{ href: retry.href, label: `${entry.name}：${retry.label}`, icon: "retry" as const }] : []),
                ];
              }),
            ]}
          />

          {notStarted.length > 0 && (
            <section aria-labelledby="m-more-title">
              <SectionHead id="m-more-title" title="ほかの試験も始めてみる" />
              <ExamChips exams={notStarted} />
            </section>
          )}
        </>
      )}
      <GuestOnlyNote sme={overview.sme} />
    </div>
  );
}

/**
 * 今日のまとめ（連続学習日数・最長・今日勉強したか）。小さなタイル3つを横に並べる。
 * 記録がまだないとき（streak が null）も、タイルの形はそのままにして 0日・まだ と出す。
 * 形を変えないのは、はじめての人にも「ここに何が出るのか」が分かるようにするためです。
 *
 * @param props.streak 連続学習日数（記録がなければ null）
 */
function TodaySummary({ streak }: { streak: PortalOverview["streak"] }) {
  const studiedToday = streak?.studiedToday ?? false;
  let message: string;
  if (!streak) message = "まだ記録がありません。どれかの試験で1問解くと、ここに日数が出ます。";
  else if (studiedToday) message = "今日も勉強しました。この調子です。";
  else message = "今日はまだ解いていません。1問解くと、連続の日数が続きます。";

  return (
    <section aria-labelledby="today-title" data-testid="streak">
      <h2 id="today-title" className="section-title mb-2">
        今日のまとめ
      </h2>
      {/* dl（説明つきの一覧）で「名前」と「値」を組にして、読み上げソフトでも対応が分かるようにする */}
      <dl className="grid grid-cols-3 gap-2 sm:gap-3">
        <Tile label="連続学習日数" testId="streak-current">
          <BigNumber value={streak?.current ?? 0} unit="日" />
        </Tile>
        <Tile label="最長の連続" testId="streak-longest">
          <BigNumber value={streak?.longest ?? 0} unit="日" />
        </Tile>
        <Tile label="今日の勉強" testId="streak-today">
          {/* 勉強したかどうかは、色（緑）だけでなく記号（◯）と文字でも示す */}
          {studiedToday ? (
            <span className="text-xl font-bold text-ok sm:text-2xl">
              <span aria-hidden="true">◯ </span>済み
            </span>
          ) : (
            <span className="text-xl font-bold text-sub sm:text-2xl">まだ</span>
          )}
        </Tile>
      </dl>
      <p className="mt-2 text-sm">{message}</p>
    </section>
  );
}

/**
 * まとめのタイル1つ（名前を上に小さく、値を下に大きく）。
 *
 * @param props.label 名前（dt）
 * @param props.testId 通し確認（E2E）で探すための印
 * @param props.children 値（dd の中身）
 */
function Tile({ label, testId, children }: { label: string; testId: string; children: ReactNode }) {
  return (
    <div className={`${PAPER} px-3 py-2 sm:px-4 sm:py-3`} data-testid={testId}>
      <dt className="text-xs text-sub">{label}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

/**
 * 大きい数字と、小さい単位（例：「4」を大きく「日」を小さく）。数字の幅をそろえる tabular-nums（桁がずれない数字）にする。
 *
 * @param props.value 数
 * @param props.unit 単位
 */
function BigNumber({ value, unit }: { value: number; unit: string }) {
  return (
    <span className="whitespace-nowrap text-navy">
      <span className="text-2xl font-bold tabular-nums sm:text-3xl">{value}</span>
      <span className="ml-0.5 text-sm font-bold">{unit}</span>
    </span>
  );
}

/**
 * 試験1つ分の行。
 *   1行め：試験の名前と「続きを解く」ボタン
 *   2行め（details の summary。押すと開く）：最後に解いた日・最近の正答率・合格の目安までのバー
 *   開いた中：くわしい数字と、次にやること・各試験のマイページへのリンク
 * 「続きを解く」を summary の外に置くのは、押せる部品（リンク）を、押せる部品（summary）の中に入れると、
 * 押したときにどちらが動くのか分かりにくく、読み上げソフトでも正しく伝わらないためです。
 *
 * @param props.item その試験の状況
 * @param props.entry 入口の試験の一覧（exams.ts）の情報
 * @param props.now 今の日時
 * @param props.primary 「続きを解く」を濃い色のボタンにするか（いちばん上の行だけ true）
 */
function ExamRow({ item, entry, now, primary }: { item: PortalExamOverview; entry: ExamEntry; now: Date; primary: boolean }) {
  const titleId = `exam-${item.exam}-title`;
  const next = item.next.slice(0, NEXT_MAX);
  // いちばんのおすすめ（next の1つめ）へ。おすすめがなければ、その試験のサイトの入口へ
  const resume = next[0] ?? { label: `${entry.name}を開く`, href: entry.url };

  return (
    <li className={PAPER} data-testid={`exam-card-${item.exam}`}>
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        <h3 id={titleId} className="min-w-0 font-bold leading-snug text-navy">
          {entry.name}
        </h3>
        {/*
          見える文字は「続きを解く」だけにして、行を短く保つ。読み上げソフトには、何を解くのかまで伝える
          （aria-label。見える文字「続きを解く」を先頭に含めて、音声で操作する人が、見えている文字で呼べるようにする）。
        */}
        <a
          href={resume.href}
          aria-label={`続きを解く：${resume.label}`}
          className={buttonClass(primary ? "primary" : "secondary", "md", "shrink-0 px-3 text-sm whitespace-nowrap")}
        >
          続きを解く
        </a>
      </div>

      <details className="group">
        {/*
          list-none と ::-webkit-details-marker を消すのは、ブラウザが付ける「▶」の印を消して、右の「くわしく ▾」にそろえるため
          （Safari は ::-webkit-details-marker で印を出すので、そちらも消す）
        */}
        <summary className="flex cursor-pointer list-none items-center gap-3 rounded-b-xl px-4 pt-1.5 pb-3 hover:bg-bg/60 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel [&::-webkit-details-marker]:hidden">
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="flex flex-wrap items-baseline gap-x-3 text-sm text-sub">
              <span>
                解いた日{" "}
                <time dateTime={item.lastStudiedAt ?? undefined} className="font-bold text-ink">
                  {formatRecentDay(item.lastStudiedAt, now)}
                </time>
              </span>
              <span>
                正答率{" "}
                {item.recentRate === null ? (
                  <span>まだ</span>
                ) : (
                  <>
                    <span className="text-base font-bold tabular-nums text-ink">{item.recentRate}</span>
                    <span className="text-xs">%</span>
                  </>
                )}
              </span>
            </p>
            <PassMeter item={item} />
          </div>
          <span className="shrink-0 text-xs font-bold text-navy">
            <span className="group-open:hidden">くわしく</span>
            <span className="hidden group-open:inline">とじる</span>
            {/* 開くと矢印が上を向く（group-open ＝ 外側の details が開いているとき） */}
            <span aria-hidden="true" className="ml-0.5 inline-block transition-transform group-open:rotate-180">
              ▾
            </span>
          </span>
        </summary>

        <ExamDetails item={item} entry={entry} next={next} />
      </details>
    </li>
  );
}

/**
 * 合格の目安までの小さなバー（行の2行め）。
 * バーの長さは「今の値 ÷ 目安」（届いていれば満タン）。数字はバーの右に短く出す（くわしい文は開いた中）。
 * 今の値は、最近の模擬試験（最大3回）の平均（2026-12-06 H-4）。1回分だけのときは、ラベルに「参考」と添える
 * （1回の値は、回のむずかしさでぶれるため。くわしい文と注記は、開いた中に出す）。
 * 模擬試験をまだ解いていなければ、空のバーではなく「模擬試験を解くと出ます」と文字で出す
 * （0% のバーは「0点だった」とも読めてしまい、まだ受けていないことが伝わらないため）。
 *
 * @param props.item その試験の状況
 */
function PassMeter({ item }: { item: PortalExamOverview }) {
  const pass = passView(item.exam, item.pass);
  const progress = passProgress(item.pass);
  if (!pass || progress === null) {
    return (
      <p className="flex items-center gap-2 text-sm">
        <span className="shrink-0 text-sub">合格の目安</span>
        <span className="text-xs text-sub">模擬試験を解くと出ます</span>
      </p>
    );
  }
  const diff = item.pass!.target - item.pass!.value;
  return (
    <p className="flex items-center gap-2 text-sm" data-testid="pass-meter">
      <span className="shrink-0 text-sub">
        合格の目安
        {pass.provisional && <span className="ml-1 text-xs">（参考）</span>}
      </span>
      {/* バーは見た目だけ（aria-hidden）。同じことを右の文字で伝えるので、読み上げではそちらを読む */}
      <span aria-hidden="true" className="relative h-2 min-w-12 flex-1 overflow-hidden rounded-full bg-line/50">
        <span
          className={`absolute inset-y-0 left-0 rounded-full ${pass.reached ? "bg-ok" : "bg-navy"}`}
          style={{ width: `${progress}%` }}
        />
      </span>
      <span className={`shrink-0 font-bold tabular-nums whitespace-nowrap ${pass.reached ? "text-ok" : "text-navy"}`}>
        {pass.reached ? (
          <>
            <span aria-hidden="true">◯ </span>目安以上
          </>
        ) : (
          `あと${diff}${item.pass!.unit}`
        )}
      </span>
    </p>
  );
}

/**
 * 行を開いた中身（くわしい数字・合格の目安の説明・苦手な分野・次にやること・各試験のマイページへのリンク）。
 *
 * @param props.item その試験の状況
 * @param props.entry 入口の試験の一覧の情報
 * @param props.next 次にやることのリンク（最大3つにしたもの）
 */
function ExamDetails({ item, entry, next }: { item: PortalExamOverview; entry: ExamEntry; next: PortalExamOverview["next"] }) {
  const pass = passView(item.exam, item.pass);
  return (
    <div className="space-y-4 border-t border-line/60 px-4 pt-3 pb-4 text-sm">
      {/*
        数の並びは、スマホで2列・行が横に広いとき（640px〜1023px。試験の行が1列）は4列。
        PC（1024px 以上）は試験の行が2列になって1つの行が狭くなるので、また2列に戻す（4列だと日付が「12月5／日」と折れたため）。
      */}
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 lg:grid-cols-2">
        <div>
          <dt className="text-xs text-sub">受験の数</dt>
          <dd>
            <SmallNumber value={item.attemptCount} unit="回" />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-sub">解いた問題の数</dt>
          <dd>
            <SmallNumber value={item.answeredCount} unit="問" />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-sub">最近の正答率</dt>
          {item.recentRate === null ? (
            <dd className="text-xs text-sub">練習か模擬試験を解くと出ます</dd>
          ) : (
            <>
              <dd>
                <SmallNumber value={item.recentRate} unit="%" />
              </dd>
              <dd className="text-xs text-sub">新しいほうから5回の平均</dd>
            </>
          )}
        </div>
        <div>
          <dt className="text-xs text-sub">最後に解いた日</dt>
          {/* whitespace-nowrap ＝ 日付の途中で折り返さない（「2026年12月5／日」のようにならないように） */}
          <dd className="font-bold whitespace-nowrap">{formatStudyDate(item.lastStudiedAt)}</dd>
        </div>
      </dl>

      {/*
        合格ラインまでの目安（2026-12-06 H-4。文は docs/spec/20-glossary-badge-gauge.md の 5章）。
        「最近の模擬試験3回の平均 64%（58〜70%）／このサイトの目安 70% → あと6%」の形。1回だけなら「参考（1回分）」。
        注記（本番の点数に換えたものではない・試験ごとの本番の合格点の説明）は、いつも出す。
      */}
      <div data-testid="pass">
        <h4 className="text-xs font-bold text-sub">{PASS_HEADING}</h4>
        {pass ? (
          <>
            <p className="mt-0.5">
              {pass.valueLabel} <span className="font-bold tabular-nums">{pass.valueText}</span>
              {pass.rangeText && <span className="tabular-nums text-sub">{pass.rangeText}</span>}／{pass.targetText}
            </p>
            {/* 届いたかどうかは、色だけでなく記号（◯）と文字でも示す */}
            <p className={`font-bold ${pass.reached ? "text-ok" : "text-navy"}`}>
              {pass.reached ? <span aria-hidden="true">◯ </span> : <span aria-hidden="true">→ </span>}
              {pass.distanceText}
            </p>
            <p className="mt-0.5 text-xs text-sub" data-testid="pass-note">
              {pass.note}
            </p>
          </>
        ) : (
          <p className="mt-0.5 text-sub">まだ模擬試験を解いていません。模擬試験を受けると、合格の目安までの距離が出ます。</p>
        )}
      </div>

      <div>
        <h4 className="text-xs font-bold text-sub">苦手な分野</h4>
        {item.weak ? (
          <p className="mt-0.5" data-testid="weak">
            {item.weak.label}（正答率 <span className="font-bold tabular-nums">{item.weak.rate}%</span>）
          </p>
        ) : (
          <p className="mt-0.5 text-sub">記録がまだ少ないので、決められません。</p>
        )}
      </div>

      {next.length > 0 && (
        <div>
          <h4 className="text-xs font-bold text-sub">次にやること</h4>
          <ul>
            {next.map((n) => (
              <li key={n.href + n.label}>
                <a href={n.href} className={LINK}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="border-t border-line/60 pt-1">
        <a href={examMyPageUrl(entry)} className={LINK}>
          {entry.name}のマイページを見る
        </a>
      </p>
    </div>
  );
}

/**
 * 開いた中の数字（数字は太く、単位は小さく。タイルより一段小さい）。
 *
 * @param props.value 数
 * @param props.unit 単位
 */
function SmallNumber({ value, unit }: { value: number; unit: string }) {
  return (
    <span className="whitespace-nowrap text-navy">
      <span className="text-lg font-bold tabular-nums">{value}</span>
      <span className="ml-0.5 text-xs font-bold">{unit}</span>
    </span>
  );
}

/**
 * 試験へのリンクの小さな丸い札（「始めてみる」の一覧・試験を選ぶ案内で使う）。
 *
 * @param props.exams 並べる試験
 */
function ExamChips({ exams }: { exams: ExamEntry[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {exams.map((e) => (
        <li key={e.id}>
          <a
            href={examHref(e) ?? e.url}
            className="inline-flex min-h-11 items-center gap-1 rounded-full border border-navy/30 bg-paper px-4 py-1.5 text-sm font-bold text-navy shadow-sm shadow-navy/5 hover:border-navy/70 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          >
            {e.name}
            <span aria-hidden="true">→</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * まだ解いていない試験（行の一覧の下に、小さなリンクでまとめる）。
 * 勉強している試験の行より目立たせないよう、見出しも小さめにする。
 *
 * @param props.exams まだ解いていない試験
 */
function NotStarted({ exams }: { exams: ExamEntry[] }) {
  return (
    <section aria-labelledby="not-started-title" data-testid="not-started">
      <h2 id="not-started-title" className="text-base font-bold text-navy">
        ほかの試験も始めてみる
      </h2>
      <p className="mt-0.5 mb-2 text-xs text-sub">まだ解いていない試験です。解き始めると、上の一覧に入ります。</p>
      <ExamChips exams={exams} />
    </section>
  );
}

/**
 * どの試験もまだ勉強していないときの、試験を選ぶ案内。
 *
 * @param props.exams 選べる試験（記録が残る、公開中の試験）
 */
function NoExams({ exams }: { exams: ExamEntry[] }) {
  return (
    <Notice kind="info" title="まだ、どの試験も解いていません" data-testid="no-exams">
      <p className="mb-3">試験を選んで解き始めると、ここに試験ごとの状況（正答率・合格の目安まで・苦手な分野）が出ます。</p>
      <ExamChips exams={exams} />
    </Notice>
  );
}

/**
 * ページの下の注記（数え方と、ここに出ない試験）。
 *   ・連続学習日数の数え方（以前は連続学習日数のカードの中に書いていたが、スマホで最初の画面に試験の行が入るよう、下に移した）
 *   ・登録なしで使う試験（共通テストなど）がここに出ない理由。「解いたのに出ない」と迷わないように、名前を挙げて伝える。
 */
function GuestOnlyNote({sme}: {sme?: PortalOverview["sme"]}) {
  const names = guestOnlyExams().map((e) => e.name);
  return (
    <div className="space-y-1 text-xs text-sub">
      {sme && <section className="mb-4 rounded-xl border border-line bg-paper p-4 text-base text-navy">
        <h2 className="font-bold">中小企業診断士 第1次試験</h2>
        <p>解いた問題 {sme.tried}問 · 延べ{sme.total}回中{sme.correct}回正解（{Math.round(100*sme.correct/sme.total)}%）</p>
        <a className="underline" href={"/sme"}>診断士の演習・復習へ</a>
      </section>}
      <p>同じ日に複数の試験を学習しても、連続学習日数は1日として数えます。</p>
      {names.length > 0 && <p>{names.join("・")}の学習履歴はブラウザ内に保存されるため、ここには表示されません。</p>}
    </div>
  );
}
