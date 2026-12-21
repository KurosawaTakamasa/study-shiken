/*
  ================================================================
  トップの試験のくわしいカード1枚（分野のまとまりの中。src/components/home/CategorySection.tsx）
  ================================================================
  2026-12-06（G-3）に、530行あった src/app/page.tsx を部品に分けたときに、ここへ移しました。

  ■ 2026-12-13 の見直し（開発者の決定「案B」）
    ・ページの上に「試験を選ぶ」の一覧（ExamPicker.tsx）ができ、色の札はそちらで出すので、
      このカードのサムネイル（スマホの見た目のときだけ出ていた 16:9 の色の板）はやめました（ページを短くするため）。
    ・「対応」の札と、使い方の目安の印を1行にまとめました（小さな文字の段が4つ重なって、どこを読めばよいか分かりにくかったため）。
    ・ボタンは「演習をはじめる」と短くし、紺の面（primary）から白い面（secondary）にしました。
      前は「AWS 認定 ソリューションアーキテクト アソシエイトの演習へ」のように試験の名前をくり返し、2行に折れた紺のボタンが
      ページに13個並んでいました。紺の面は「1画面に1つ」の決まり（docs/design/brand.md の 7章）なので、登録の案内だけに残します。
      読み上げソフトには、aria-label で「◯◯の演習をはじめる」と、どの試験かが分かる名前を伝えます。
*/

import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { examHref, statusLabel, type ExamCategory, type ExamEntry } from "@/lib/exams";

/**
 * 試験のカードの上の線の色（2026-12-06 開発者の決定「試験ごとにアクセントの色を変え、入口のカードの色の印もそれに合わせる」）。
 * 各試験のサイトのアクセントの色（packages/ui/src/brand.css の --color-exam-…。docs/design/brand.md の 8章）と同じにして、
 * 入口でカードを選んでサイトへ移ったときに、同じ色で「つながっている」と分かるようにする。
 * Tailwind はファイルの中の文字からクラスを見つけるので、"border-t-exam-" + id のように組み立てず、そのまま書く。
 * G検定は、一覧の ID が "g-kentei"、色の名前が "gk"（2026-12-13 に足した。前は無くて、分野の色のままだった）。
 */
const EXAM_CARD_TOP: Record<string, string> = {
  fe: "border-t-exam-fe",
  sc: "border-t-exam-sc",
  clf: "border-t-exam-clf",
  aif: "border-t-exam-aif",
  saa: "border-t-exam-saa",
  aib: "border-t-exam-aib",
  "g-kentei": "border-t-exam-gk",
  // Python 3 実践試験（2026-12-15 の PY-4。道の id も "pyj"）。公開（PY-6）までは準備中なので、カードは出ない
  pyj: "border-t-exam-pyj",
  // AWS デベロッパー アソシエイト（2026-12-21。道の id も "dva"）。問題がそろって公開するまでは planned なので、カードは出ない
  dva: "border-t-exam-dva",
  joho1: "border-t-exam-joho1",
  bio: "border-t-exam-bio",
};

/**
 * 試験のくわしいカード1枚。
 * 試験名・補足・印（対応の札と使い方の目安）・できること（3つ）・ボタンを、どの試験でも同じ形で並べる（見比べやすくするため）。
 * 公開中ならアプリへのボタンを出し、準備中なら「準備中」の印だけ出す（リンクは出さない）。
 * 「公開中」の印は出さない（ほとんどが公開中で、印が並ぶとかえって読みにくいため）。
 *
 * @param props.exam 試験の情報
 * @param props.category 試験の分野（印の色。一覧にない試験は、カードの上の線も分野の色）
 */
export function ExamCard({ exam, category }: { exam: ExamEntry; category: ExamCategory }) {
  const href = examHref(exam);
  return (
    <Card
      as="article"
      // カードの上の線は、その試験のサイトのアクセントの色（EXAM_CARD_TOP）。一覧にない試験は、分野の色のまま
      className={`flex h-full flex-col border-t-4 ${EXAM_CARD_TOP[exam.id] ?? category.accent.cardTop}`}
      data-testid={`exam-${exam.id}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-navy">{exam.name}</h3>
        {href === null && (
          // 状態の印。色だけでなく、記号と文字でも伝える
          <span className="shrink-0 rounded-full border border-sub px-2 py-0.5 text-xs font-bold text-sub" data-testid="exam-status">
            <span aria-hidden="true">○ </span>
            {statusLabel(exam.status)}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-sm text-sub">{exam.sub}</p>
      {/*
        印の行（2026-12-13 に1行にまとめた）：「対応」の札（2026-12-06 H-2。頭に ✓ の .chip）と、使い方の目安の印。
        対応の札は、どの版・どの形式に合わせてあるかを1つだけ出す（注・確認日・出典は、その試験のサイトのトップ）。
        長い札（支援士）はスマホで折り返すので、文節の途中で折れないよう break-keep にし、入りきらない語だけ折る。
        <ul> の中に札も入れると「使い方の目安」の一覧の数が変わるので、札は <ul> の外の <span> のまま、行（flex）だけを共にする。
        （<ul> を display: contents にすると、一部のブラウザで「一覧」として読み上げられなくなるので、<ul> も1つの箱として並べる）
      */}
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {exam.coverageLabel && (
          <span className="chip text-xs break-keep [overflow-wrap:anywhere]" data-testid="exam-coverage">
            {exam.coverageLabel}
          </span>
        )}
        <ul className="flex flex-wrap gap-1.5" aria-label="使い方の目安">
          {exam.tags.map((t) => (
            <li key={t} className={`rounded border px-1.5 py-0.5 text-xs font-bold ${category.accent.chip}`}>
              {t}
            </li>
          ))}
        </ul>
      </div>
      <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm">
        {exam.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {href !== null ? (
        // 別のサイト（サブドメイン）へ移るので、Next.js の Link ではなく、ふつうの <a> を使う。
        // 見た目の文字は短く、読み上げの名前（aria-label）には試験の名前を入れる（「演習をはじめる」が9つ並ぶと、どれか分からないため）
        <a href={href} aria-label={`${exam.name}の演習をはじめる`} className={buttonClass("secondary", "md", "mt-4 w-full text-center")}>
          演習をはじめる
        </a>
      ) : (
        <p className="mt-4 text-sm text-sub">公開まで、もうしばらくお待ちください。</p>
      )}
    </Card>
  );
}
