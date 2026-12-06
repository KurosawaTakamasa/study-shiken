/*
  ================================================================
  トップの試験のカード1枚
  ================================================================
  2026-12-06（G-3）に、530行あった src/app/page.tsx を部品に分けたときに、ここへ移しました（見た目は変えていません）。
*/

import type { ArtMotif } from "@study-shiken/ui/ExamArt";
import { Thumb } from "@study-shiken/ui/MobileParts";

import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { examHref, statusLabel, type ExamCategory, type ExamEntry } from "@/lib/exams";

/**
 * 試験のカードの上の線の色（2026-12-06 開発者の決定「試験ごとにアクセントの色を変え、入口のカードの色の印もそれに合わせる」）。
 * 各試験のサイトのアクセントの色（packages/ui/src/brand.css の --color-exam-…。docs/design/brand.md の 8章）と同じにして、
 * 入口でカードを選んでサイトへ移ったときに、同じ色で「つながっている」と分かるようにする。
 * Tailwind はファイルの中の文字からクラスを見つけるので、"border-t-exam-" + id のように組み立てず、そのまま書く。
 */
const EXAM_CARD_TOP: Record<string, string> = {
  fe: "border-t-exam-fe",
  sc: "border-t-exam-sc",
  clf: "border-t-exam-clf",
  aif: "border-t-exam-aif",
  saa: "border-t-exam-saa",
  aib: "border-t-exam-aib",
  joho1: "border-t-exam-joho1",
  bio: "border-t-exam-bio",
};

/**
 * その試験に、アクセントの色（--color-exam-<id>）と絵柄（ExamArt のモチーフ）があるか。
 * 上の表にある試験だけが、色と絵柄を持つ（記事のサムネイル ArticleShelf.tsx でも使う）。
 *
 * @param id 試験の id
 * @returns 絵柄のモチーフの名前。なければ null
 */
export function examMotif(id: string): ArtMotif | null {
  return id in EXAM_CARD_TOP ? (id as ArtMotif) : null;
}

/**
 * 試験のカード1枚。
 * 試験名・補足・使い方の目安の印・できること（3つ）・ボタンを、どの試験でも同じ形で並べる（見比べやすくするため）。
 * 公開中ならアプリへのボタンを出し、準備中なら「準備中」の印だけ出す（リンクは出さない）。
 * 「公開中」の印は出さない（ほとんどが公開中で、印が並ぶとかえって読みにくいため）。
 *
 * @param props.exam 試験の情報
 * @param props.category 試験の分野（カードの上の線の色）
 */
export function ExamCard({ exam, category }: { exam: ExamEntry; category: ExamCategory }) {
  const href = examHref(exam);
  const motif = examMotif(exam.id);
  return (
    <Card
      as="article"
      // カードの上の線は、その試験のサイトのアクセントの色（EXAM_CARD_TOP）。一覧にない試験は、分野の色のまま
      className={`flex h-full flex-col border-t-4 ${EXAM_CARD_TOP[exam.id] ?? category.accent.cardTop}`}
      data-testid={`exam-${exam.id}`}
    >
      {/*
        サムネイル（スマホ・タブレットの見た目のときだけ。2026-12-06 開発者の依頼「note のアプリのような雰囲気に」）。
        画像は作らず、その試験のサイトのアクセントの色（--color-exam-<id>）に、試験の略号を大きく出す。
        飾りなので読み上げない（Thumb の中で aria-hidden）。カードの名前・リンクは変わらない。
      */}
      {motif && (
        <Thumb
          mark={exam.id.toUpperCase()}
          caption={category.title}
          color={`var(--color-exam-${exam.id})`}
          // 絵柄：その試験のモチーフと、試験のカードの模様（輪）。ExamArt.tsx（2026-12-06「カードが単調なので絵柄を」）
          art={motif}
          kind="exam"
          className="mb-3 hidden aspect-[16/9] w-full mob:flex"
        />
      )}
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
        「対応」の札（2026-12-06 H-2）。どの版・どの形式に合わせてあるかを1つだけ出す（注・確認日・出典は、その試験のサイトのトップ）。
        各サイトのトップと同じ形（.chip。頭に ✓）にして、カードの中では少し小さくする（text-xs は .chip の字の大きさより強い）。
        長い札（支援士）はスマホで折り返すので、文節の途中で折れないよう break-keep にし、入りきらない語だけ折る。
      */}
      {exam.coverageLabel && (
        <p className="mt-2">
          <span className="chip text-xs break-keep [overflow-wrap:anywhere]" data-testid="exam-coverage">
            {exam.coverageLabel}
          </span>
        </p>
      )}
      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="使い方の目安">
        {exam.tags.map((t) => (
          <li key={t} className={`rounded border px-1.5 py-0.5 text-xs font-bold ${category.accent.chip}`}>
            {t}
          </li>
        ))}
      </ul>
      <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm">
        {exam.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      {href !== null ? (
        // 別のサイト（サブドメイン）へ移るので、Next.js の Link ではなく、ふつうの <a> を使う。
        // 文字の折り返し：日本語は、ブラウザがどの文字の間でも折り返してよいと考えるため、スマホの細い画面では
        // 「AWS 認定 AI プラク／ティショナーの演習へ」のように語の途中で折れてしまいます。そこで、
        //   break-keep（word-break: keep-all）＝ 空白の位置でだけ折り返す
        //   [overflow-wrap:anywhere] ＝ それでも1行に入りきらない語だけは、どこで折ってもよい（カードが横にはみ出さないように）
        // の2つを付けます。「語を折り返さない箱」にすると、いちばん長い語に合わせてカードの列ごと広がり、画面からはみ出しました。
        <a href={href} className={buttonClass("primary", "md", "mt-4 w-full text-center break-keep [overflow-wrap:anywhere]")}>
          {exam.name}の演習へ
        </a>
      ) : (
        <p className="mt-4 text-sm text-sub">公開まで、もうしばらくお待ちください。</p>
      )}
    </Card>
  );
}
