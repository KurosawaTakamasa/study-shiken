/*
  ================================================================
  「解いている途中の回」の見せ方（2026-12-06 開発者の決定「解いている途中の回を一覧で返す API を作る」）
  ================================================================
  API（listInProgressSessions・listAifInProgress・listCertInProgress・getPortalOverview の inProgress）が返した一覧を、
  画面に出すための部品です。どのサイトでも同じ形で出せるように、ここ1か所に置きます。

    InProgressResume … 各サイトのホームの「あなたの欄」の「続きから」。1つめを大きく、2つめからは小さな行で（最大3行）
    InProgressCards  … 入口のホーム・マイページの「解いている途中」の段。横に流れるカード（PC の見た目ではます目）
    InProgressList   … 各試験のマイページの「解いている途中」。全部を行で並べる

  ■ 出すのは数だけ
    API は「答えた問題の数」と「全部の問題の数」しか返しません（選んだ答えの中身・正解・解説は返さない。CLAUDE.md のルール1）。
    ここでも、その2つの数と、回の名前・最後に触った日だけを出します。

  ■ 型を構造で受け取る理由
    一覧の型（apps/fe/shared/in-progress.ts の InProgressItem）は API と同じものですが、このパッケージは
    アプリのフォルダを読まないので、使う項目だけを InProgressView として書いています（InProgressItem はそのまま渡せる）。

  どの部品も状態を持たないので、サーバーでもブラウザでも使えます（中身は各サイトがブラウザで読んで渡す）。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { buttonClass } from "./Button";
import type { ArtMotif } from "./ExamArt";
import { Icon } from "./icons";
import { HSCROLL, HSCROLL_ITEM, ThumbCard } from "./MobileParts";

/** 部品が使う、途中の回1つ分の項目（InProgressItem の一部） */
export type InProgressView = {
  sessionId: string;
  title: string;
  answered: number;
  total: number;
  /** 続きを開くリンク（サイトの中の道か、ほかのサイトの絶対 URL） */
  href: string;
  /** 最後に触った日時（ISO 形式） */
  lastTouchedAt: string;
};

/** 小さな補足に出す、日本の日付の「12/6」の形 */
function shortDay(iso: string): string {
  return new Date(iso).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo", month: "numeric", day: "numeric" });
}

/**
 * 答えた割合（0〜100 の整数）。全部の数が 0 のときは 0（0 で割らないため）。
 *
 * @param item 途中の回
 */
function percentOf(item: Pick<InProgressView, "answered" | "total">): number {
  return item.total > 0 ? Math.round((Math.min(item.answered, item.total) / item.total) * 100) : 0;
}

/**
 * どこまで答えたかの細いバー（飾り。数は文字でも出すので、読み上げない）。
 *
 * @param props.item 途中の回
 */
export function ProgressBar({ item }: { item: Pick<InProgressView, "answered" | "total"> }) {
  return (
    <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line">
      <span className="block h-full rounded-full bg-brand-accent" style={{ width: `${percentOf(item)}%` }} />
    </span>
  );
}

/** 「12 / 65 問 解答済み」の文字（数字の途中で折り返さないよう、ひとまとまりにする） */
function countText(item: InProgressView): string {
  return `${item.answered} / ${item.total} 問 解答済み`;
}

/**
 * このサイトの中なら next/link、ほかのサイト（https:// で始まる）ならふつうの <a> にするリンク。
 *
 * @param props.href 移動先
 * @param props.className クラス
 * @param props.children 中身
 * @param props.testId テストの目印
 * @param props.ariaLabel 読み上げる名前（見える文字だけでは足りないとき）
 */
function AnyLink({
  href,
  className,
  children,
  testId,
  ariaLabel,
}: {
  href: string;
  className?: string;
  children: ReactNode;
  testId?: string;
  ariaLabel?: string;
}) {
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} className={className} data-testid={testId} aria-label={ariaLabel}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} data-testid={testId} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

/**
 * ホームの「あなたの欄」の「続きから」。
 *   1つめ（いちばん最近触った回）… 名前・答えた数・バー・大きな「続きから解く」ボタン
 *   2つめから（最大 more 個）    … 小さな行（名前と答えた数。行ぜんたいがリンク）
 * 途中の回がなければ何も出しません（null）。
 *
 * @param props.items 途中の回（API の答え。新しい順）
 * @param props.more 2つめから出す行の数（既定 3）
 * @param props.labelOf 回の名前の前に添える文字（入口で試験の名前を出すときなど。省略できる）
 */
export function InProgressResume<T extends InProgressView>({
  items,
  more = 3,
  labelOf,
}: {
  items: readonly T[];
  more?: number;
  labelOf?: (item: T) => string;
}) {
  const [first, ...rest] = items;
  if (!first) return null;
  const others = rest.slice(0, more);
  return (
    <div className="rounded-xl border border-line bg-bg p-4" data-testid="home-resume">
      <p className="text-sm font-bold text-sub">続きから</p>
      <p className="mt-1 font-bold">
        {labelOf && <span className="mr-1 text-sm text-sub">{labelOf(first)}</span>}
        {first.title}
      </p>
      {/* 何問まで答えたか（別の行にして、数字の途中で折り返さないようにする） */}
      <p className="text-sm text-sub">
        {countText(first)}（{shortDay(first.lastTouchedAt)}）
      </p>
      <ProgressBar item={first} />
      {/* 読み上げでは、どの回の続きかも伝える（ボタンの文字だけだと、どの回か分からないため） */}
      <AnyLink href={first.href} ariaLabel={`続きから解く：${first.title}`} className={`${buttonClass("primary", "md")} mt-3`}>
        続きから解く
      </AnyLink>

      {others.length > 0 && (
        <ul className="mt-4 divide-y divide-line border-t border-line" data-testid="home-resume-more" aria-label="ほかの解いている途中の回">
          {others.map((item) => (
            <li key={item.sessionId}>
              <AnyLink
                href={item.href}
                testId="home-resume-row"
                className="group flex min-h-12 items-center gap-3 py-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-ink group-hover:underline">
                    {labelOf && <span className="mr-1 text-xs font-normal text-sub">{labelOf(item)}</span>}
                    {item.title}
                  </span>
                  <span className="block text-xs text-sub">{countText(item)}</span>
                </span>
                <Icon name="chevron" size={18} className="shrink-0 text-sub" />
              </AnyLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * 入口の「解いている途中」の段のカードの並び（スマホの見た目では横に流れる1列、PC の見た目ではます目）。
 * 見出しは、置く場所に合わせて呼ぶ側が付けます（ここはカードの並びだけ）。
 * 途中の回がなければ何も出しません（null）。
 *
 * @param props.items 途中の回（新しい順）
 * @param props.labelOf カードの絵に添える文字（試験の短い名前）
 * @param props.artOf カードの絵柄のモチーフ（試験ごと。ExamArt.tsx）
 * @param props.colorOf カードの色（試験ごとの色の CSS の値）
 * @param props.testId 並びの目印（既定 "in-progress"。カードは "<testId>-card"）
 */
export function InProgressCards<T extends InProgressView>({
  items,
  labelOf,
  artOf,
  colorOf,
  testId = "in-progress",
}: {
  items: readonly T[];
  labelOf: (item: T) => string;
  artOf?: (item: T) => ArtMotif | undefined;
  colorOf?: (item: T) => string | undefined;
  testId?: string;
}) {
  if (items.length === 0) return null;
  return (
    <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${HSCROLL}`} data-testid={testId}>
      {items.map((item, i) => (
        <li key={item.sessionId} className={HSCROLL_ITEM}>
          <ThumbCard
            href={item.href}
            testId={`${testId}-card`}
            compact
            mark={`${percentOf(item)}%`}
            caption={labelOf(item)}
            art={artOf?.(item)}
            color={colorOf?.(item)}
            kind="next"
            seed={i + 1}
            title={
              <>
                <span className="mr-1 text-xs font-normal text-sub">{labelOf(item)}</span>
                {item.title}
              </>
            }
            meta={
              <>
                {countText(item)}（{shortDay(item.lastTouchedAt)}）
                <ProgressBar item={item} />
              </>
            }
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * 各試験のマイページの「解いている途中」（全部を行で並べる）。
 * 外枠と見出しは、各サイトのマイページのカードに合わせて、呼ぶ側が付けます（ここは行の並びだけ）。
 * 途中の回がなければ何も出しません（null）。
 *
 * @param props.items 途中の回（新しい順）
 * @param props.testId 目印（既定 "mypage-in-progress"。行は "<testId>-row"）
 */
export function InProgressList<T extends InProgressView>({ items, testId = "mypage-in-progress" }: { items: readonly T[]; testId?: string }) {
  if (items.length === 0) return null;
  return (
    <ul className="divide-y divide-line" data-testid={testId}>
      {items.map((item) => (
        <li key={item.sessionId}>
          <AnyLink
            href={item.href}
            testId={`${testId}-row`}
            className="group flex min-h-14 items-center gap-3 py-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
          >
            <span className="min-w-0 flex-1">
              <span className="block font-bold text-ink group-hover:underline">{item.title}</span>
              <span className="block text-sm text-sub">
                {countText(item)}（最後に解いた日 {shortDay(item.lastTouchedAt)}）
              </span>
              <ProgressBar item={item} />
            </span>
            <span className="shrink-0 text-sm font-bold text-navy">続きから</span>
            <Icon name="chevron" size={18} className="shrink-0 text-sub" />
          </AnyLink>
        </li>
      ))}
    </ul>
  );
}
