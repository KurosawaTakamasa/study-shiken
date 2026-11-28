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
    <Tag className={`rounded-lg border border-line bg-paper p-4 shadow-sm sm:p-5 ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** お知らせの種類ごとの、記号と見た目（色だけで意味を伝えないよう、記号も付ける） */
const NOTICE_STYLE = {
  info: { mark: "ℹ︎", className: "border-navy/40 bg-[#f3f6fb]" },
  success: { mark: "◯", className: "border-ok bg-green-50" },
  warning: { mark: "⚠︎", className: "border-accent bg-orange-50" },
  error: { mark: "×", className: "border-ng bg-red-50" },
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
      className={`rounded-lg border-2 p-4 ${style.className} ${className}`}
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
 * @param props.title 見出し
 * @param props.description 説明（省略できる）
 * @param props.children 見出しの下に置くもの（リンクなど）
 */
export function PageHeader({
  title,
  description,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-bold text-navy sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 text-sub">{description}</p>}
      {children && <div className="mt-3">{children}</div>}
    </header>
  );
}
