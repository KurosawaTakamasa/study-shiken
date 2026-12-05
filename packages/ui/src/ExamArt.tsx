/*
  ================================================================
  試験ごとの絵柄（モチーフ）と模様（2026-12-06 開発者の依頼「カードが単色で単調なので、イラストや模様を入れて」）
  ================================================================
  カードのサムネイル（MobileParts.tsx の Thumb）と、トップのいちばん上の枠（Card.tsx の PageHeader の hero）に重ねる、
  小さな SVG の絵です。docs/design/brand.md の 11章に決まりをまとめています。

  ■ 決まり
    - 外部の画像・素材は使わず、ここで線と丸だけで描く（ページが重くならないよう、1枚は数十の図形まで）。
    - 試験ごとにモチーフを1つ決める（下の MOTIFS）。公式のロゴ・アイコン（AWS のサービスアイコンなど）には似せない。
      どれも「流れ図」「盾と鍵」「雲」「箱と線」のような、だれでも描く一般的な形だけで組む。
    - 色は currentColor（まわりの文字の色）だけを使う。サムネイルでは白、ヒーローでは試験のアクセントの色になるので、
      暗い表示でも、色のトークンが入れかわるだけで、そのまま見える。
    - 模様（点・斜めの線・波・輪）で、カードの種類（模擬試験・練習・記事・試験）を見分けられるようにする（PATTERN_OF_KIND）。
      番号（seed）で、模様の位置とモチーフの傾きを少しずつずらし、同じ並びのカードが同じ絵に見えないようにする。
    - どれも飾りなので、aria-hidden で読み上げない（同じ内容は、となりの文字に書いてある）。

  ■ 図形を、プログラムで並べる理由
    点や線の模様を <pattern>（SVG の繰り返しの決まり）で書くと、ページの中で重ならない id が要る。
    数十個なら、map で並べて書き出しても軽く、id も要らない（サーバーで HTML を作るときも、ブラウザでも同じ結果になる）。
*/

import type { ReactNode } from "react";

/** モチーフの名前（試験の ID と同じ。portal は入口のサイト） */
export type ArtMotif = "fe" | "sc" | "clf" | "saa" | "aif" | "aib" | "joho1" | "bio" | "portal";

/** 模様の名前 */
export type ArtPattern = "dots" | "stripes" | "waves" | "rings";

/** カードの種類（模様を決める） */
export type ArtKind = "mock" | "practice" | "article" | "exam" | "next" | "record";

/** カードの種類ごとの模様：模擬試験は点、練習は斜めの線、記事は波、試験・おすすめ・記録は輪 */
export const PATTERN_OF_KIND: Record<ArtKind, ArtPattern> = {
  mock: "dots",
  practice: "stripes",
  article: "waves",
  exam: "rings",
  next: "rings",
  record: "rings",
};

/** 線の共通の設定（太さ・端の丸み）。currentColor ＝ まわりの文字の色 */
const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/**
 * 数を、決まった範囲の並びにする（[0, 1, …, n-1]）。
 *
 * @param n 個数
 * @returns 0 から n-1 までの配列
 */
function range(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}

/** 生物：DNA のらせん（2本の波と、その間の横木）。点は計算で出す（sin ＝ 波の形） */
function Helix(): ReactNode {
  const pts = range(25).map((i) => {
    const t = i / 24;
    const y = 4 + 72 * t;
    const s = Math.sin(Math.PI * 3 * t) * 13;
    return { y, a: 96 + s, b: 96 - s };
  });
  const line = (k: "a" | "b") => pts.map((p) => `${p[k].toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return (
    <g>
      <polyline points={line("a")} {...STROKE} />
      <polyline points={line("b")} {...STROKE} opacity={0.6} />
      {pts
        .filter((_, i) => i % 3 === 1)
        .map((p) => (
          <line key={p.y} x1={p.a} y1={p.y} x2={p.b} y2={p.y} {...STROKE} strokeWidth={1.8} opacity={0.7} />
        ))}
    </g>
  );
}

/** 情報Ⅰ：2進数の「1」（縦の線）と「0」（だ円）を、文字（フォント）を使わずに描く */
function Bits({ bits, y, opacity }: { bits: string; y: number; opacity?: number }): ReactNode {
  return (
    <g opacity={opacity}>
      {[...bits].map((b, i) => {
        const x = 10 + i * 13;
        return b === "1" ? (
          <path key={i} d={`M${x - 2} ${y + 3} L${x + 1} ${y} V${y + 16}`} {...STROKE} />
        ) : (
          <ellipse key={i} cx={x} cy={y + 8} rx={4} ry={8} {...STROKE} />
        );
      })}
    </g>
  );
}

/** 人工知能（AIF）：3段に並んだ点と、段のあいだを結ぶ線（ニューラルネットの図の形） */
function NeuralNet(): ReactNode {
  const layers = [
    [16, 40, 64].map((y) => ({ x: 18, y })),
    [10, 30, 50, 70].map((y) => ({ x: 60, y })),
    [26, 54].map((y) => ({ x: 102, y })),
  ];
  return (
    <g>
      {layers.slice(0, -1).flatMap((layer, li) =>
        layer.flatMap((p) =>
          layers[li + 1].map((q) => (
            <line key={`${p.x}-${p.y}-${q.x}-${q.y}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} {...STROKE} strokeWidth={1.4} opacity={0.55} />
          )),
        ),
      )}
      {layers.flat().map((p) => (
        <circle key={`${p.x}-${p.y}`} cx={p.x} cy={p.y} r={5} fill="currentColor" />
      ))}
    </g>
  );
}

/** 試験ごとのモチーフ（viewBox 0 0 120 80 の中に描く） */
const MOTIFS: Record<ArtMotif, () => ReactNode> = {
  // 基本情報：流れ図（はじめ・分かれ道・処理）と、擬似言語の行
  fe: () => (
    <g>
      <rect x={46} y={4} width={40} height={12} rx={6} {...STROKE} />
      <path d="M66 16 V24 M62 21 L66 25 L70 21" {...STROKE} />
      <path d="M66 26 L82 38 L66 50 L50 38 Z" {...STROKE} />
      <path d="M66 50 V57" {...STROKE} />
      <rect x={48} y={58} width={36} height={14} rx={2} {...STROKE} />
      <path d="M82 38 H104 V65 H84" {...STROKE} opacity={0.7} />
      <path d="M6 30 H18 M22 30 H36 M10 40 H30 M10 50 H24 M6 60 H34" {...STROKE} opacity={0.7} />
      <path d="M19 27 L23 30 L19 33" {...STROKE} strokeWidth={1.8} opacity={0.7} />
    </g>
  ),
  // 支援士：盾と鍵穴、横に小さな鍵
  sc: () => (
    <g>
      <path d="M70 6 L96 16 V38 C96 56 84 68 70 74 C56 68 44 56 44 38 V16 Z" {...STROKE} />
      <circle cx={70} cy={34} r={6} fill="currentColor" />
      <path d="M67 38 L65 52 H75 L73 38 Z" fill="currentColor" />
      <circle cx={16} cy={58} r={7} {...STROKE} />
      <path d="M23 58 H38 M31 58 V63 M36 58 V62" {...STROKE} />
    </g>
  ),
  // CLF：大きな雲と小さな雲（丸を重ねて塗る。重なった所も同じ濃さになるよう、まとめて透明度を付ける）
  clf: () => (
    <g>
      <g fill="currentColor">
        <circle cx={44} cy={46} r={14} />
        <circle cx={64} cy={38} r={19} />
        <circle cx={84} cy={48} r={12} />
        <rect x={30} y={46} width={66} height={14} rx={7} />
      </g>
      <g fill="currentColor" opacity={0.55}>
        <circle cx={96} cy={18} r={7} />
        <circle cx={106} cy={14} r={9} />
        <rect x={89} y={18} width={26} height={7} rx={3.5} />
      </g>
      <path d="M14 70 H40 M52 72 H70" {...STROKE} opacity={0.6} />
    </g>
  ),
  // SAA：線でつながった箱（組み立ての図の形。記号や絵の入っていない、ただの角の丸い四角）
  saa: () => (
    <g>
      <rect x={8} y={8} width={28} height={20} rx={4} {...STROKE} />
      <rect x={84} y={8} width={28} height={20} rx={4} {...STROKE} />
      <rect x={46} y={52} width={28} height={20} rx={4} {...STROKE} />
      <path d="M36 18 H84 M22 28 V62 H46 M98 28 V62 H74" {...STROKE} opacity={0.75} />
      <circle cx={60} cy={18} r={3.5} fill="currentColor" />
      <circle cx={22} cy={45} r={3.5} fill="currentColor" />
      <circle cx={98} cy={45} r={3.5} fill="currentColor" />
    </g>
  ),
  aif: NeuralNet,
  // AIB：棒グラフと右上がりの線、電球（ひらめき）
  aib: () => (
    <g>
      <path d="M6 72 H58" {...STROKE} />
      <rect x={10} y={50} width={9} height={22} rx={1.5} fill="currentColor" opacity={0.6} />
      <rect x={25} y={40} width={9} height={32} rx={1.5} fill="currentColor" opacity={0.75} />
      <rect x={40} y={28} width={9} height={44} rx={1.5} fill="currentColor" />
      <path d="M8 44 L28 32 L40 36 L56 16" {...STROKE} />
      <circle cx={90} cy={32} r={16} {...STROKE} />
      <path d="M84 50 H96 V58 H84 Z M86 63 H94" {...STROKE} />
      <path d="M86 32 L90 38 L94 32" {...STROKE} strokeWidth={1.8} />
      <path d="M90 6 V10 M112 32 H116 M64 32 H68 M106 16 L109 13 M74 16 L71 13" {...STROKE} strokeWidth={2} />
    </g>
  ),
  // 情報Ⅰ：2進数の行と、点と線のグラフ（ネットワーク）、折れ線
  joho1: () => (
    <g>
      <Bits bits="1011" y={6} />
      <Bits bits="0110" y={32} opacity={0.6} />
      <path d="M6 72 L20 64 L32 68 L48 56" {...STROKE} opacity={0.75} />
      <path d="M84 18 L106 32 L82 52 L104 66 M84 18 L82 52 M106 32 L104 66" {...STROKE} strokeWidth={1.8} opacity={0.7} />
      {[
        [84, 18],
        [106, 32],
        [82, 52],
        [104, 66],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={5} fill="currentColor" />
      ))}
    </g>
  ),
  // 生物：細胞（外の膜・核・小さな器官）と、DNA のらせん
  bio: () => (
    <g>
      <ellipse cx={36} cy={40} rx={28} ry={24} {...STROKE} />
      <circle cx={40} cy={38} r={9} fill="currentColor" opacity={0.6} />
      <ellipse cx={22} cy={50} rx={6} ry={3} {...STROKE} strokeWidth={1.8} />
      <circle cx={52} cy={54} r={3} fill="currentColor" />
      <circle cx={24} cy={28} r={2.5} fill="currentColor" />
      <Helix />
    </g>
  ),
  // 入口：開いた本と、きらりと光る印（学ぶ場所）
  portal: () => (
    <g>
      <path d="M60 24 C48 16 30 16 16 20 V68 C30 64 48 64 60 72 C72 64 90 64 104 68 V20 C90 16 72 16 60 24 Z" {...STROKE} />
      <path d="M60 24 V72" {...STROKE} />
      <path d="M26 32 H48 M26 42 H48 M72 32 H94 M72 42 H88" {...STROKE} strokeWidth={1.8} opacity={0.6} />
      <path d="M104 2 L106 8 L112 10 L106 12 L104 18 L102 12 L96 10 L102 8 Z" fill="currentColor" />
    </g>
  ),
};

/**
 * 試験のモチーフの絵（viewBox 120×80）。
 *
 * @param props.motif モチーフ（試験の ID）
 * @param props.seed 番号（傾きを少しずらす。省略すると傾けない）
 * @param props.className 大きさ・位置・透明度など
 */
export function ExamMotif({ motif, seed, className = "" }: { motif: ArtMotif; seed?: number; className?: string }) {
  // 番号で、-6度・0度・+6度のどれかに傾ける（同じ並びのカードが、まったく同じ絵に見えないように）
  const tilt = seed === undefined ? 0 : ((seed % 3) - 1) * 6;
  const Motif = MOTIFS[motif];
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 120 80" className={className}>
      <g transform={tilt ? `rotate(${tilt} 60 40)` : undefined}>
        <Motif />
      </g>
    </svg>
  );
}

/**
 * 模様（背景いっぱいに敷く。viewBox 160×100 を、はみ出す分は切って敷きつめる＝slice）。
 *
 * @param props.pattern 模様
 * @param props.seed 番号（模様の位置を少しずらす）
 * @param props.className 大きさ・透明度など
 */
export function ArtPatternSvg({ pattern, seed = 0, className = "" }: { pattern: ArtPattern; seed?: number; className?: string }) {
  const shift = (seed % 4) * 3;
  let body: ReactNode;
  if (pattern === "dots") {
    body = range(8).flatMap((r) =>
      range(14).map((c) => <circle key={`${r}-${c}`} cx={c * 12 + (r % 2) * 6 + shift} cy={r * 12 + 6} r={1.6} fill="currentColor" />),
    );
  } else if (pattern === "stripes") {
    body = range(14).map((i) => <line key={i} x1={i * 16 - 40 + shift} y1={104} x2={i * 16 + 60 + shift} y2={-4} {...STROKE} strokeWidth={3} />);
  } else if (pattern === "waves") {
    body = range(6).map((i) => {
      const y = i * 18 + 8 + shift;
      return <path key={i} d={`M-10 ${y} q 20 -10 40 0 t 40 0 t 40 0 t 40 0 t 40 0`} {...STROKE} strokeWidth={2} />;
    });
  } else {
    body = range(6).map((i) => <circle key={i} cx={150 - shift} cy={4} r={18 + i * 15} {...STROKE} strokeWidth={2} />);
  }
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" className={className}>
      {body}
    </svg>
  );
}

/**
 * トップのいちばん上の枠（ヒーロー）の右に重ねる、大きなモチーフと輪の模様。
 * 色は試験のアクセントの色（text-brand-accent）。うすく敷くので、上の文字の読みやすさは変わらない。
 * スマホでは、見出しの右上のすき間（1行めの右）に小さめに置き、PC では右の上から少し下に置く。
 *
 * @param props.motif モチーフ
 */
export function HeroArt({ motif }: { motif: ArtMotif }) {
  return (
    <span aria-hidden="true" className="hero-art pointer-events-none absolute inset-y-0 right-0 w-[62%] max-w-[420px] text-brand-accent sm:w-[44%]">
      <ArtPatternSvg pattern="rings" className="absolute inset-0 size-full opacity-[0.12]" />
      <ExamMotif motif={motif} className="absolute top-[2%] right-[4%] w-[62%] opacity-[0.2] sm:top-[14%] sm:w-[70%] sm:opacity-[0.22]" />
    </span>
  );
}
