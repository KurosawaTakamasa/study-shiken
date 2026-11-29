/*
  ================================================================
  AWS AI の解説を、見出し・箇条書き・表・図で表示する部品（2026-11-29）
  ================================================================
  解説のデータは「部品（ブロック）の並び」です（packages/aif-core/src/explanation.ts）。
  この部品は、並びを先頭から1つずつ、種類に合った HTML にして並べます。
  結果の画面（ResultView）と、1問ずつのモード（SingleView）の両方で使います。

  ■ 安全のために
    文字は、すべて React に書き出してもらいます（{text} のように書くと、< や > は自動で無害な文字になる）。
    HTML の文字列を流し込む dangerouslySetInnerHTML は使いません。太字（**…**）も、
    splitBold で「ふつう／太字」の部分に分けてから、<strong> で包んでいます。

  ■ 図の描き方
    流れの図（flow）と入れ子の図（nest）は、SVG ではなく、四角い枠（div）と矢印の文字（→・↓）で描きます。
    文字が長くても枠の中で折り返すので、スマホの幅でもはみ出しません。
    読み上げソフトでは、枠の中の文字がそのまま順に読まれます（矢印は aria-hidden で読ませない）。
*/

import { splitBold, type ExplBlock } from "@study-shiken/aif-core/explanation";

/**
 * 文の中の **太字** を太字にして表示する。
 *
 * @param text 文
 */
function Inline({ text }: { text: string }) {
  return (
    <>
      {splitBold(text).map((part, i) =>
        part.bold ? (
          <strong key={i} className="font-bold text-navy">
            {part.text}
          </strong>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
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
 * 解説の部品1つを表示する。
 *
 * @param block 解説の部品
 */
function Block({ block }: { block: ExplBlock }) {
  switch (block.t) {
    case "h":
      return (
        <h4 className="border-l-4 border-navy pl-2 text-sm font-bold text-navy">
          <Inline text={block.text} />
        </h4>
      );
    case "p":
      return (
        <p className="leading-relaxed">
          <Inline text={block.text} />
        </p>
      );
    case "point":
      return (
        <p className="rounded-md border border-accent/60 bg-accent/10 p-3 leading-relaxed">
          <span className="mr-1 font-bold text-navy">ポイント</span>
          <Inline text={block.text} />
        </p>
      );
    case "ul":
      return (
        <ul className="list-disc space-y-1 pl-5 leading-relaxed">
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <figure>
          {/* 表が画面の幅より広いときは、表の中だけ横に動かせるようにする（ページ全体ははみ出さない） */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr>
                  {block.head.map((h, i) => (
                    <th key={i} scope="col" className="border border-line bg-bg px-2 py-1 font-bold">
                      <Inline text={h} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j} className="border border-line px-2 py-1 align-top">
                        <Inline text={cell} />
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
 * @param expl 解説の部品の並び（採点の結果の expl。gradeSet が、ない問題も段落1つにしてくれる）
 */
export function ExplanationView({ expl }: { expl: ExplBlock[] }) {
  return (
    <div className="space-y-3" data-testid="explanation">
      {expl.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </div>
  );
}
