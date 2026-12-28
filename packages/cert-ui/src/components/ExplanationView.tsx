/*
  ================================================================
  AWS 認定（CLF・SAA）の解説を、見出し・箇条書き・表・図・コードで表示する部品
  ================================================================
  AWS AI の部品（apps/aif/src/components/ExplanationView.tsx。2026-11-29）を、CLF・SAA で共有するために写したものです（AWS-8）。
  AWS AI との違いは、コードのかたまりの部品（t: "code"。SAA の JSON のポリシーなど）を出せることだけです（CodeBlockView で等幅に出す）。
  解説のデータは「部品（ブロック）の並び」です（packages/cert-core/src/explanation.ts）。
  この部品は、並びを先頭から1つずつ、種類に合った HTML にして並べます。
  結果の画面（ResultView）と、1問ずつのモード（SingleView）の両方で使います。
  2026-12-01 から、答えたあとの内容を「分類」「正解」「解説」の見出しで区切る部品（AnswerSections。いちばん下）もここに置きます。

  ■ 安全のために
    文字は、すべて React に書き出してもらいます（{text} のように書くと、< や > は自動で無害な文字になる）。
    HTML の文字列を流し込む dangerouslySetInnerHTML は使いません。太字（**…**）も、
    splitBold で「ふつう／太字」の部分に分けてから、<strong> で包んでいます。
    2026-12-15（Python 3 実践試験 PY-4）から、コード（`…`）も分ける splitInline を使い、コードは等幅の <code> で包みます。
    コードの中の ** は太字の印にしません（Python の `**kwargs` などをそのまま見せるため）。

  ■ 図の描き方
    流れの図（flow）と入れ子の図（nest）は、SVG ではなく、四角い枠（div）と矢印の文字（→・↓）で描きます。
    文字が長くても枠の中で折り返すので、スマホの幅でもはみ出しません。
    読み上げソフトでは、枠の中の文字がそのまま順に読まれます（矢印は aria-hidden で読ませない）。
    2026-12-21 から、画像の図（figure。public/figures/ の SVG・PNG）も <img> で出せます（FigureView の説明）。
    SVG を HTML として流し込まないので、SVG の中にプログラムがあっても動きません。

  ■ スマホでの表（2026-11-29）
    解説の表は、ほとんどが「選択肢｜判定｜理由」の3列です。375px の幅で3列に並べると、1列が狭くなり、
    「判／定」のように見出しが1文字ずつ折れ、理由の文も細長くなって読みにくくなります。
    横にスクロールさせる形も試せますが、理由の文を読むたびに横へ動かすのは手間です。
    そこで、640px 未満では表の代わりに「1行を1枚のカード」にして出します（TableCards）。
    カードの見出しが1列めの文字（例：「A（…）」）、その下に「判定 ◯」「理由 …」と、列の名前と中身を組で並べます。
    PC（640px 以上）では、今までどおりの表です。どちらか片方だけを CSS で出す（もう片方は display: none）ので、
    読み上げソフトにも、見えている方だけが読まれます。

  ■ 問題文の表・コード（2026-12-05。情報処理安全確保支援士 SC）
    SC の問題は、問題文と選択肢の間に表・コードを置くことがあります（packages/cert-core/src/types.ts の QuestionBlock）。
    部品の形が解説と同じなので、同じ描き方（Block）を使う QuestionBlocksView をここに置きました。
    表は解説と同じく、共通のルール（packages/ui/src/table-layout.ts）で列を並べ、スマホでは行ごとのカードにします。
    過去問の出典（PastSourceNote）も、問題の上に出す部品としてここに置きます（IPA の利用条件で、出典を必ず出すため）。

  ■ 表の列の並べ方（2026-12-03）
    PC の表で、「選択肢」「判定」の見出しが「選択／肢」「判／定」と1文字ずつ折れ、「A」「×」がマスの左に寄っていたため、
    共通のルール（packages/ui/src/table-layout.ts）で列ごとに並べ方を決めます。
    中身の短い列（選択肢・判定など）は折り返さず・中央にそろえ・幅は中身ぴったりに、長い文の列は左寄せ・上寄せのままです。

  ■ 用語集へのリンク（2026-12-06。情報処理安全確保支援士 SC）
    用語のリンクの設定（glossary。GlossaryLinks.tsx）を渡したときだけ、解説の中の用語集の語を、用語のページへのリンクにします。
    どこをリンクにするかは、先に planExplLinks（packages/cert-ui/src/lib/glossary-link.ts）で解説全体を読んで決めておき、
    ここではその結果（plan）を描くだけです。表はスマホのカードと PC の表の2回描くので、描きながら決めると
    「最初の1回」がずれるためです。設定を渡さないとき（AWS 認定のサイト・記事のページ）は、今までとまったく同じ表示です。
    リンクの文字も React に書き出してもらうので、HTML の文字列を流し込むことはありません。
*/

import {
  isFigureSrc,
  splitInline,
  type CertExplBlock,
  type FigureExplBlock,
  type SeqExplBlock,
  type TermsExplBlock,
} from "@study-shiken/cert-core/explanation";
import type { PastSource, QuestionBlock } from "@study-shiken/cert-core/types";
import { withBasePath } from "@study-shiken/ui/base-path";
import type { GradedItem } from "@study-shiken/cert-core/grading";
import { LessonMovie } from "@study-shiken/ui/LessonMovie";
import { analyzeTable, bodyCellClass, headCellClass } from "@study-shiken/ui/table-layout";

import { planExplLinks, type ExplLinkPlan, type LinkedPiece } from "../lib/glossary-link";
import { CodeBlockView } from "./CodeBlockView";
import type { GlossaryLinkConfig } from "./GlossaryLinks";

/** 用語のリンクを描くのに要るもの（設定と、解説全体で決めたリンクの場所）。渡さなければリンクにしない */
type Links = { config: GlossaryLinkConfig; plan: ExplLinkPlan };

/** 用語のリンクの見た目（下線を付けて、ほかの文字と見分けられるようにする。色だけに頼らない） */
const TERM_LINK_CLASS =
  "text-navy underline decoration-dotted underline-offset-4 hover:decoration-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * 用語のページへのリンク1つ。
 * Next.js の Link ではなく、ふつうの <a> にしています。新しいタブで開くときは、どちらでも同じ動きで、
 * この部品は Next.js のないところ（記事のページの写しなど）でも使えるようにしておきたいためです。
 * ふつうの <a> には、Next.js が住所の頭（例 "/sc"）を自動で付けないので、withBasePath で付けます。
 * 付け忘れると study-shiken.com/glossary/… になり、「ページが見つかりません」になります（2026-12-29 に直した）。
 *
 * @param props.piece リンクにする切れ（slug がある）
 * @param props.config 用語のリンクの設定
 */
function TermLink({ piece, config }: { piece: LinkedPiece; config: GlossaryLinkConfig }) {
  const text = piece.bold ? <strong className="font-bold">{piece.text}</strong> : piece.text;
  return (
    // （コードの切れは planExplLinks でリンクにしないので、ここに来るのはふつうの字か太字だけ）
    <a
      href={withBasePath(`${config.basePath}/${piece.slug}`)}
      className={TERM_LINK_CLASS}
      data-glossary-link={piece.slug}
      // 新しいタブで開くとき：rel="noopener" で、開いたページから元のページを操作できないようにする（安全のための決まり文句）
      {...(config.newTab ? { target: "_blank", rel: "noopener" } : {})}
    >
      {text}
      {/* 新しいタブで開くことを、読み上げソフトにも伝える（画面には出さない） */}
      {config.newTab && <span className="sr-only">（用語集を新しいタブで開く）</span>}
    </a>
  );
}

/**
 * 文の中のコード（`…`）の見た目。等幅の字にし、うすい地の色でほかの文字と見分けられるようにする。
 * 長いコードでも、スマホの幅をはみ出さないように、どこでも折り返せるようにしている（overflow-wrap: anywhere）。
 */
const INLINE_CODE_CLASS = "rounded bg-slate-100 px-1 font-mono text-[0.92em] text-ink [overflow-wrap:anywhere]";

/**
 * 文の一切れ（ふつう・太字・コード）を描く。太字の中のコード（例：「**`__cause__` 属性**」）は、太字の <code> になる。
 *
 * @param props.text 切れの文字
 * @param props.bold 太字か
 * @param props.code コードか
 */
function PieceText({ text, bold, code }: { text: string; bold: boolean; code?: boolean }) {
  const inner = code ? (
    <code className={INLINE_CODE_CLASS} data-inline-code="">
      {text}
    </code>
  ) : (
    text
  );
  return bold ? <strong className="font-bold text-navy">{inner}</strong> : <span>{inner}</span>;
}

/**
 * 文の中の **太字** を太字に、`コード` を等幅の <code> にして表示する（2026-12-15 から splitInline。PY-4）。
 * バッククォートのない文（Python 以外の試験の解説）は、今までの splitBold と同じ切れ方・同じ見た目になる。
 * 用語のリンクの場所（links と at）が渡され、その文の切れ方が決まっていれば、用語のところをリンクにする。
 *
 * @param props.text 文
 * @param props.links 用語のリンク（省略するとリンクにしない）
 * @param props.at この文の場所のキー（planExplLinks のキー。例："3.p"）
 */
function Inline({ text, links, at }: { text: string; links?: Links; at?: string }) {
  const pieces = links && at !== undefined ? links.plan.get(at) : undefined;
  if (links && pieces) {
    return (
      <>
        {pieces.map((p, i) =>
          p.slug ? <TermLink key={i} piece={p} config={links.config} /> : <PieceText key={i} text={p.text} bold={p.bold} code={p.code} />,
        )}
      </>
    );
  }
  return (
    <>
      {splitInline(text).map((part, i) => (
        <PieceText key={i} text={part.text} bold={part.bold} code={part.code} />
      ))}
    </>
  );
}

/** 図の下の説明（ある図だけ） */
function Caption({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <figcaption className="mt-1 text-center text-xs text-sub">
      <Inline text={text} />
    </figcaption>
  );
}

/**
 * 入れ子の図。items[0] をいちばん外側の枠にして、後ろの項目ほど内側に入れる。
 * 枠を「中に中に」入れるため、自分自身を呼び出す（再帰）。
 *
 * @param items まだ描いていない項目（先頭が今の枠）
 * @param depth 今の深さ（0 がいちばん外側。深いほど背景を濃くして、内側だと分かるようにする）
 */
function NestBox({ items, depth }: { items: string[]; depth: number }) {
  const [head, ...rest] = items;
  // 深さごとの背景の色（Tailwind のクラスは、文字をつなげて作ると読み込まれないので、そのまま並べる）
  const shades = ["bg-paper", "bg-bg", "bg-sel/10", "bg-sel/20", "bg-sel/30"];
  return (
    <div className={`rounded-md border-2 border-navy/40 p-2 ${shades[depth] ?? shades[shades.length - 1]}`}>
      <p className="mb-1 font-bold text-navy">
        <Inline text={head} />
      </p>
      {rest.length > 0 && <NestBox items={rest} depth={depth + 1} />}
    </div>
  );
}

/**
 * スマホ用：表の1行を1枚のカードにして並べる（640px 未満でだけ出す。sm:hidden）。
 * dl ＝ 「項目名（dt）と中身（dd）」の組の一覧。列の名前と中身が組であることが、読み上げソフトにも伝わる。
 *
 * @param head 表の見出し（列の名前）
 * @param rows 表の行（1行めのセルをカードの見出しにする）
 * @param links 用語のリンク（省略するとリンクにしない）
 * @param at この表の部品の番号（リンクの場所のキーの頭。PC の表と同じキーを使う）
 */
function TableCards({ head, rows, links, at }: { head: string[]; rows: string[][]; links?: Links; at?: string }) {
  return (
    <ul className="space-y-2 sm:hidden">
      {rows.map((row, i) => (
        // p-2.5：スマホだけで出すカードなので、内側の余白を少し詰めて、文の幅を広く取る（2026-12-12）
        <li key={i} className="rounded-md border border-line bg-paper p-2.5 text-sm">
          <p className="mb-1 font-bold">
            <Inline text={row[0]} links={links} at={at && `${at}.rows.${i}.0`} />
          </p>
          {/*
            2列の表（「用語｜説明」など）は、列の名前を出さずに中身だけ（毎回同じ列の名前が出ても、読む手間が増えるだけのため）。
            3列以上は、2列めから下を「列の名前（左）と中身（右）」の組にして、1行ずつ並べる
          */}
          {row.length === 2 ? (
            <p className="leading-relaxed">
              <Inline text={row[1]} links={links} at={at && `${at}.rows.${i}.1`} />
            </p>
          ) : (
            /*
              列の名前は、中身の文の頭に小さく添える（dt も dd もインライン＝文の中の一部として並べる）。
              2026-12-12 までは「列の名前（左の列）｜中身（右の列）」の2列の格子にしていたが、左の列の幅（約3文字）の分だけ
              中身の文がずっと細くなり、390px の画面で文の幅が 234px（1行に約16文字）しかなかった（開発者の指摘「折り返しが早い」）。
              今は、2行めからは列の名前の下にも文が回り込むので、カードの幅いっぱい（約 290px）に文が並ぶ。
              列の名前は小さい灰色の字のままなので、中身の文と見分けられる。
            */
            <dl className="space-y-1">
              {row.slice(1).map((cell, j) => (
                <div key={j} className="leading-relaxed">
                  <dt className="mr-1.5 inline text-xs text-sub">
                    <Inline text={head[j + 1] ?? ""} />
                  </dt>
                  <dd className="inline">
                    <Inline text={cell} links={links} at={at && `${at}.rows.${i}.${j + 1}`} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * 前提知識の箱（terms。2026-12-06）。解説の初めに、問題を解くのに要る言葉を、ひとことの説明つきで並べる。
 * 初めて学ぶ人が、知らない言葉のところで止まらないようにするため。
 * <dl>（言葉と説明の組の並び）にして、読み上げソフトにも組として伝える。
 *
 * @param props.block 前提知識の箱
 * @param props.links 用語のリンク（用語集にある言葉を、用語のページへのリンクにする。省略するとリンクにしない）
 * @param props.at この部品の番号（リンクの場所のキーの頭）
 */
function TermsBox({ block, links, at }: { block: TermsExplBlock; links?: Links; at?: string }) {
  return (
    <aside className="rounded-lg border border-sel/30 bg-sel/5 p-3 max-sm:p-2.5" aria-label={block.title ?? "前提知識"}>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-navy">
        <span aria-hidden="true">📘</span>
        {block.title ?? "前提知識"}
      </p>
      <dl className="space-y-2 text-sm">
        {block.items.map((it, i) => (
          <div key={i}>
            <dt className="font-bold text-navy">
              <Inline text={it.term} links={links} at={at && `${at}.terms.${i}`} />
            </dt>
            <dd className="mt-0.5 leading-relaxed">
              <Inline text={it.desc} />
            </dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}

/**
 * やりとりの図（シーケンス図。seq。2026-12-06）。
 * 上に登場する人（actors）を横に並べ、その下に、やりとりを時間の順に1行ずつ、矢印で描く。
 *
 * ■ 描き方
 *   SVG ではなく、列の数をそろえた格子（CSS grid）で描く。文字が長くても矢印の上で折り返すので、スマホでもはみ出さない。
 *   矢印は「送る人の列の真ん中」から「受け取る人の列の真ん中」まで。k 列にまたがるとき、両はしの列の真ん中は、
 *   またいだ幅の 1/(2k) の位置なので、線の左右を 50/k % だけ空ける。from と to が同じなら、その人の中の処理として枠で描く。
 *   人の列の真ん中には、上から下へ点線（ライフライン）を引く（シーケンス図のきまりの形）。
 * ■ 読み上げ
 *   線と矢印の形は aria-hidden で読ませず、代わりに「A から B へ：…」の文を読ませる（sr-only）。
 *
 * @param props.block やりとりの図
 */
function SeqDiagram({ block }: { block: SeqExplBlock }) {
  const n = block.actors.length;
  const cols = { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` };
  return (
    <figure>
      <div className="relative overflow-hidden rounded-lg border border-line bg-paper px-1 py-2">
        {/* ライフライン（人の列の真ん中の点線）。下の中身より後ろに置く */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-1 top-2 bottom-2 grid" style={cols}>
          {block.actors.map((_, i) => (
            <div key={i} className="mx-auto h-full w-0 border-l-2 border-dashed border-navy/25" />
          ))}
        </div>
        <div className="relative grid gap-1" style={cols}>
          {block.actors.map((a, i) => (
            <div key={i} className="z-10 mx-0.5 rounded-md border-2 border-navy/50 bg-paper px-0.5 py-1.5 text-center text-[11px] font-bold break-keep text-navy [overflow-wrap:anywhere] sm:text-sm">
              <Inline text={a} />
            </div>
          ))}
        </div>
        <ol className="relative mt-2 space-y-2">
          {block.steps.map((st, i) => {
            const lo = Math.min(st.from, st.to);
            const hi = Math.max(st.from, st.to);
            const span = hi - lo + 1;
            const self = st.from === st.to;
            const pad = `${50 / span}%`;
            return (
              <li key={i} className="grid" style={cols}>
                <span className="sr-only">
                  {self ? `${block.actors[st.from]} の中で：` : `${block.actors[st.from]} から ${block.actors[st.to]} へ：`}
                </span>
                <div style={{ gridColumn: `${lo + 1} / span ${span}` }} className="px-0.5">
                  {self ? (
                    <div className="mx-auto w-fit max-w-full rounded-md border border-navy/40 bg-bg px-2 py-1 text-center text-xs leading-snug sm:text-sm">
                      <span aria-hidden="true" className="mr-1 text-sub">{i + 1}.</span>
                      <Inline text={st.text} />
                    </div>
                  ) : (
                    <div style={{ paddingLeft: pad, paddingRight: pad }}>
                      <p className="px-1 text-center text-xs leading-snug sm:text-sm">
                        <span aria-hidden="true" className="mr-1 text-sub">{i + 1}.</span>
                        <Inline text={st.text} />
                      </p>
                      {/* 矢印：線と、向きに合わせた先の三角（CSS の枠線で作る） */}
                      <div aria-hidden="true" className="relative mt-0.5 h-0.5 bg-navy">
                        <span
                          className={`absolute top-1/2 h-0 w-0 -translate-y-1/2 border-y-[5px] border-y-transparent ${
                            st.to > st.from ? "-right-0.5 border-l-[8px] border-l-navy" : "-left-0.5 border-r-[8px] border-r-navy"
                          }`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      <Caption text={block.caption} />
    </figure>
  );
}

/**
 * 画像の図（figure。2026-12-21。docs/spec/24-duet-import.md 3）。public/figures/<試験ID>/ の SVG・PNG を <img> で出す。
 *
 * ■ なぜ <img> なのか
 *   SVG の文字を HTML として流し込む（dangerouslySetInnerHTML）と、SVG の中に <script> などがあったときに動いてしまう。
 *   <img> で読んだ SVG は、ブラウザが「ただの絵」として扱い、中のプログラムを動かさないので安全です。
 *   Next.js の next/image を使わないのは、この部品を Next.js のないところ（記事のページの写しなど）でも使えるようにしておくためと、
 *   SVG は縮めても荒れないので、next/image の画像の最適化が要らないためです。
 *
 * ■ 住所の頭（basePath）
 *   ふつうの <img> の src には、Next.js が住所の頭（例 "/gkentei"）を自動で付けない（next/image・next/link だけが付ける）。
 *   サイトは study-shiken.com/gkentei/ の下にあり、画像も /gkentei/figures/… に置かれるので、withBasePath で頭を付ける
 *   （packages/ui/src/base-path.ts。docs/spec/23-path-migration.md）。
 *
 * ■ 見た目
 *   max-w-full（max-width:100%）と h-auto で、スマホの幅でも、縦横の比を保ったまま縮めて、はみ出さないようにする。
 *   loading="lazy" … 画面に近づいてから読み込む（解説の下のほうの図のために、ページを開くのを遅くしない）。
 *
 * @param props.block 画像の図
 */
function FigureView({ block }: { block: FigureExplBlock }) {
  /*
    形式チェック（content:check）で src の形は確かめてあるが、念のため、決まりの形でない src は読み込まない。
    万一ほかのサイトの画像の URL などが入っていても、利用者のブラウザから外へ読みに行かせないためです。
    その場合は、代わりの文だけを出す（図の中身は伝わるように）。
  */
  if (!isFigureSrc(block.src)) {
    return (
      <p className="rounded-md border border-line bg-paper p-2 text-sm text-sub" data-expl-figure="">
        （図）{block.alt}
      </p>
    );
  }
  return (
    <figure data-expl-figure="">
      {/* eslint-disable-next-line @next/next/no-img-element -- 自分のサイトの SVG・PNG を1枚。上の説明のとおり next/image は使わない */}
      <img
        src={withBasePath(block.src)}
        alt={block.alt}
        loading="lazy"
        decoding="async"
        // 地はいつも白にする。<img> で出した SVG の文字色（currentColor）はページの色を受け継がず黒になるため、
        // 暗い表示（ダークモード）でも図の文字が読めるように、図の下に白を敷く
        className="mx-auto block h-auto max-w-full rounded-md border border-line bg-white p-1"
      />
      <Caption text={block.caption} />
    </figure>
  );
}

/**
 * 解説の部品1つを表示する。
 *
 * @param props.block 解説の部品
 * @param props.links 用語のリンク（省略するとリンクにしない。問題文の部品 QuestionBlocksView では渡さない）
 * @param props.at この部品の番号（リンクの場所のキーの頭。links を渡すときだけ）
 */
function Block({ block, links, at }: { block: CertExplBlock; links?: Links; at?: string }) {
  switch (block.t) {
    case "figure":
      return <FigureView block={block} />;
    case "terms":
      return <TermsBox block={block} links={links} at={at} />;
    case "seq":
      return <SeqDiagram block={block} />;
    case "code":
      // コードのかたまり（等幅・折り返さない・横にスクロール）。中身は文字として出すだけ（CodeBlockView の説明）
      return <CodeBlockView code={{ lang: block.lang, text: block.text, caption: block.caption }} />;
    case "h":
      return (
        <h4 className="border-l-4 border-navy pl-2 text-sm font-bold text-navy">
          <Inline text={block.text} />
        </h4>
      );
    case "p":
      return (
        <p className="leading-relaxed">
          <Inline text={block.text} links={links} at={at && `${at}.p`} />
        </p>
      );
    case "point":
      return (
        <p className="rounded-md border border-accent/60 bg-accent/10 p-3 leading-relaxed max-sm:p-2.5">
          <span className="mr-1 font-bold text-navy">ポイント</span>
          <Inline text={block.text} links={links} at={at && `${at}.p`} />
        </p>
      );
    case "ul":
      return (
        <ul className="list-disc space-y-1 pl-5 leading-relaxed max-sm:pl-4">
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} links={links} at={at && `${at}.items.${i}`} />
            </li>
          ))}
        </ul>
      );
    case "table": {
      // 列ごとに「短い列（選択肢・判定など。折り返さない・中央）」か「文の列（左寄せ）」かを決める（packages/ui/src/table-layout.ts）
      const layout = analyzeTable(block.head, block.rows);
      return (
        <figure>
          {/* スマホ（640px 未満）は、行ごとのカード */}
          <TableCards head={block.head} rows={block.rows} links={links} at={at} />
          {/*
            PC は表。表が画面の幅より広いときは、表の中だけ横に動かせるようにする（ページ全体ははみ出さない）。
            max-sm:hidden ＝ スマホでは隠す（上のカードを出すため）
          */}
          <div className="overflow-x-auto max-sm:hidden">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr>
                  {block.head.map((h, i) => (
                    <th key={i} scope="col" className={`border border-line bg-bg px-2 py-1 font-bold ${headCellClass(layout, i, h)}`}>
                      <Inline text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className={`border border-line px-2 py-1 ${bodyCellClass(layout, j, cell)}`}>
                        <Inline text={cell} links={links} at={at && `${at}.rows.${i}.${j}`} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Caption text={block.caption} />
        </figure>
      );
    }
    case "flow":
      return (
        <figure>
          {/* スマホの幅では縦に（↓）、640px 以上では横に（→）並べる */}
          <ol className="flex flex-col items-stretch gap-1 sm:flex-row sm:items-center">
            {block.steps.map((step, i) => (
              <li key={i} className="flex flex-col items-center gap-1 sm:flex-1 sm:flex-row">
                <span className="w-full rounded-md border-2 border-navy/40 bg-paper px-2 py-2 text-center text-sm">
                  <Inline text={step} />
                </span>
                {i < block.steps.length - 1 && (
                  <span aria-hidden="true" className="font-bold text-navy">
                    <span className="sm:hidden">↓</span>
                    <span className="hidden sm:inline">→</span>
                  </span>
                )}
              </li>
            ))}
          </ol>
          <Caption text={block.caption} />
        </figure>
      );
    case "nest":
      return (
        <figure>
          <NestBox items={block.items} depth={0} />
          <Caption text={block.caption} />
        </figure>
      );
  }
}

/**
 * 解説の部品の並びを表示する。
 *
 * @param props.expl 解説の部品の並び（採点の結果の expl。gradeSet が、ない問題も段落1つにしてくれる）
 * @param props.glossary 用語のリンクの設定（GlossaryLinks.tsx。渡したときだけ、用語集の語をリンクにする。省略すると今までどおり）
 */
export function ExplanationView({ expl, glossary }: { expl: CertExplBlock[]; glossary?: GlossaryLinkConfig | null }) {
  /*
    リンクの場所を、描く前に解説全体で決める（設定がないときは決めない＝今までどおりの表示）。
    フック（useMemo など）は使わない。この部品は記事のページ（サーバーの部品）からも使われ、
    サーバーの部品ではフックを使えないことがあるためです。決める処理は、1つの解説の文を1回読むだけなので軽い。
  */
  const links: Links | undefined = glossary ? { config: glossary, plan: planExplLinks(expl, glossary.matcher) } : undefined;
  return (
    <div className="space-y-3" data-testid="explanation">
      {expl.map((block, i) => (
        <Block key={i} block={block} links={links} at={links ? String(i) : undefined} />
      ))}
    </div>
  );
}

/**
 * 問題文と選択肢の間の部品（SC の表・コード・段落）を表示する。問題文の一部なので、提出の前から出してよい。
 *
 * @param props.blocks 問題文の部品の並び（ない問題では、この部品を使わない）
 * @param props.className 外側に足す class（余白など）
 */
export function QuestionBlocksView({ blocks, className = "" }: { blocks: readonly QuestionBlock[]; className?: string }) {
  return (
    <div className={`space-y-3 ${className}`} data-testid="question-blocks">
      {blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}

/**
 * 過去問の出典を、問題の上に出す（IPA の過去問を使うときの条件。docs/spec/15-sc.md 5-4）。
 * 2026-12-05 の時点では過去問はまだ入れていないので、出典のある問題はありません（入れたときに、そのまま出るようにしておく）。
 *
 * @param props.source 出典（文と、改変したときの説明）
 */
export function PastSourceNote({ source }: { source: PastSource }) {
  return (
    <p className="mb-2 text-xs text-sub" data-testid="question-source">
      出典：{source.label}
      {source.modified && `（${source.modified}）`}
    </p>
  );
}

/**
 * 答えたあとの内容を、「分類」「正解」「解説」の3つの見出しで区切って出す（2026-12-01 UI の見直し。
 * 参考：過去問道場の、答えたあとの見出し）。1問ずつのモード（SingleView）と、結果の画面（ResultView）で使います。
 *
 *   分類 … 分野の番号と名前、テーマ（topic）。難易度は出さない（AWS AI と同じ）
 *   正解 … 正解の記号と、あなたの答えの ◯×（色だけでなく、記号と文字でも示す）
 *   解説 … 解説の部品（ExplanationView）と、選択肢ごとの説明。薄い色の付いた枠（背景 #f6f8fb と左の線）に入れて、
 *          問題文（白い地）と区別し、長い文章でも読みやすくする
 *
 * 正解・解説は、サーバーが採点したあとにだけ届くものです（CLAUDE.md のルール1）。この部品は、届いたものを並べるだけです。
 *
 * @param props.domainLabel 分野の表示（例：「分野2：セキュリティとコンプライアンス」）
 * @param props.topic 問題のテーマ（例：「責任共有モデル」）
 * @param props.answer 正解の記号
 * @param props.selected あなたの答え（空なら「未解答」）
 * @param props.correct 正解だったか
 * @param props.expl 解説の部品の並び
 * @param props.choiceNotes 選択肢ごとの説明（ない問題は空）
 * @param props.movie 動画解説（採点の応答に入っている問題だけ。なければ何も出さない）
 * @param props.glossary 用語のリンクの設定（SC のページだけが渡す。GlossaryLinks.tsx。省略すると、リンクにしない）
 */
export function AnswerSections({
  domainLabel,
  topic,
  answer,
  selected,
  correct,
  expl,
  choiceNotes,
  movie,
  glossary,
}: {
  domainLabel: string;
  topic: string;
  answer: readonly string[];
  selected: readonly string[];
  correct: boolean;
  expl: CertExplBlock[];
  choiceNotes: readonly (readonly [string, string])[];
  movie?: GradedItem["movie"];
  glossary?: GlossaryLinkConfig | null;
}) {
  // 3つの見出しの見た目（下に線を引いて区切る。中の見出し h4 より一段大きな区切り）
  const sectionHead = "mb-2 border-b border-line pb-1 font-bold text-navy";
  return (
    <div className="space-y-5 text-sm" data-testid="answer-sections">
      <section data-expl-section="classification">
        <h3 className={sectionHead}>分類</h3>
        <p className="break-words">
          {domainLabel}
          <span className="text-sub">　／　</span>
          {topic}
        </p>
      </section>

      <section data-expl-section="answer">
        <h3 className={sectionHead}>正解</h3>
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span>
            正解：<span className="font-bold">{answer.join("・")}</span>
          </span>
          {/*
            正誤は、上の正誤の帯（「◯ 正解」「× 不正解」）と同じ言い方にすると、同じ文字が2回並んでしまうので、
            ここでは「B（不正解）」のように、答えに添える形にする。色だけでなく文字でも示す
          */}
          <span>
            あなたの答え：<span className="font-bold">{selected.length ? selected.join("・") : "未解答"}</span>
            <span className={`font-bold ${correct ? "text-ok" : "text-ng"}`}>{correct ? "（正解）" : "（不正解）"}</span>
          </span>
        </p>
      </section>

      <section data-expl-section="explanation">
        <h3 className={sectionHead}>解説</h3>
        {/*
          薄い色の付いた枠（背景と左の線）。rounded-r ＝ 右側の角だけ丸める（左は線なので角を立てる）。
          スマホ（640px 未満）では左右の余白を 8px に詰める（max-sm:px-2）。この枠はカードの中にあり、
          画面の端・カード・この枠の余白が重なって、390px の画面で文の幅が 296px まで細くなっていたため（2026-12-12）
        */}
        <div className="space-y-3 rounded-r-md border-l-4 border-navy/45 bg-[#f6f8fb] px-3 py-3 max-sm:px-2 sm:px-4">
          <LessonMovie movie={movie} />
          <ExplanationView expl={expl} glossary={glossary} />
          {choiceNotes.length > 0 && (
            <>
              <h4 className="border-l-4 border-navy pl-2 text-sm font-bold text-navy">選択肢ごとの説明</h4>
              <ul className="list-disc space-y-1 pl-5 leading-relaxed max-sm:pl-4">
                {choiceNotes.map(([label, note]) => (
                  <li key={label}>
                    {label}：
                    {/*
                      コード（`…`）を含む説明（Python 3 実践試験）だけ、コードを等幅にして出す（2026-12-15。PY-4）。
                      ほかの試験の説明は、今までどおり文字のまま出す（SC の説明には ** の入った文があり、見た目を変えないため）
                    */}
                    {note.includes("`") ? <Inline text={note} /> : note}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
