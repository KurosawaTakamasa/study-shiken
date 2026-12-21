/*
  ================================================================
  BlockView：問題文・解説の部品（ブロック）を表示する
  ================================================================
  問題文（リード文・小問の文）と解説は、どちらも「部品の並び」です（packages/bio-core/src/blocks.ts）。
  この部品は、並びを先頭から1つずつ、種類に合った HTML・SVG にして並べます。
  解答画面（ExamRunner）と結果画面（ResultView）の両方で使います。
  apps/aif の ExplanationView（p・h・ul・table・point・flow・nest）と同じ見た目にし、生物で使う figure・graph・talk を足しました。

  ■ 安全のために
    文字は、すべて React に書き出してもらいます（{text} のように書くと、< や > は自動で無害な文字になる）。
    HTML・SVG の文字列を流し込む dangerouslySetInnerHTML は使いません。太字（**…**）も、
    splitBold で「ふつう／太字」の部分に分けてから、<strong> で包んでいます。
    グラフも、数値から React が <line>・<polyline> などの SVG の部品を1つずつ作ります（文字列の SVG は使わない）。

  ■ 見やすさ（アクセシビリティ）
    - グラフの系列は、色だけでなく、線の形（実線・破線…）と点の形（●■▲◆）でも見分けられるようにします
      （色の見分けにくい人がいるため）。凡例にも同じ線と点を描きます。
    - グラフと図には、代わりの文（alt）を読み上げソフト向けに付けます。
    - 図の上の記号（a・b…）は画像に描き込まず、文字で重ねます（読み上げソフトでも読めるように）。

  ■ 表の列の並べ方（2026-12-03）
    中身の短い列（「+」「−」「〇」や短い言葉）は折り返さず・中央に、長い文の列は左寄せ・上寄せにします。
    どのサイトの表とも同じ共通のルール（packages/ui/src/table-layout.ts）で決めます。

  ■ スマホでの解説の表（2026-12-12）
    解説の表（「読むところ｜実験1と比べた実験2｜何で決まるか」のような、文の入った表）は、390px の画面に3列を並べると、
    1列めが折り返さない分だけ、ほかの列が細くなり、「ほぼ同／じ（最／初の1」のように1行に3文字ほどしか入りませんでした。
    そこで、解説（tableCards を渡したとき）だけ、640px 未満では表の代わりに「1行を1枚のカード」にします（AWS の解説と同じ形）。
    カードの見出しが1列めの文字、その下に、列の名前を小さく添えた中身を並べます。
    問題文の表（実験の結果の数字など）は、行と列を見比べて読むものなので、スマホでも表のままにします。
*/

import Image from "next/image";

import { splitBold, type Block, type FigureBlock, type GraphBlock } from "@study-shiken/bio-core/blocks";
import { analyzeTable, bodyCellClass, headCellClass } from "@study-shiken/ui/table-layout";
// withBasePath ＝ 住所の頭（/bio）を付ける関数（2026-12-21。docs/spec/23-path-migration.md）
import { withBasePath } from "@study-shiken/ui/base-path";

/**
 * 文の中の **太字** を太字にして表示する。
 *
 * @param text 文
 */
export function Inline({ text }: { text: string }) {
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

/** 図・表の下の説明（ある図だけ） */
function Caption({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <figcaption className="mt-1 text-center text-xs text-sub">
      <Inline text={text} />
    </figcaption>
  );
}

/**
 * 入れ子の図。items[0] をいちばん外側の枠にして、後ろの項目ほど内側に入れる（自分自身を呼び出す〈再帰〉）。
 *
 * @param items まだ描いていない項目（先頭が今の枠）
 * @param depth 今の深さ（0 がいちばん外側。深いほど背景を濃くする）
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

/** グラフの系列ごとの見た目（色・線の形・点の形）。色だけに頼らないよう、3つを組にする */
const SERIES_STYLE = [
  { color: "#1f3a68", dash: undefined, marker: "circle" },
  { color: "#c25a12", dash: "7 4", marker: "square" },
  { color: "#177a42", dash: "2 3", marker: "triangle" },
  { color: "#2c6bd6", dash: "10 4 2 4", marker: "diamond" },
] as const;

/**
 * グラフの点の形（●■▲◆）を描く。
 *
 * @param props.kind 点の形
 * @param props.x 点の場所（SVG の座標）
 * @param props.y 点の場所（SVG の座標）
 * @param props.color 色
 */
function Marker({ kind, x, y, color }: { kind: (typeof SERIES_STYLE)[number]["marker"]; x: number; y: number; color: string }) {
  const r = 4;
  switch (kind) {
    case "circle":
      return <circle cx={x} cy={y} r={r} fill={color} />;
    case "square":
      return <rect x={x - r} y={y - r} width={r * 2} height={r * 2} fill={color} />;
    case "triangle":
      return <polygon points={`${x},${y - r - 1} ${x - r - 1},${y + r} ${x + r + 1},${y + r}`} fill={color} />;
    case "diamond":
      return <polygon points={`${x},${y - r - 1} ${x + r + 1},${y} ${x},${y + r + 1} ${x - r - 1},${y}`} fill={color} />;
  }
}

/**
 * 目盛りの値の並び（min から max まで step ごと）。小数の誤差（0.1 + 0.2 など）を丸める。
 *
 * @param axis 軸
 */
function ticks(axis: GraphBlock["x"]): number[] {
  const out: number[] = [];
  for (let i = 0; axis.min + i * axis.step <= axis.max + 1e-9; i++) out.push(Math.round((axis.min + i * axis.step) * 1e6) / 1e6);
  return out;
}

/** 軸の名前に単位を付ける（例：「時間（分）」） */
const axisTitle = (a: GraphBlock["x"]) => (a.unit ? `${a.label}（${a.unit}）` : a.label);

/**
 * グラフ（折れ線）。数値から SVG の部品を作って描く。
 * viewBox ＝ SVG の中の座標の範囲。画面の幅に合わせて全体が縮むので、スマホでもはみ出さない。
 *
 * @param props.block グラフの部品
 */
function GraphView({ block }: { block: GraphBlock }) {
  // 横幅を小さめの座標（440）にして、スマホで縮めたときも文字が小さくなりすぎないようにする
  // 縦軸の名前は、横に寝かせると長くて入りきらないので、グラフの左上に横書きで置く（教科書のグラフと同じ置き方）
  const W = 440;
  const H = 320;
  const pad = { left: 46, right: 14, top: 40, bottom: 56 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  // 値 → SVG の座標（y は上が小さいので、上下を逆にする）
  const sx = (v: number) => pad.left + ((v - block.x.min) / (block.x.max - block.x.min)) * plotW;
  const sy = (v: number) => pad.top + plotH - ((v - block.y.min) / (block.y.max - block.y.min)) * plotH;

  return (
    <figure data-testid="graph">
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-xl" role="img" aria-label={block.alt}>
        {/* 目盛りの線（横の補助線）と数値 */}
        {ticks(block.y).map((v) => (
          <g key={`y${v}`}>
            <line x1={pad.left} x2={W - pad.right} y1={sy(v)} y2={sy(v)} stroke="#c9d1dc" strokeWidth={1} />
            <text x={pad.left - 8} y={sy(v)} textAnchor="end" dominantBaseline="middle" fontSize={17} fill="#1a1a1a">
              {v}
            </text>
          </g>
        ))}
        {ticks(block.x).map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} x2={sx(v)} y1={pad.top + plotH} y2={pad.top + plotH + 5} stroke="#1a1a1a" />
            <text x={sx(v)} y={pad.top + plotH + 22} textAnchor="middle" fontSize={17} fill="#1a1a1a">
              {v}
            </text>
          </g>
        ))}
        {/* 軸 */}
        <line x1={pad.left} x2={pad.left} y1={pad.top} y2={pad.top + plotH} stroke="#1a1a1a" strokeWidth={1.5} />
        <line x1={pad.left} x2={W - pad.right} y1={pad.top + plotH} y2={pad.top + plotH} stroke="#1a1a1a" strokeWidth={1.5} />
        <text x={pad.left + plotW / 2} y={H - 8} textAnchor="middle" fontSize={17} fill="#1a1a1a">
          {axisTitle(block.x)}
        </text>
        <text x={4} y={18} textAnchor="start" fontSize={17} fill="#1a1a1a">
          {axisTitle(block.y)}
        </text>
        {/* 系列（折れ線と点） */}
        {block.series.map((s, i) => {
          const st = SERIES_STYLE[i % SERIES_STYLE.length];
          return (
            <g key={s.name}>
              <polyline
                points={s.points.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ")}
                fill="none"
                stroke={st.color}
                strokeWidth={2.5}
                strokeDasharray={st.dash}
              />
              {s.points.map(([x, y]) => (
                <Marker key={`${x}-${y}`} kind={st.marker} x={sx(x)} y={sy(y)} color={st.color} />
              ))}
            </g>
          );
        })}
      </svg>
      {/* 凡例（系列の名前と、線・点の見本）。読み上げは名前だけで足りるので、見本の SVG は aria-hidden */}
      <ul className="mt-1 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
        {block.series.map((s, i) => {
          const st = SERIES_STYLE[i % SERIES_STYLE.length];
          return (
            <li key={s.name} className="flex items-center gap-2">
              <svg width="36" height="12" viewBox="0 0 36 12" aria-hidden="true">
                <line x1={0} x2={36} y1={6} y2={6} stroke={st.color} strokeWidth={2.5} strokeDasharray={st.dash} />
                <Marker kind={st.marker} x={18} y={6} color={st.color} />
              </svg>
              {s.name}
            </li>
          );
        })}
      </ul>
      <Caption text={block.caption} />
      {block.fictional && <p className="mt-1 text-center text-xs text-sub">※ グラフの数値は，問題のために作った架空のものです。</p>}
    </figure>
  );
}

/**
 * 画像の図（授業資料の自作の PNG）。記号（a・b…）は画像の上に文字で重ねる。
 * next/image ＝ Next.js の画像の部品。画面の幅に合った大きさの画像を作って配るので、スマホで重くなりにくい。
 *
 * @param props.block 図の部品
 */
function FigureView({ block }: { block: FigureBlock }) {
  return (
    <figure data-testid="figure">
      <div className="relative mx-auto w-full max-w-xl">
        {/*
          src には住所の頭（/bio）を付ける。next/image は、リンクと違って src に頭を自動では付けないため
          （Next.js の basePath の決まり。図のファイルは /bio/figures/… に置かれる。2026-12-21）
        */}
        <Image
          src={withBasePath(block.src)}
          alt={block.alt}
          width={block.width}
          height={block.height}
          sizes="(max-width: 640px) 100vw, 576px"
          className="h-auto w-full rounded-md border border-line"
        />
        {block.labels?.map((l) => (
          <span
            key={l.text}
            // 位置は画像の幅・高さに対する %。記号の中心がその場所に来るように、半分ずらす
            style={{ left: `${l.x}%`, top: `${l.y}%` }}
            className="absolute flex h-7 min-w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-white px-1 text-sm font-bold text-ink shadow"
          >
            {l.text}
          </span>
        ))}
      </div>
      <Caption text={block.caption} />
    </figure>
  );
}

/**
 * スマホ用：表の1行を1枚のカードにして並べる（640px 未満でだけ出す。sm:hidden）。解説の表だけで使う（ファイル先頭の説明）。
 * dl ＝ 「項目名（dt）と中身（dd）」の組の一覧。列の名前と中身が組であることが、読み上げソフトにも伝わる。
 * 列の名前は、中身の文の頭に小さく添える（dt も dd もインライン）。2行めからは列の名前の下にも文が回り込むので、
 * カードの幅いっぱいに文が並ぶ。
 *
 * @param props.head 表の見出し（列の名前）
 * @param props.rows 表の行（1行めのセルをカードの見出しにする）
 */
function TableCards({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }) {
  return (
    <ul className="space-y-2 sm:hidden">
      {rows.map((row, i) => (
        <li key={i} className="rounded-md border border-line bg-paper p-2.5 text-sm">
          <p className="mb-1 font-bold">
            <Inline text={row[0]} />
          </p>
          {/* 2列の表は、列の名前を出さずに中身だけ（毎回同じ列の名前が出ても、読む手間が増えるだけのため） */}
          {row.length === 2 ? (
            <p className="leading-relaxed">
              <Inline text={row[1]} />
            </p>
          ) : (
            <dl className="space-y-1">
              {row.slice(1).map((cell, j) => (
                <div key={j} className="leading-relaxed">
                  <dt className="mr-1.5 inline text-xs text-sub">
                    <Inline text={head[j + 1] ?? ""} />
                  </dt>
                  <dd className="inline">
                    <Inline text={cell} />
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
 * 部品1つを表示する。
 *
 * @param block 部品
 * @param tableCards 表を、スマホでは行ごとのカードにするか（解説だけ true。ファイル先頭の説明）
 */
function BlockItem({ block, tableCards }: { block: Block; tableCards: boolean }) {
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
        <p className="rounded-md border border-accent/60 bg-accent/10 p-3 leading-relaxed max-sm:p-2.5">
          <span className="mr-1 font-bold text-navy">ポイント</span>
          <Inline text={block.text} />
        </p>
      );
    case "ul":
      return (
        <ul className="list-disc space-y-1 pl-5 leading-relaxed max-sm:pl-4">
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case "table": {
      // 列ごとの並べ方（短い列は折り返さず・中央、文の列は左寄せ。packages/ui/src/table-layout.ts）
      const layout = analyzeTable(block.head, block.rows);
      return (
        <figure>
          {/* 解説の表は、スマホ（640px 未満）では行ごとのカード */}
          {tableCards && <TableCards head={block.head} rows={block.rows} />}
          {/*
            表が画面の幅より広いときは、表の中だけ横に動かせるようにする（ページ全体ははみ出さない）。
            カードを出すときは、スマホでは表を隠す（max-sm:hidden。どちらか片方だけを出すので、読み上げソフトにも片方だけが読まれる）
          */}
          <div className={`overflow-x-auto ${tableCards ? "max-sm:hidden" : ""}`}>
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
                      <td key={j} className={`border border-line bg-paper px-2 py-1 ${bodyCellClass(layout, j, cell)}`}>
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
    case "figure":
      return <FigureView block={block} />;
    case "graph":
      return <GraphView block={block} />;
    case "talk":
      return (
        // 会話文：話す人の名前と文を並べる。dl ＝ 「名前と説明」の組の並びを表す HTML の部品
        <dl className="space-y-2 rounded-md border border-line bg-bg p-3" data-testid="talk">
          {block.lines.map((l, i) => (
            <div key={i} className="flex gap-2">
              <dt className="shrink-0 font-bold text-navy">{l.who}：</dt>
              <dd className="min-w-0 leading-relaxed">
                <Inline text={l.text} />
              </dd>
            </div>
          ))}
        </dl>
      );
  }
}

/**
 * 部品の並びを表示する。
 *
 * @param props.blocks 部品の並び
 * @param props.testId テストで見つけるための印（解説なら "explanation"）
 * @param props.tableCards 表を、スマホでは行ごとのカードにするか（解説だけ true。問題文の表は表のまま。ファイル先頭の説明）
 */
export function BlockView({ blocks, testId, tableCards = false }: { blocks: readonly Block[]; testId?: string; tableCards?: boolean }) {
  return (
    <div className="space-y-3" data-testid={testId}>
      {blocks.map((block, i) => (
        <BlockItem key={i} block={block} tableCards={tableCards} />
      ))}
    </div>
  );
}
