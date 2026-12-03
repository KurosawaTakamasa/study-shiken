/*
  ================================================================
  BlockView：問題文・解説の「部品（ブロック）」1つを表示する部品
  ================================================================
  部品の種類（t）ごとに、段落・プログラム・表・図・解答群などの見た目にします。
  部品の種類と中身は shared/types/question.ts、見た目は question.module.css にあります。
  学校用アプリ（2026_ymg_fe/index.html の blockHtml 関数）と同じ表示になるように作っています。
*/

import { analyzeTable } from "@study-shiken/ui/table-layout";

import { CHOICES, type Block, type ExplBlock, type TableBlock } from "@/types/question";

import { InlineText } from "./InlineText";
import styles from "./question.module.css";

/**
 * 部品を1つ表示する。
 *
 * @param props.block 表示する部品（問題文の部品か、解説の部品）
 * @param props.questionNo 問題番号。lead（最初の指示文）の前に「問1」のように付ける。省略したら付けない
 * @param props.headingLevel 見出しの部品（t: "h"）を h3・h4・h5 のどれで出すか。省略したら h4（2026-11-29 SEO。ExplanationView の説明。
 *   h5 は 2026-12-01 から。「解説」の見出しの中に入るとき）
 */
export function BlockView({
  block,
  questionNo,
  headingLevel = 4,
}: {
  block: Block | ExplBlock;
  questionNo?: number;
  headingLevel?: 3 | 4 | 5;
}) {
  /*
    switch で block.t（部品の種類）を見分けます。
    各 case の中では、TypeScript が block の型を自動で絞り込むので、
    例えば case "table" の中では block.head や block.rows を安全に使えます。
  */
  switch (block.t) {
    case "lead":
      return (
        <p className={styles.lead}>
          {questionNo !== undefined && <span className={styles.qno}>問{questionNo}</span>}
          <InlineText text={block.text} />
        </p>
      );
    case "p":
      return (
        <p>
          <InlineText text={block.text} />
        </p>
      );
    case "label":
      return (
        <div className={styles.label}>
          <InlineText text={block.text} />
        </div>
      );
    case "code":
      return (
        /*
          スマホの幅では、長い行が入りきらず、この枠の中だけ横にスクロールします（question.module.css の .code）。
          tabIndex={0} ＝ キーボードでもこの枠を選べるようにする指定です。選んでから矢印キーで横にスクロールできます
          （マウスや指を使わない人が、行の右のほうを読めなくならないように）。
          role="group" と aria-label は、読み上げソフトに「ここはプログラムのまとまり」と伝えるためのものです。
        */
        <pre className={styles.code} tabIndex={0} role="group" aria-label="プログラム">
          <InlineText text={block.text} />
        </pre>
      );
    case "cap":
      return (
        <p className={styles.cap}>
          <InlineText text={block.text} />
        </p>
      );
    case "note":
      return (
        <p className={styles.note}>
          <InlineText text={block.text} />
        </p>
      );
    case "setsumon":
      return (
        <p className={styles.setsumon}>
          <span className={styles.setsumonLabel}>設問</span>
          <InlineText text={block.text} />
        </p>
      );
    case "h": {
      // Heading は "h3"・"h4"・"h5" のどれかの文字。JSX では、タグの名前を入れた変数を <Heading> のように書くと、そのタグになる
      const Heading = `h${headingLevel}` as const;
      return (
        <Heading>
          <InlineText text={block.text} />
        </Heading>
      );
    }
    case "table":
      return (
        <>
          {block.caption && (
            <p className={styles.cap}>
              <InlineText text={block.caption} />
            </p>
          )}
          <Table head={block.head} rows={block.rows} center={block.center} />
        </>
      );
    case "box":
      return (
        <>
          <div className={styles.figbox}>
            {block.lines.map((line, i) => (
              <div key={i} className={boxLineClass(line)}>
                <InlineText text={line} />
              </div>
            ))}
          </div>
          {block.caption && (
            <p className={styles.cap}>
              <InlineText text={block.caption} />
            </p>
          )}
        </>
      );
    case "svg":
      return (
        <>
          {/*
            図（SVG）は文字列で持っているので、HTML として流し込む必要があります。
            dangerouslySetInnerHTML は「中身を HTML として解釈して表示する」React の機能で、
            名前のとおり、中身に悪いコード（<script> など）があるとそれも実行されてしまいます。
            ここで流し込むのは、リポジトリで管理している問題データの SVG だけです（利用者の入力は絶対に使わない）。
            さらに、形式チェック（npm run content:check）で、SVG に <script> や onclick= のような
            実行される書き方が含まれていないことを確かめています。
          */}
          {/*
            role="img" と aria-label：読み上げソフトに「これは1枚の図で、内容はこうです」と伝えます（block.alt）。
            包む div に付けるのは、SVG の文字列の中に属性を書き足すより、React に値を入れてもらうほうが
            安全だからです（説明の文に " などが入っていても、React が正しく書き出してくれる）。
            そのため、SVG の文字列のほうには role="img" を書きません（形式チェックで確かめる）。
          */}
          <div
            className={styles.fig}
            role="img"
            aria-label={block.alt}
            dangerouslySetInnerHTML={{ __html: block.svg }}
          />
          {block.caption && (
            <p className={styles.cap}>
              <InlineText text={block.caption} />
            </p>
          )}
        </>
      );
    case "ul":
      return (
        <ul>
          {block.items.map((item, i) => (
            <li key={i}>
              <InlineText text={item} />
            </li>
          ))}
        </ul>
      );
    case "choices":
      // 表の形の解答群：左端に「ア」「イ」…の列を足し、中央揃えの列番号も1つずらす
      return (
        <>
          <div className={styles.label}>解答群</div>
          <Table
            head={["", ...block.head]}
            rows={block.rows.map((row, i) => [CHOICES[i], ...row])}
            center={[0, ...(block.center ?? []).map((c) => c + 1)]}
          />
        </>
      );
    case "grid":
      return (
        <>
          <div className={styles.label}>解答群</div>
          <GridChoices items={block.items} cols={block.cols ?? 4} />
        </>
      );
    case "list":
      return (
        <>
          <div className={styles.label}>解答群</div>
          {block.items.map((item, i) => (
            <p key={i} className={styles.listItem}>
              {CHOICES[i]}　<InlineText text={item} />
            </p>
          ))}
        </>
      );
  }
}

/** 枠で囲んだ図の1行に付けるクラス。「・」で始まる行はぶら下げる */
function boxLineClass(line: string): string | undefined {
  if (line.startsWith("　・")) return styles.item2; // 全角の空白＋「・」は、もう1段下げる
  if (line.startsWith("・")) return styles.item;
  return undefined;
}

/**
 * 表を表示する（問題文の表と、表の形の解答群で共通）。
 * 横に入りきらない表は、表だけを横にスクロールできるようにする（スマホ幅のため）。
 *
 * 列の並べ方（2026-12-03）：
 *   問題のデータで中央揃えと決めた列（center）に加えて、どのサイトの表とも同じ共通のルール
 *   （packages/ui/src/table-layout.ts）で「短い列」と分かった列（「ア」「〇」「12」など）も、中央揃え・折り返さない形にする。
 *   これがないと、短い列にも文章の列と同じ最低限の幅（8em）が付き、「ア」がマスの左にぽつんと寄ってしまうため。
 *   「名前の列」（12字以下の短い言葉だけの列）は、左寄せのまま折り返さない（言葉の途中で折れないように）。
 *
 * @param props.head 見出し
 * @param props.rows 行
 * @param props.center 中央揃えにする列の番号（問題のデータで決めたもの。省略できる）
 */
function Table({ head, rows, center = [] }: Pick<TableBlock, "head" | "rows" | "center">) {
  const layout = analyzeTable(head, rows);
  /** 列 c のマスに付ける CSS のクラス（中央揃え・折り返さない・なし のどれか） */
  const cellClass = (c: number) =>
    center.includes(c) || layout.kinds[c] === "short"
      ? styles.center
      : layout.kinds[c] === "label"
        ? styles.nowrap
        : undefined;
  return (
    // 表が入りきらないときに横にスクロールする枠。キーボードでも選べるようにする（理由は、上の code の説明と同じ）
    <div className={styles.scroll} tabIndex={0} role="group" aria-label="表">
      <table className={styles.table}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={i}>
                <InlineText text={h} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td key={c} className={cellClass(c)}>
                  <InlineText text={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** 横に cols 個ずつ並べる形の解答群。items を cols 個ずつの行に分けて表にする */
function GridChoices({ items, cols }: { items: string[]; cols: number }) {
  const rows: string[][] = [];
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
  return (
    // 横にスクロールする枠。キーボードでも選べるようにする（理由は、上の code の説明と同じ）
    <div className={styles.scroll} tabIndex={0} role="group" aria-label="解答群">
      <table className={styles.grid}>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r}>
              {row.map((item, c) => (
                <td key={c}>
                  {CHOICES[r * cols + c]}　<InlineText text={item} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
