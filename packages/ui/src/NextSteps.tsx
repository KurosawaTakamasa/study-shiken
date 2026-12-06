/*
  ================================================================
  NextSteps：試験をまたぐ「次のステップ」のカードの並び（G-4。docs/spec/17-growth.md 5-3）
  ================================================================
  packages/roadmap の recommendNext が選んだもの（最大3つ）を、試験の絵柄（ExamArt）つきのカードで並べます。
  置く場所は3つです。
    ・記事の最後（「関連する記事」の上）… 記事のタグに合う練習の回・関係する試験・「〜とは？」の記事
    ・結果の画面の下のほう            … 目安に届いた → 次の試験、届いていない → 同じ試験の練習
    ・入口のマイページ                … 解いている試験から先の道（「CLF の次は SAA」など）

  ■ 見た目（docs/design/brand.md の 10章・11章）
    スマホ・タブレットの見た目では、横に流れる1列（HSCROLL）。PC の見た目では、2列〜3列のます目。
    入口のマイページの「解いている途中」のカード（InProgress.tsx の InProgressCards）と同じ形にそろえています。
    カードの上のサムネイルは、すすめる試験の色（--color-exam-<id>）とモチーフ、種類ごとの模様（試験は輪・練習は斜めの線・記事は波）。
    サムネイルは飾り（読み上げない）なので、種類（「ほかの試験」「練習」「記事」）は、カードの中に文字の札でも出します
    （色や模様だけで種類を伝えないため）。

  ■ だれが見ても同じ HTML にできる
    状態を持たず、"use client" も付けていないので、サーバーで HTML を作れます。
    記事のページ（"use cache"・静的）に置いても、人ごとのデータは入りません（記事では studied を渡さないため）。
    マイページ・結果の画面では、ブラウザ側の部品の中で、その人の状況から選んだものを渡します。

  ■ リンクの行き先
    recommendNext の href は、どれも本番の完全な URL（https://<試験>.study-shiken.com/...）です。
    今いるサイトの中のページ（currentExam の URL で始まるもの）だけは、道（/sets/... など）に直して next/link で開きます。
    こうすると、手元の開発サーバーや dev の環境でも、同じサイトの中の移動は、その環境の中で動きます
    （ほかのサイトへの移動は、本番の URL のまま。試験のサイトの URL を dev に置きかえるしくみは、今はないため）。

  空のとき（すすめるものがないとき）は、見出しごと何も出しません（null）。
*/

import Link from "next/link";
import type { ReactNode } from "react";

import { getNode, isLive, type ExamId } from "@study-shiken/roadmap/nodes";
import type { NextStep } from "@study-shiken/roadmap/recommend";

import type { ArtKind, ArtMotif } from "./ExamArt";
import { HSCROLL, HSCROLL_ITEM, Thumb } from "./MobileParts";

/** 種類ごとの、カードの中の札の文字 */
const KIND_LABEL: Record<NextStep["kind"], string> = {
  exam: "ほかの試験",
  practice: "練習",
  article: "記事",
};

/** 種類ごとの、サムネイルの模様（ExamArt.tsx の PATTERN_OF_KIND。試験は輪・練習は斜めの線・記事は波） */
const KIND_ART: Record<NextStep["kind"], ArtKind> = {
  exam: "exam",
  practice: "practice",
  article: "article",
};

/**
 * 試験の短い名前（サムネイルに大きく出す。正式の名前は長く、サムネイルに入らないため）。
 * 公開中の試験だけ。知らない試験（あとで足した試験）は、サムネイルに名前を出さない。
 */
const SHORT_NAME: Partial<Record<ExamId, string>> = {
  fe: "基本情報",
  sc: "支援士",
  clf: "CLF",
  aif: "AIF",
  saa: "SAA",
  aib: "AIB",
  joho1: "情報Ⅰ",
  bio: "生物基礎",
};

/** 絵柄（モチーフ）のある試験の ID（ExamArt.tsx の ArtMotif。portal は入口なので除く） */
const MOTIF_EXAMS: readonly ArtMotif[] = ["fe", "sc", "clf", "saa", "aif", "aib", "joho1", "bio"];

/**
 * 試験の ID を、絵柄のモチーフにする。モチーフのない試験なら undefined（絵なしのサムネイルになる）。
 *
 * @param exam 試験の ID
 */
function motifOf(exam: ExamId): ArtMotif | undefined {
  return (MOTIF_EXAMS as readonly string[]).includes(exam) ? (exam as ArtMotif) : undefined;
}

/**
 * href が今いるサイトの中なら、道（/sets/... など）に直す。ほかのサイトなら、そのまま返す。
 *
 * @param href recommendNext の完全な URL
 * @param currentExam 今いるサイトの試験（入口のサイトなど、試験のサイトでなければ省略）
 * @returns サイトの中なら "/..." の道、ほかなら完全な URL
 */
export function localizeHref(href: string, currentExam?: ExamId): string {
  if (!currentExam) return href;
  const node = getNode(currentExam);
  if (!node || !isLive(node)) return href;
  return href.startsWith(`${node.url}/`) ? href.slice(node.url.length) : href;
}

/**
 * このサイトの中なら next/link、ほかのサイトならふつうの <a> にするリンク。
 *
 * @param props.href 移動先
 * @param props.className クラス
 * @param props.testId テストの目印
 * @param props.children 中身
 */
function StepLink({ href, className, testId, children }: { href: string; className: string; testId: string; children: ReactNode }) {
  if (/^https?:\/\//.test(href)) {
    return (
      <a href={href} className={className} data-testid={testId}>
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className} data-testid={testId}>
      {children}
    </Link>
  );
}

/**
 * 「次のステップ」のまとまり（見出しとカードの並び）。
 *
 * @param props.steps recommendNext の結果（0〜3個）。空なら何も出さない
 * @param props.currentExam 今いるサイトの試験（サイトの中のリンクを、道に直すため）。入口では省略
 * @param props.lead 見出しの下の短い説明（省略できる）
 * @param props.testId 目印（既定 "roadmap-next"。カードは "<testId>-card"）。同じページに2つ置くときは変える
 * @param props.className 外側に足すクラス（上の余白など）
 */
export function NextSteps({
  steps,
  currentExam,
  lead,
  testId = "roadmap-next",
  className = "",
}: {
  steps: readonly NextStep[];
  currentExam?: ExamId;
  lead?: ReactNode;
  testId?: string;
  className?: string;
}) {
  if (steps.length === 0) return null;
  // 見出しの id は testId から作る（同じページに2つ置いても、id が重ならないように）
  const titleId = `${testId}-title`;
  return (
    <section aria-labelledby={titleId} className={className} data-testid={testId}>
      <h2 id={titleId} className="section-title mb-2">
        次のステップ
      </h2>
      {lead && <p className="mb-3 text-sm text-sub">{lead}</p>}
      {/*
        PC の見た目：640px 以上で2列、1024px 以上で3列のます目（sm:・lg: は「幅、または選んだ表示」で決まる。view-mode.css）。
        スマホ・タブレットの見た目：横に流れる1列（HSCROLL）。
      */}
      <ul className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${HSCROLL}`}>
        {steps.map((step, i) => (
          <li key={step.href} className={HSCROLL_ITEM}>
            <StepLink
              href={localizeHref(step.href, currentExam)}
              testId={`${testId}-card`}
              className="group flex h-full flex-col rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
            >
              <Thumb
                // サムネイルには試験の短い名前だけ（種類は下の札に文字で出すので、ここでは2度出さない）
                mark={SHORT_NAME[step.examId] ?? ""}
                color={`var(--color-exam-${step.examId})`}
                art={motifOf(step.examId)}
                kind={KIND_ART[step.kind]}
                seed={i + 1}
                small
                className="aspect-[3/1] w-full"
              />
              {/* 種類の札（サムネイルは読み上げないので、種類はここで文字でも伝える） */}
              <span className="mt-2 block">
                <span className="inline-block rounded-full border border-line px-2 py-0.5 text-[11px] leading-none font-bold text-sub">
                  {KIND_LABEL[step.kind]}
                </span>
              </span>
              <span className="mt-1 line-clamp-2 block leading-snug font-bold text-ink group-hover:underline">{step.title}</span>
              <span className="mt-1 block text-xs leading-relaxed text-sub">{step.reason}</span>
            </StepLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
