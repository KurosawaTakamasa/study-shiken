/*
  ================================================================
  カード・お知らせ・ページの見出し（M5：全体のデザインの統一）
  ================================================================
    Card       … 白い紙のような枠。画面の中のまとまり（セット・マイページの各項目など）に使う
    Notice     … お知らせの枠。種類（info・success・warning・error）を、色だけでなく記号と文字でも示す
    PageHeader … 画面の一番上の見出し（h1）と説明
  "use client" を付けていないので、サーバー側の部品からも、ブラウザ側の部品からも使えます。

  2026-11-28（MX-4）：入口（apps/portal）・基本情報（apps/fe）・AWS AI（apps/aif）の3つのアプリで同じ部品を使うので、
  ここ（packages/ui）に1つだけ置くことにした。各アプリの src/components/ui/ のファイルは、ここを読み込み直すだけ。
  色（bg-navy など）は、各アプリの globals.css の @theme で決めている（アプリごとに同じ値）。
*/

import type { ReactNode } from "react";

import { HeroArt, type ArtMotif } from "./ExamArt";

/**
 * カード（白い枠）。
 *
 * @param props.children 中身
 * @param props.className 足したいクラス
 * @param props.as 使う HTML の要素（section・article・div。省略時は div）
 */
export function Card({
  children,
  className = "",
  as: Tag = "div",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article";
} & Record<`data-${string}` | `aria-${string}`, string | undefined>) {
  return (
    // 2026-12-01（UI の見直し）：角を大きめに丸め、枠を薄く、影をやわらかくして、紙が少し浮いて見えるようにした
    // 2026-12-05：影の値は brand.css のトークン shadow-card（--shadow-card）に移した（値は同じ。ほかの部品と影をそろえるため）
    <Tag
      className={`ui-card rounded-xl border border-line/70 bg-paper p-4 shadow-card sm:p-5 ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/** お知らせの種類ごとの、記号と見た目（色だけで意味を伝えないよう、記号も付ける） */
const NOTICE_STYLE = {
  // 2026-12-01（UI の見直し）：まわりの枠は細く薄くし、種類の色は左の太い線で示す
  info: { mark: "ℹ︎", className: "border-navy/20 border-l-navy bg-[#f3f6fb]" },
  success: { mark: "◯", className: "border-ok/30 border-l-ok bg-green-50" },
  warning: { mark: "⚠︎", className: "border-accent/40 border-l-accent bg-orange-50" },
  error: { mark: "×", className: "border-ng/30 border-l-ng bg-red-50" },
} as const;

/**
 * お知らせの枠。
 *
 * @param props.kind 種類（info・success・warning・error）
 * @param props.title 見出し（省略できる）
 * @param props.children 本文
 * @param props.role error のときは "alert"（読み上げソフトがすぐに読む）にする。それ以外は付けない
 */
export function Notice({
  kind = "info",
  title,
  children,
  className = "",
  ...rest
}: {
  kind?: keyof typeof NOTICE_STYLE;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
} & Record<`data-${string}`, string | undefined>) {
  const style = NOTICE_STYLE[kind];
  return (
    <div
      className={`rounded-xl border border-l-4 p-4 ${style.className} ${className}`}
      role={kind === "error" ? "alert" : undefined}
      {...rest}
    >
      {title && (
        <p className="mb-1 font-bold">
          <span aria-hidden="true" className="mr-1">
            {style.mark}
          </span>
          {title}
        </p>
      )}
      {children}
    </div>
  );
}

/**
 * 画面の一番上の見出し（h1）と説明。どの画面も、これで始める。
 *
 * 2026-12-05（docs/design/brand.md の 6章）：各サイトのトップでは variant="hero" にして、
 * 白からごく薄い紺へ変わる枠（.hero-panel。packages/ui/src/brand.css）の中に、大きめの見出しを出す。
 * ほかの画面（一覧・記事・結果など）は、今までどおりの枠のない見出し（variant="page"）。
 *
 * @param props.title 見出し
 * @param props.description 説明（省略できる）
 * @param props.children 見出しの下に置くもの（リンクなど）
 * @param props.variant 形（page ＝ ふつうの画面、hero ＝ トップのいちばん上の枠。省略時は page）
 * @param props.eyebrow 見出しの上に出す小さなラベル（例：「IT の国家試験の対策」。省略できる）
 * @param props.art hero のとき、右に重ねる試験のモチーフ（ExamArt.tsx の HeroArt。2026-12-06。省略すると絵なし）
 * @param props.memberLead hero のとき、ログインしている人（<html> に home-member のクラス）にだけ出す短い一文。
 *   渡すと、その人には説明（description）と下の札・ボタン（children）を出さず、題名とこの一文だけの小さなヒーローにする
 *   （2026-12-06。ログインしている人には要らない「登録なしで解ける」などの情報を省き、「あなたの欄」を上に出すため。brand.md の 11-3）
 */
export function PageHeader({
  title,
  description,
  children,
  variant = "page",
  eyebrow,
  art,
  memberLead,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  variant?: "page" | "hero";
  eyebrow?: ReactNode;
  art?: ArtMotif;
  memberLead?: ReactNode;
}) {
  if (variant === "hero") {
    // hero-guest-only ＝ ログインしている人には隠す部分（mobile.css の 7章）。memberLead がなければ、だれにでも出す
    const guestOnly = memberLead ? "hero-guest-only" : "";
    return (
      <header className="hero-panel mb-10">
        {/* 絵柄はうしろに敷き、文字・ボタンは relative で上に重ねる（位置を決めた要素は、あとに書いたものが上に描かれる） */}
        {art && <HeroArt motif={art} />}
        {eyebrow && <p className="eyebrow relative mb-3">{eyebrow}</p>}
        {/* トップの見出しは、PC ではほかの画面より一段大きくする（36px）。スマホは言葉の途中で折れないよう、ほかの画面と同じ 24px */}
        <h1 className="relative text-2xl leading-snug font-bold tracking-[0.01em] text-navy sm:text-4xl sm:leading-tight">{title}</h1>
        {description && <p className={`relative mt-3 max-w-2xl leading-relaxed text-sub sm:text-[17px] ${guestOnly}`}>{description}</p>}
        {memberLead && <p className="hero-member-only relative mt-2 leading-relaxed text-sub">{memberLead}</p>}
        {children && <div className={`relative mt-5 ${guestOnly}`}>{children}</div>}
      </header>
    );
  }
  return (
    <header className="mb-6">
      {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
      <h1 className="text-2xl leading-snug font-bold text-navy sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 leading-relaxed text-sub">{description}</p>}
      {children && <div className="mt-3">{children}</div>}
    </header>
  );
}
