/*
  ================================================================
  PromoSlot：あとから差し込める枠（本・勉強の道具の紹介、機能の予告。G-5）
  ================================================================
  docs/spec/17-growth.md 6章の設計どおりの部品です。中身は packages/ui/src/promo/config.ts に書きます。
  そのページに合う候補を集め（promo/pick.ts の promoCandidates）、開くたびに、その中から1つを見せます（PromoRotator.tsx）。
  見た目は「次のステップ」（NextSteps.tsx）のカードに合わせています（試験の色と絵柄のサムネイル・種類の札・太字の題）。

  ■ どれを出すか（開発者の指示 2026-12-06「開くたびに変わるようにして」「記事の話題に合うものを先に」）
    1. 記事の話題（tags）に合う候補があれば、その中からだけ、乱数で1つ。
    2. なければ、その試験に合う候補（どの試験にも合う充電器・キーボードなど）の中から、乱数で1つ。
    乱数はブラウザで引きます（サーバーで引くと、静的な HTML が人によって変わり、Cache Components の build も止まるため）。

  ■ 決まり（6-2。UI を崩さないため・法令のため）
    - 候補がなければ、何も出さない（null）。見出しも余白も出さないので、場所も取らない。
    - 1ページに1枠まで。この部品は1つしか見せないので、1ページに1つだけ置けば守れる
      （今、置いているのは各サイトの記事の最後〈ArticlePage.tsx〉の1か所だけ）。
    - 問題を解く画面・解説の上・点数の上には置かない（勉強のじゃまをせず、広告を「答え」と見まちがえないため）。
    - アフィリエイト（紹介した商品が買われると、紹介した側に収入が入るしくみ）のリンクには、「PR」の札を付ける。
      2023年10月から、広告なのに広告と分からない表示（ステルスマーケティング）は、景品表示法で禁止されているためです。
    - リンクには rel="sponsored noopener" を付け、新しいタブで開く。
        sponsored … 「お金の関係があるリンク」と検索エンジンに伝える印（Google の決まり）
        noopener  … 開いた先のページから、元のタブ（window.opener）を操作させない印（タブを偽のページに書きかえる悪用を防ぐ）
    - Amazon のリンクのすぐ下に、アソシエイト・プログラム運営規約（第5条）の決まりの文
      「Amazonのアソシエイトとして、スタディしけんは適格販売により収入を得ています。」を出す。

  ■ 外のスクリプトも、外の画像も読み込まない
    Amazon の商品の画像や、広告の会社のスクリプトを読むと、ページを開いただけで外のサーバーに「だれがどのページを見たか」が届きます。
    スタディしけんは「人を追いかけない」と約束している（プライバシーポリシーの5章）ので、文字のカードにして、
    表紙の代わりには、試験の色と絵柄（ExamArt.tsx。MobileParts.tsx の Thumb）を使います。
    外へ何かが送られるのは、利用者がリンクを押して Amazon のサイトへ移ったときだけです。
*/

import type { ExamId } from "@study-shiken/roadmap/nodes";

import type { ArtMotif } from "./ExamArt";
import { Thumb } from "./MobileParts";
import { PROMOS, type Promo, type PromoKind } from "./promo/config";
import { promoCandidates, type PromoContext } from "./promo/pick";
import { PromoRotator } from "./PromoRotator";

/** Amazon アソシエイト・プログラム運営規約（第5条）が求める表示。［乙の名称］にサイトの名前を入れたもの */
export const AMAZON_ASSOCIATE_NOTICE = "Amazonのアソシエイトとして、スタディしけんは適格販売により収入を得ています。";

/** 種類ごとの、見出しの文字 */
const HEADING: Record<PromoKind, string> = {
  book: "本の紹介",
  goods: "勉強の道具の紹介",
  feature: "お知らせ",
};

/** 種類ごとの、カードの中の札の文字（サムネイルは読み上げないので、種類は文字でも伝える） */
const KIND_LABEL: Record<PromoKind, string> = {
  book: "本",
  goods: "勉強の道具",
  feature: "新しい機能",
};

/** 種類ごとの、サムネイルに大きく出す文字 */
const THUMB_MARK: Record<PromoKind, string> = {
  book: "本",
  goods: "道具",
  feature: "新",
};

/** 絵柄（モチーフ）のある試験の ID（NextSteps.tsx と同じ） */
const MOTIF_EXAMS: readonly ArtMotif[] = ["fe", "sc", "clf", "saa", "aif", "aib", "joho1", "bio"];

/**
 * 候補1件のカード（見出し・PR の札・リンクのカード・決まりの表示）。
 * 見出しを候補ごとに持つのは、種類（本・道具）で見出しが変わるためです。見せていない候補は、読み上げられません（PromoRotator.tsx）。
 *
 * @param props.promo 紹介1件
 * @param props.exam このページの試験（サムネイルの色と絵柄）
 * @param props.index 候補の番め（id を重ねないため）
 */
function PromoCard({ promo, exam, index }: { promo: Promo; exam: ExamId; index: number }) {
  const isAd = promo.affiliate !== undefined;
  // 外のサイトへのリンク（http で始まる）だけ、新しいタブで開く。このサイトの中の機能の案内は、同じタブで
  const external = /^https?:\/\//.test(promo.href);
  const titleId = `promo-slot-title-${index}`;
  const noticeId = `promo-slot-notice-${index}`;
  const motif = (MOTIF_EXAMS as readonly string[]).includes(exam) ? (exam as ArtMotif) : undefined;
  // 画像は、自分のサイトに置いたもの（"/" で始まる道。"//" で始まる外の URL は除く）だけ使う。外の画像は読み込まない
  const ownImage = promo.image && /^\/(?!\/)/.test(promo.image) ? promo.image : undefined;

  return (
    <aside aria-labelledby={titleId} data-testid="promo-slot-item" data-promo-id={promo.id}>
      <div className="mb-2 flex items-center gap-2">
        <h2 id={titleId} className="section-title">
          {HEADING[promo.kind]}
        </h2>
        {/* PR の札：広告だと、ひと目で分かるように（ステルスマーケティングの規制）。見出しのすぐ横に置く */}
        {isAd && (
          <span className="inline-block rounded border border-sub px-1.5 py-0.5 text-[11px] leading-none font-bold text-sub" data-testid="promo-pr">
            PR
          </span>
        )}
      </div>
      <a
        href={promo.href}
        {...(external ? { target: "_blank", rel: isAd ? "sponsored noopener" : "noopener" } : {})}
        aria-describedby={isAd ? noticeId : undefined}
        data-testid="promo-slot-card"
        className="group flex items-stretch gap-4 rounded-2xl border border-line bg-paper p-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      >
        {ownImage ? (
          // 自分のサイトの画像だけ。飾りなので alt="" で読み上げない（名前はとなりの文字にある）
          // eslint-disable-next-line @next/next/no-img-element -- 小さな画像1枚。next/image の設定を、共通の部品に持ちこまないため
          <img src={ownImage} alt="" className="aspect-[3/4] w-20 shrink-0 rounded-xl object-cover sm:w-24" />
        ) : (
          // 表紙の代わり：試験の色と絵柄（Amazon の画像は使わない）。種類を大きな文字で
          <Thumb
            mark={THUMB_MARK[promo.kind]}
            color={`var(--color-exam-${exam})`}
            art={motif}
            kind="next"
            seed={index + 1}
            small
            className="aspect-[3/4] w-20 shrink-0 self-start sm:w-24"
          />
        )}
        <span className="flex min-w-0 flex-col">
          <span className="block">
            <span className="inline-block rounded-full border border-line px-2 py-0.5 text-[11px] leading-none font-bold text-sub">
              {KIND_LABEL[promo.kind]}
              {promo.status === "coming-soon" && "（準備中）"}
            </span>
          </span>
          <span className="mt-1 block leading-snug font-bold text-ink group-hover:underline">{promo.title}</span>
          <span className="mt-1 block text-xs leading-relaxed text-sub">{promo.note}</span>
          {external && (
            <span className="mt-auto block pt-2 text-xs font-bold text-navy">
              {promo.affiliate === "amazon" ? "Amazon で見る" : "くわしく見る"}
              {/* 新しいタブで開くことを、文字で先に伝える（記事の Ext と同じ書き方） */}
              <span className="font-normal">（新しいタブで開きます）</span>
            </span>
          )}
        </span>
      </a>
      {/* Amazon アソシエイトの決まりの表示（運営規約 第5条）。PR の枠のすぐ下に短く */}
      {promo.affiliate === "amazon" && (
        <p id={noticeId} className="mt-2 text-xs text-sub" data-testid="promo-notice">
          {AMAZON_ASSOCIATE_NOTICE}
        </p>
      )}
    </aside>
  );
}

/**
 * 差し込む枠。候補がなければ何も出さない。
 * サーバーで候補のカードを全部作り（だれが見ても同じ HTML）、どれを見せるかは、ブラウザで PromoRotator が決めます。
 *
 * @param props.placement 置いた場所（今は "article-end" だけで使っている）
 * @param props.exam このページの試験
 * @param props.tags このページの話題（記事のタグ）
 * @param props.promos 設定（省略すると promo/config.ts の PROMOS。テストで別の配列を渡すため）
 * @param props.className 外側に足すクラス（上の余白など）
 */
export function PromoSlot({
  placement,
  exam,
  tags,
  promos = PROMOS,
  className = "",
}: PromoContext & { promos?: readonly Promo[]; className?: string }) {
  const candidates = promoCandidates(promos, { placement, exam, tags });
  if (candidates.length === 0) return null;
  return (
    <div className={className}>
      <PromoRotator>
        {candidates.map((promo, i) => (
          <PromoCard key={promo.id} promo={promo} exam={exam} index={i} />
        ))}
      </PromoRotator>
    </div>
  );
}
