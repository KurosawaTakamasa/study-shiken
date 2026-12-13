/*
  ================================================================
  SiteFooter：すべてのサイトの下に出す帯（フッター）。2026-12-05（docs/design/brand.md の 7章）
  ================================================================
  それまでは、サイトごとに layout.tsx の中へフッターを書いていて、リンクの並べ方・文字の大きさ・下線の付け方が少しずつ違っていました。
  見た目をそろえるため、形をここに1つだけ置き、サイトごとに違う「中身」（リンク・注記・試験の名前）だけを受け取ります。

  ■ 形（上から）
    1. 左にロゴ（試験の名前を添える）と「スタディしけんのトップ（ほかの試験を選ぶ）」、右にリンクの並び
       1024px より狭い幅では、縦に並べる
    2. 細い線のあとに、関係のないことの表記（公式のサイトと誤解されないため）と、著作権の表示

  ■ ほかの試験の模試へのリンク（2026-12-13。docs/research/seo-gsc-2026-12-13.md の 11章）
    各試験のサイト（examId を渡したとき）では、ロゴとリンクの並びの下に、公開中のほかの試験のサイトへのリンクを並べる。
    それまでは、各サイトから入口へのリンクはあっても、試験どうしのリンクがほとんどなかった。
    Google は、リンクをたどってページを見つけ、リンクの多いページを大事なページと考える。
    試験どうしをつなぐと、登録の進んでいるサイトから、まだのサイトへ評価が流れやすくなる。
    一覧は packages/roadmap の NODES（入口のカードと同じ）から作るので、試験を足すと自動で増える。

  ■ 変えていないこと
    リンクの文字・行き先・data-testid="portal-link" は、今までと同じ（E2E のテストがこれで確かめているため）。
    <footer> は1つだけなので、読み上げソフトでは「contentinfo（サイトの情報）」として伝わる。
  "use client" を付けていないので、サーバー側の部品・ブラウザ側の部品のどちらからも使える。
*/

import { liveNodes } from "@study-shiken/roadmap/nodes";
import Link from "next/link";
import type { ReactNode } from "react";

import { DisplaySwitcher } from "./DisplaySwitcher";
import { Logo } from "./Logo";

/** フッターのリンク1つ分 */
export type FooterLink = {
  /** 行き先 */
  href: string;
  /** 文字 */
  label: string;
  /** ほかのサイト（入口のサイトの規約など）なら true。<a> で開く（next/link はこのサイトの中の移動に使うもの） */
  external?: boolean;
};

/** リンクの見た目（押せる高さ 44px。マウスを乗せると紺の文字と下線） */
const LINK =
  "inline-flex min-h-11 items-center text-sub transition-colors hover:text-navy hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

/**
 * フッター。
 *
 * @param props.siteName サイトの名前（「スタディしけん」。各アプリの brand.ts の SITE_NAME）
 * @param props.examName ロゴに添える試験の名前（入口のサイトでは省略）
 * @param props.portalHref 入口のサイトの URL。渡すと「スタディしけんのトップ（ほかの試験を選ぶ）」のリンクを出す（入口のサイト自身では省略）
 * @param props.examId このサイトの試験の id（packages/roadmap の ExamId。"fe"・"clf" など）。渡すと、ほかの試験のサイトへのリンクを並べる（入口のサイトでは省略）
 * @param props.links リンクの並び
 * @param props.disclaimer 関係のないことの表記（例：「本サイトは IPA … とは関係ありません。」）
 * @param props.widthClass 中身の幅のクラス（ヘッダーと同じ幅にそろえる。省略時は max-w-5xl）
 * @param props.extra ロゴの下に足したいもの（「ホーム画面に追加」のボタンなど）
 * @param props.className <footer> に足したいクラス（ホーム画面から開いたときの下の余白 safe-bottom など）
 */
export function SiteFooter({
  siteName,
  examName,
  portalHref,
  examId,
  links,
  disclaimer,
  widthClass = "max-w-5xl",
  extra,
  className = "",
}: {
  siteName: string;
  examName?: ReactNode;
  portalHref?: string;
  examId?: string;
  links: readonly FooterLink[];
  disclaimer: ReactNode;
  widthClass?: string;
  extra?: ReactNode;
  className?: string;
}) {
  // ほかの試験（公開中で、このサイト以外）。examId がないとき（入口のサイト）は出さない
  const otherExams = examId ? liveNodes().filter((n) => n.id !== examId) : [];
  return (
    // mt-auto ＝ 上の余白を、余っている分だけ取る（本文が短い画面でも、フッターがいちばん下に来る）
    <footer className={`mt-auto border-t border-line/80 bg-paper text-sm ${className}`}>
      <div className={`mx-auto w-full ${widthClass} px-4 pt-8 pb-4`}>
        {/* 1024px 以上（lg）で、ロゴの列とリンクの列を左右に並べる。それより狭いと、リンクの列が右にはみ出すので、縦に並べる */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            {/* ロゴ（このサイトのトップへ）。読み上げでは「スタディしけん ＋ 試験の名前」と読まれる */}
            <Link
              href="/"
              className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
            >
              <Logo size="sm" siteName={siteName} examName={examName} />
            </Link>
            {portalHref && (
              <p className="mt-1">
                {/* 入口のサイトへ（試験を選ぶページ）。ほかの試験の対策サイトも見られるように、リンクの中でいちばん目立たせる */}
                <a
                  href={portalHref}
                  className="inline-flex min-h-11 items-center font-bold text-navy underline underline-offset-4 hover:no-underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
                  data-testid="portal-link"
                >
                  {siteName}のトップ（ほかの試験を選ぶ）
                </a>
              </p>
            )}
            {extra}
          </div>
          {/*
            名前は「フッターの案内」。ヘッダーのリンクの並び（入口のサイトでは「サイトの案内」）と名前を分けて、
            読み上げソフトで「どちらの並びか」を聞き分けられるようにする（同じ名前の nav が2つあると、区別できない）。
          */}
          <nav aria-label="フッターの案内" className="min-w-0">
            {/*
              スマホでは2列、広い画面では3列のます目に並べる（横に1行で並べると、最後の1つだけが2行めに落ちて不ぞろいになったため）。
              リンクの数が3つより少ないサイトでは、使う列の分だけ並ぶ（grid-flow-col ではなく、ふつうの並び）。
            */}
            <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-[repeat(3,max-content)] sm:gap-x-8">
              {links.map((l) => (
                <li key={l.href} className="min-w-0">
                  {l.external ? (
                    <a href={l.href} className={LINK}>
                      {l.label}
                    </a>
                  ) : (
                    <Link href={l.href} className={LINK}>
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>
        {otherExams.length > 0 && (
          // 名前を「ほかの試験の模試」にして、上の「フッターの案内」と読み上げで聞き分けられるようにする
          <nav aria-label="ほかの試験の模試" className="mt-6" data-testid="other-exams">
            <p className="text-xs font-bold text-sub">ほかの試験の無料模試</p>
            {/* 試験の名前は長いもの（AWS 認定 ソリューションアーキテクト アソシエイト）があるので、ます目ではなく、行で折り返して並べる */}
            <ul className="mt-1 flex flex-wrap gap-x-6">
              {otherExams.map((n) => (
                <li key={n.id}>
                  {/* ほかのサイトなので <a>（next/link はこのサイトの中の移動に使うもの） */}
                  <a href={n.url} className={LINK}>
                    {n.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
        {/*
          表示の切り替え（「表示：スマートフォン｜PC」と色。2026-12-06 開発者の依頼。DisplaySwitcher.tsx）。
          すべてのサイトで、フッターの同じ場所に置く。
        */}
        <DisplaySwitcher className="mt-6 space-y-0.5" />
        <div className="mt-4 border-t border-line/60 pt-4 text-xs leading-relaxed text-sub">
          <p>{disclaimer}</p>
          {/* © のあとの年は、サイトを公開した年（2026年）に固定（new Date() にすると、作った HTML とブラウザの表示がずれることがある） */}
          <p className="mt-1">© 2026 {siteName}</p>
        </div>
      </div>
    </footer>
  );
}
