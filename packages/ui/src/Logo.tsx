/*
  ================================================================
  スタディしけん のロゴ（シンボルマーク＋ロゴタイプ）。すべてのサイトのヘッダー・フッター・SNS の画像で使う
  ================================================================
  2026-12-05 開発者の依頼「ロゴを入れるなどして、プロが作ったようなアプリにしたい」。決まりは docs/design/brand.md の 3章。

  ■ 形
    シンボル … 紺の角丸の四角に、白い「し」と、右上のオレンジの丸。
               2026-11-15 に開発者が決めたファビコンの「案A」（apps/fe/src/assets/logo/logo.svg）を、そのまま引きつぎ、
               線の太さと丸の位置を整えた。検索結果やホーム画面で見なれた形を変えないためです。
               「し」は「スタディしけん」の「し」、オレンジの丸は「見直しの付箋」＝ 自分で確かめながら進む、という意味。
    ロゴタイプ … 「スタディしけん」の文字。画像ではなく、今のフォントの太字で組む
                 （外部のフォントや画像を読み込まないので、表示が速く、拡大してもぼやけない）。

  ■ 2つの色の組み合わせ（tone）
    onLight … 白い背景の上（フッター・ログインの画面など）。紺の四角に白い「し」
    onDark  … 紺の背景の上（ヘッダー・SNS の画像の帯）。白い四角に紺の「し」
               紺のヘッダーの上に紺の四角を置くと、形が背景に溶けて見えなくなるため、色を入れかえる。

  ■ 試験の名前を添える形（examName）
    各試験のサイトでは、ロゴタイプを小さくし、その下に試験の名前（例：「基本情報技術者試験科目B模試」）を太字で出す。
    「スタディしけん」という1つのブランドの中に、試験ごとのサイトがある、と分かるようにするためです（brand.md の 8章）。

  ■ 読み上げ
    シンボルは飾りなので aria-hidden（読み上げソフトに読ませない）。名前は、となりの文字で伝える。
    "use client" を付けていないので、サーバー側の部品・ブラウザ側の部品のどちらからも使える。
    SNS の画像（next/og の ImageResponse）の中でも使えるよう、シンボルは JavaScript の動きを持たない、ただの SVG にしている。
*/

import type { CSSProperties, ReactNode } from "react";

import { LOGO_COLORS, LOGO_SHAPE, logoToneColors, type LogoTone } from "./logo-shape";

/*
  形の数値と色は logo-shape.ts に1回だけ書いている（画面・SNS の画像・アイコンの PNG で形をそろえるため）。
  使う側が1つの import で済むよう、ここからも出しておく（再エクスポート）。
*/
export { LOGO_COLORS, type LogoTone };

/**
 * シンボルマーク（四角の中に「し」とオレンジの丸）。
 *
 * @param props.size 一辺の大きさ（ピクセル。省略時は 32）
 * @param props.tone 色の組み合わせ（省略時は onLight）
 * @param props.className 足したいクラス
 * @param props.style 足したいスタイル（SNS の画像の中では、クラスが使えないので style で余白を付ける）
 */
export function LogoMark({
  size = 32,
  tone = "onLight",
  className,
  style,
}: {
  size?: number;
  tone?: LogoTone;
  className?: string;
  style?: CSSProperties;
}) {
  const { box, stroke } = logoToneColors(tone);
  const { dot } = LOGO_SHAPE;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      // flexShrink: 0 ＝ 横に並べたとき、幅が足りなくても縮めない（マークがゆがまないように）。
      // クラスではなく style で書くのは、SNS の画像（ImageResponse）の中ではクラスが効かないため
      style={{ flexShrink: 0, ...style }}
    >
      <rect width="48" height="48" rx={LOGO_SHAPE.radius} fill={box} />
      <path
        d={LOGO_SHAPE.shiPath}
        fill="none"
        stroke={stroke}
        strokeWidth={LOGO_SHAPE.shiWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill={LOGO_COLORS.accent} />
    </svg>
  );
}

/**
 * ロゴの大きさの段階（ヘッダーは md、入口のサイトのヘッダーは lg、フッターは sm）。
 * markSp ＝ スマホの幅（640px 未満）でのシンボルの大きさのクラス。右の「メニュー」ボタンと1段に並べ、
 * 長い試験の名前（「AWS クラウドプラクティショナー模試」など）が言葉の途中で折れないよう、少し小さくする（28px。間も 8px に詰める）。
 */
const SIZES = {
  sm: { mark: 26, markSp: "", word: "text-[15px]", wordWithExam: "text-[11px]", exam: "text-sm" },
  md: { mark: 34, markSp: "max-sm:size-7", word: "text-lg", wordWithExam: "text-xs", exam: "text-base max-sm:text-[15px]" },
  lg: { mark: 36, markSp: "max-sm:size-8", word: "text-xl", wordWithExam: "text-xs", exam: "text-lg" },
} as const;

/**
 * 短い表示名を「/」の位置で区切り、区切りごとに折り返さないかたまり（inline-block）にする。
 * スマホの狭いヘッダーでは、短い表示名でも2行になることがある（「クラウドプラクティショナー模試」など）。
 * そのとき、ブラウザに任せると「…ショナ／ー模試」や「AI／ビジネス…」のように、言葉の途中や変な所で折れてしまう。
 * かたまりにしておけば、折れるのはかたまりの間だけになる（jp-wrap.css の「言葉の途中で折らない」と同じ考え）。
 * 「/」そのものは画面に出さない。
 *
 * @param name 短い表示名（例 "AI ビジネス/ストラテジスト模試"）
 * @returns 画面に出す要素の並び
 */
function shortNameParts(name: string): ReactNode {
  const parts = name.split("/");
  if (parts.length === 1) return name;
  return parts.map((part, i) => (
    <span key={i} className="inline-block">
      {part}
    </span>
  ));
}

/**
 * ロゴ（シンボル＋ロゴタイプ。試験の名前を添えることもできる）。
 * リンク（トップへ戻る）にはしていないので、使う側で <Link href="/"> の中に入れる。
 *
 * @param props.tone 色の組み合わせ（紺のヘッダーの中なら onDark）
 * @param props.size 大きさ（sm・md・lg。省略時は md）
 * @param props.examName 添える試験の名前（省略するとロゴタイプだけ）。改行の位置を決めたいときは、要素で渡せる
 * @param props.examNameShort スマホの幅（640px 未満）でだけ、examName の代わりに出す短い名前（省略できる）。
 *                            2026-12-06 開発者の決定「スマホのヘッダーの長い試験名は短い表示名にしてよい」。
 *                            PC・ページの見出し・題名（title）・検索向けの名前は変えず、スマホのヘッダーの中だけ短くする。
 *                            文字で渡すときは「/」で折り返してよい位置を示せる（例 "AI ビジネス/ストラテジスト模試"。shortNameParts の説明）
 * @param props.siteName ロゴタイプの文字（省略時は「スタディしけん」。各アプリの brand.ts の SITE_NAME を渡す）
 * @param props.className 足したいクラス
 * @param props.compactOnMobile スマホの幅で、小さなロゴタイプを隠すか（省略時は true。右に「メニュー」ボタンのないヘッダー〈情報Ⅰ・生物〉では false）
 */
export function Logo({
  tone = "onLight",
  size = "md",
  examName,
  examNameShort,
  siteName = "スタディしけん",
  className = "",
  compactOnMobile = true,
}: {
  tone?: LogoTone;
  size?: keyof typeof SIZES;
  examName?: ReactNode;
  examNameShort?: string;
  siteName?: string;
  className?: string;
  compactOnMobile?: boolean;
}) {
  const s = SIZES[size];
  // ロゴタイプの色：紺の背景では白、白い背景では紺（どちらも文字の読みやすさの基準 WCAG AA を満たす。brand.md の 4章）
  const wordColor = tone === "onDark" ? "text-white" : "text-navy";
  return (
    // min-w-0 ＝ 横に並べたとき、長い試験の名前が折り返せるよう、幅を縮めてよいことにする（スマホでメニューと並べるため）
    <span className={`inline-flex min-w-0 items-center gap-2.5 max-sm:gap-2 ${className}`}>
      <LogoMark size={s.mark} tone={tone} className={s.markSp || undefined} />
      {examName ? (
        // 試験の名前を添えるとき：ロゴタイプ（小さく、字の間を広く）を上、試験の名前（太字）を下に、2段で出す
        <span className={`flex min-w-0 flex-col leading-tight ${wordColor}`}>
          {/*
            ヘッダー（md・lg）では、スマホの幅のとき、小さなロゴタイプを画面から隠す（max-sm:sr-only ＝ 見えないが、読み上げソフトには読まれる）。
            シンボルがブランドの印になるので、限られた幅を試験の名前に使い、ヘッダーが3段・4段に高くならないようにするため（2026-12-05 に iPhone 13 で確かめた）。
          */}
          <span className={`${s.wordWithExam} font-bold tracking-[0.12em] opacity-80 ${size !== "sm" && compactOnMobile ? "max-sm:sr-only" : ""}`}>{siteName}</span>
          <span className={`${s.exam} font-bold tracking-[0.02em]`}>
            {examNameShort ? (
              <>
                {/*
                  max-sm:hidden ＝ スマホでは隠す、sm:hidden ＝ PC では隠す。どちらも display: none なので、
                  読み上げソフトには、いま見えているほうの名前だけが読まれる（2つが続けて読まれることはない）
                */}
                <span className="max-sm:hidden">{examName}</span>
                <span className="sm:hidden">{shortNameParts(examNameShort)}</span>
              </>
            ) : (
              examName
            )}
          </span>
        </span>
      ) : (
        <span className={`${s.word} leading-none font-extrabold tracking-[0.06em] ${wordColor}`}>{siteName}</span>
      )}
    </span>
  );
}
