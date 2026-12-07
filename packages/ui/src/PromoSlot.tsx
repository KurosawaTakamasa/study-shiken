/*
  ================================================================
  PromoSlot：あとから差し込める枠（本・勉強の道具の紹介、機能の予告。G-5）
  ================================================================
  docs/spec/17-growth.md 6章の設計どおりの部品です。中身は packages/ui/src/promo/config.ts に書きます。
  そのページに合う候補を集め（promo/pick.ts の promoCandidates）、開くたびに、その中から1つを見せます（PromoRotator.tsx）。
  見た目は「次のステップ」（NextSteps.tsx）のカードに合わせています（試験の色と絵柄のサムネイル・種類の札・太字の題）。

  ■ どれを出すか（開発者の指示 2026-12-06「開くたびに変わるようにして」「記事の話題に合うものを先に」）
    1. 記事の話題（tags）に合う候補があれば、その中からだけ。
    2. なければ、その試験に合う候補（どの試験にも合う充電器・キーボードなど）から。
    乱数はブラウザで引きます（サーバーで引くと、静的な HTML が人によって変わり、Cache Components の build も止まるため）。

  ■ 本は「種類ごとに1冊ずつ」並べる（2026-12-07。開発者の依頼「より効果的なアフィリエイト広告の出し方を考えて実装して」）
    1冊だけを出すと、読む人には「自分に合う本か」が分からず、比べる材料もありません。そこで本は、
    テキスト・問題集・直前対策の種類ごとのまとまりにし（promo/pick.ts の promoGroups）、まとまりごとに1冊を選んで並べます（棚の形）。
    種類の札で「どんなときに使う本か」が分かるので、選びやすくなります。
      - 記事の最後 … 3つまで（テキスト → 問題集 → 直前対策）
      - 結果の画面のいちばん下 … 2つまで。目安に届いていなければテキストから、届いていれば問題集・直前対策から
    本がない試験（AIB など）は、今までどおり、候補から1件だけ（勉強の道具など）を出します。

  ■ 決まり（6-2。UI を崩さないため・法令のため）
    - 候補がなければ、何も出さない（null）。見出しも余白も出さないので、場所も取らない。
    - 1ページに1枠まで。この部品は1つの枠にまとめて出すので、1ページに1つだけ置けば守れる
      （置いているのは、各サイトの記事の最後〈ArticlePage.tsx〉と、結果の画面のいちばん下）。
    - 問題を解く画面・解説の上・点数の上には置かない（勉強のじゃまをせず、広告を「答え」と見まちがえないため）。
    - アフィリエイト（紹介した商品が買われると、紹介した側に収入が入るしくみ）のリンクには、「PR」の札を付ける。
      2023年10月から、広告なのに広告と分からない表示（ステルスマーケティング）は、景品表示法で禁止されているためです。
    - リンクには rel="sponsored noopener" を付け、新しいタブで開く。
        sponsored … 「お金の関係があるリンク」と検索エンジンに伝える印（Google の決まり）
        noopener  … 開いた先のページから、元のタブ（window.opener）を操作させない印（タブを偽のページに書きかえる悪用を防ぐ）
    - Amazon のリンクのすぐ下に、アソシエイト・プログラム運営規約（第5条）の決まりの文
      「Amazonのアソシエイトとして、スタディしけんは適格販売により収入を得ています。」を出す。

  ■ 外のスクリプトは読み込まない。外の画像は、決まった置き場所の商品の画像だけ（2026-12-07 から）
    広告の会社のスクリプトを読むと、ページを開いただけで外のサーバーに「だれがどのページを見たか」が届きます。
    スタディしけんは「人を追いかけない」と約束している（プライバシーポリシーの5章）ので、スクリプトは読みません。
    商品の画像は、開発者の決定（2026-12-07「Amazon の画像を出す」）で、設定に remoteImage があるときだけ出します。
    そのときも、見せているカードの分だけ・画面に近づいてから・どのページかを伝えずに読みます（PromoImage.tsx）。
    画像がないときは、表紙の代わりに試験の色と絵柄（ExamArt.tsx。MobileParts.tsx の Thumb）を使います。
*/

import type { ExamId } from "@study-shiken/roadmap/nodes";

import type { ArtMotif } from "./ExamArt";
import { Thumb } from "./MobileParts";
import { isAllowedRemoteImage, PROMOS, type Promo, type PromoKind, type PromoRole } from "./promo/config";
import { promoGroups, type PromoContext, type PromoGroup } from "./promo/pick";
import { PromoImage } from "./PromoImage";
import { PromoRotator } from "./PromoRotator";

/** Amazon アソシエイト・プログラム運営規約（第5条）が求める表示。［乙の名称］にサイトの名前を入れたもの */
export const AMAZON_ASSOCIATE_NOTICE = "Amazonのアソシエイトとして、スタディしけんは適格販売により収入を得ています。";

/** 種類ごとの、見出しの文字 */
const HEADING: Record<PromoKind, string> = {
  book: "本の紹介",
  course: "講座の紹介",
  goods: "勉強の道具の紹介",
  feature: "お知らせ",
};

/** 種類ごとの、カードの中の札の文字（サムネイルは読み上げないので、種類は文字でも伝える） */
const KIND_LABEL: Record<PromoKind, string> = {
  book: "本",
  course: "講座",
  goods: "勉強の道具",
  feature: "新しい機能",
};

/** 種類ごとの、サムネイルに大きく出す文字 */
const THUMB_MARK: Record<PromoKind, string> = {
  book: "本",
  course: "講座",
  goods: "道具",
  feature: "新",
};

/** 棚の形のときの、まとまりごとの札（どんなときに使うものか。カードの左上に出す） */
const GROUP_LABEL: Record<PromoRole | "course" | "goods", string> = {
  text: "テキスト",
  drill: "問題集",
  cram: "直前対策",
  course: "講座",
  goods: "勉強の道具",
};

/** 棚の形のときの、まとまりごとの短い説明（札の横に出す。誇張しない） */
const GROUP_HINT: Record<PromoRole | "course" | "goods", string> = {
  text: "説明を読んで範囲を整理したいときに",
  drill: "問題をたくさん解いて慣れたいときに",
  cram: "試験の前に要点を見直したいときに",
  course: "動画などで順に学びたいときに",
  goods: "記事の内容を、手を動かして確かめたいときに",
};

/** 絵柄（モチーフ）のある試験の ID（NextSteps.tsx と同じ） */
const MOTIF_EXAMS: readonly ArtMotif[] = ["fe", "sc", "clf", "saa", "aif", "aib", "joho1", "bio"];

/** PR の札：広告だと、ひと目で分かるように（ステルスマーケティングの規制）。見出しやカードの札のすぐ横に置く */
function PrBadge() {
  return (
    <span className="inline-block rounded border border-sub px-1.5 py-0.5 text-[11px] leading-none font-bold text-sub" data-testid="promo-pr">
      PR
    </span>
  );
}

/**
 * リンクのカード（サムネイル・札・題・説明・行き先の案内）。1件だけの形と、棚の形の両方で使う。
 *
 * @param props.promo 紹介1件
 * @param props.exam このページの試験（サムネイルの色と絵柄）
 * @param props.index 候補の番め（サムネイルの模様を変えるため）
 * @param props.label カードの左上の札の文字（1件だけの形では種類、棚の形では「テキスト」などの使い方）
 * @param props.withPr 札の横に PR の札も出すか（棚の形。見出しのない1枚ずつのカードでも広告だと分かるように）
 * @param props.describedBy 決まりの表示の id（読み上げで、リンクの説明として一緒に読む）
 */
function CardLink({
  promo,
  exam,
  index,
  label,
  withPr = false,
  describedBy,
}: {
  promo: Promo;
  exam: ExamId;
  index: number;
  label: string;
  withPr?: boolean;
  describedBy?: string;
}) {
  const isAd = promo.affiliate !== undefined;
  // 外のサイトへのリンク（http で始まる）だけ、新しいタブで開く。このサイトの中の機能の案内は、同じタブで
  const external = /^https?:\/\//.test(promo.href);
  const motif = (MOTIF_EXAMS as readonly string[]).includes(exam) ? (exam as ArtMotif) : undefined;
  // image は、自分のサイトに置いたもの（"/" で始まる道。"//" で始まる外の URL は除く）だけ使う。外の画像は remoteImage で、決まった置き場所のものだけ
  const ownImage = promo.image && /^\/(?!\/)/.test(promo.image) ? promo.image : undefined;
  // 画像がないときの表紙の代わり：試験の色と絵柄。種類を大きな文字で
  const thumb = (
    <Thumb
      mark={THUMB_MARK[promo.kind]}
      color={`var(--color-exam-${exam})`}
      art={motif}
      kind="next"
      seed={index + 1}
      small
      className="aspect-[3/4] w-20 shrink-0 self-start sm:w-24"
    />
  );

  return (
    <a
      href={promo.href}
      {...(external ? { target: "_blank", rel: isAd ? "sponsored noopener" : "noopener" } : {})}
      aria-describedby={isAd ? describedBy : undefined}
      data-testid="promo-slot-card"
      className="group flex items-stretch gap-4 rounded-2xl border border-line bg-paper p-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
    >
      {ownImage ? (
        // 自分のサイトの画像だけ。飾りなので alt="" で読み上げない（名前はとなりの文字にある）
        // eslint-disable-next-line @next/next/no-img-element -- 小さな画像1枚。next/image の設定を、共通の部品に持ちこまないため
        <img src={ownImage} alt="" className="aspect-[3/4] w-20 shrink-0 rounded-xl object-cover sm:w-24" />
      ) : isAllowedRemoteImage(promo.remoteImage) ? (
        // 商品の画像（Amazon などの画像のサーバーから。見せているときだけ・読めなければ絵柄に戻る。PromoImage.tsx）
        <PromoImage src={promo.remoteImage} fallback={thumb} className="aspect-[3/4] w-20 shrink-0 self-start rounded-xl sm:w-24" />
      ) : (
        thumb
      )}
      <span className="flex min-w-0 flex-col">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="inline-block rounded-full border border-line px-2 py-0.5 text-[11px] leading-none font-bold text-sub">
            {label}
            {promo.status === "coming-soon" && "（準備中）"}
          </span>
          {withPr && isAd && <PrBadge />}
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
  );
}

/** Amazon アソシエイトの決まりの表示（運営規約 第5条）。PR の枠のすぐ下に短く */
function AmazonNotice({ id }: { id: string }) {
  return (
    <p id={id} className="mt-2 text-xs text-sub" data-testid="promo-notice">
      {AMAZON_ASSOCIATE_NOTICE}
    </p>
  );
}

/**
 * 1件だけの形の、候補1件（見出し・PR の札・リンクのカード・決まりの表示）。本も講座もない試験で使う。
 * 見出しを候補ごとに持つのは、種類（道具・お知らせ）で見出しが変わるためです。見せていない候補は、読み上げられません（PromoRotator.tsx）。
 *
 * @param props.promo 紹介1件
 * @param props.exam このページの試験（サムネイルの色と絵柄）
 * @param props.index 候補の番め（id を重ねないため）
 */
function SingleCard({ promo, exam, index }: { promo: Promo; exam: ExamId; index: number }) {
  const isAd = promo.affiliate !== undefined;
  const titleId = `promo-slot-title-${index}`;
  const noticeId = `promo-slot-notice-${index}`;
  return (
    <aside aria-labelledby={titleId} data-testid="promo-slot-item" data-promo-id={promo.id}>
      <div className="mb-2 flex items-center gap-2">
        <h2 id={titleId} className="section-title">
          {HEADING[promo.kind]}
        </h2>
        {isAd && <PrBadge />}
      </div>
      <CardLink promo={promo} exam={exam} index={index} label={KIND_LABEL[promo.kind]} describedBy={noticeId} />
      {promo.affiliate === "amazon" && <AmazonNotice id={noticeId} />}
    </aside>
  );
}

/**
 * 棚の形の見出しの下の一文（どんな人に向けた紹介か）。点数のことを書くのは結果の画面だけ。効果は約束しない。
 *
 * @param ctx ページのこと
 * @returns 一文
 */
function shelfIntro(ctx: PromoContext): string {
  if (ctx.placement === "result-below") {
    return ctx.passed
      ? "このサイトの目安に届いた人へ。本番までに、問題演習を増やしたいときの本です。"
      : "目安に届かなかった分野は、説明を読み直すと整理しやすくなります。基礎を固めたいときの本です。";
  }
  return "使い方の種類ごとに1冊ずつ紹介します（開くたびに入れかわります）。";
}

/**
 * 棚の形（本・講座を、種類ごとに1件ずつ並べる）。まとまりごとに、ブラウザで1件を選んで見せる。
 *
 * @param props.groups 並べるまとまり（promoGroups の結果）
 * @param props.exam このページの試験
 * @param props.ctx ページのこと（見出しの下の一文に使う）
 */
function Shelf({ groups, exam, ctx }: { groups: PromoGroup[]; exam: ExamId; ctx: PromoContext }) {
  const titleId = `promo-shelf-title-${ctx.placement}`;
  const noticeId = `promo-shelf-notice-${ctx.placement}`;
  const hasCourse = groups.some((g) => g.key === "course");
  const hasGoods = groups.some((g) => g.key === "goods");
  const hasAmazon = groups.some((g) => g.items.some((p) => p.affiliate === "amazon"));
  return (
    <aside aria-labelledby={titleId} data-promo-layout="shelf">
      <h2 id={titleId} className="section-title">
        {hasCourse ? "対策の本と講座" : hasGoods ? "対策の本と勉強の道具" : "対策の本"}
      </h2>
      <p className="mt-1 text-sm text-sub">{shelfIntro(ctx)}</p>
      <ul className="mt-3 grid grid-cols-1 gap-4">
        {groups.map((g, gi) => {
          // single は棚の形には来ない（promoGroups が本・講座のときだけ種類のまとまりを作る）。念のため空にしておく
          const label = g.key === "single" ? "" : GROUP_LABEL[g.key];
          const hint = g.key === "single" ? "" : GROUP_HINT[g.key];
          return (
            <li key={g.key} data-promo-group={g.key}>
              {hint && <p className="mb-1.5 text-xs font-bold text-sub">{`${label}：${hint}`}</p>}
              <PromoRotator>
                {g.items.map((promo, i) => (
                  <div key={promo.id} data-testid="promo-slot-item" data-promo-id={promo.id}>
                    <CardLink
                      promo={promo}
                      exam={exam}
                      index={gi * 10 + i}
                      // 使い方（テキストなど）はカードの上の一行に出すので、札は種類（本・講座）にする（同じ言葉を2度出さない）
                      label={KIND_LABEL[promo.kind]}
                      withPr
                      describedBy={promo.affiliate === "amazon" ? noticeId : undefined}
                    />
                  </div>
                ))}
              </PromoRotator>
            </li>
          );
        })}
      </ul>
      {hasAmazon && <AmazonNotice id={noticeId} />}
    </aside>
  );
}

/**
 * 差し込む枠。候補がなければ何も出さない。
 * サーバーで候補のカードを全部作り（だれが見ても同じ HTML）、どれを見せるかは、ブラウザで PromoRotator が決めます。
 * 本・講座があれば棚の形（種類ごとに1件ずつ）、なければ1件だけの形で出します。
 *
 * @param props.placement 置いた場所（"article-end"＝記事の最後、"result-below"＝結果の画面のいちばん下）
 * @param props.exam このページの試験
 * @param props.tags このページの話題（記事のタグ）
 * @param props.passed 結果の画面で、このサイトの目安に届いたか（届いていなければテキストから出す）
 * @param props.promos 設定（省略すると promo/config.ts の PROMOS。テストで別の配列を渡すため）
 * @param props.className 外側に足すクラス（上の余白など）
 */
export function PromoSlot({
  placement,
  exam,
  tags,
  passed,
  promos = PROMOS,
  className = "",
}: PromoContext & { promos?: readonly Promo[]; className?: string }) {
  const ctx: PromoContext = { placement, exam, tags, passed };
  const groups = promoGroups(promos, ctx);
  if (groups.length === 0) return null;
  const single = groups.length === 1 && groups[0].key === "single" ? groups[0] : undefined;
  return (
    <div className={className} data-testid="promo-slot">
      {single ? (
        <PromoRotator>
          {single.items.map((promo, i) => (
            <SingleCard key={promo.id} promo={promo} exam={exam} index={i} />
          ))}
        </PromoRotator>
      ) : (
        <Shelf groups={groups} exam={exam} ctx={ctx} />
      )}
    </div>
  );
}
