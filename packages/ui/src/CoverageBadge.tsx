/*
  ================================================================
  「対応」の札と、その注・確認日・出典（2026-12-06。docs/spec/20-glossary-badge-gauge.md の H-2）
  ================================================================
  このサイトの問題が、どの版・どの形式の試験に合わせて作ってあるかを示す札です。
  札の文・注・確認日・出典は、packages/roadmap/src/nodes.ts の coverage に1か所だけ書き、ここでは出すだけにします
  （入口のカードと各サイトのトップで、文がずれないようにするため）。

    CoverageChip … 札だけ（ヒーローの「このサイトの特長」の並びに入れる <li>）
    CoverageNote … 札・注・確認日・出典のリンク（各サイトのトップの「試験のかたち」の節に置く）

  ■ 見た目
    札は、今の札（.chip。packages/ui/src/brand.css。頭に ✓）と同じ形にします。
    色は今のトークン（text-sub・border-line・bg-bg など）だけを使うので、暗い表示（mobile.css の is-dark）でも、
    ほかの札・カードと同じように色が入れかわります。
    出典のリンクは、ほかのサイト（IPA・AWS）を開くので、新しいタブで開き、そのことを文字でも書きます。

  ■ だれが見ても同じ HTML
    状態を持たず、"use client" も付けていないので、サーバーで HTML を作れます（トップの "use cache" の中に置いてよい）。
*/

import { formatCheckedOn, type Coverage } from "@study-shiken/roadmap/nodes";

/**
 * 札だけ（ヒーローの札の並びの中に入れる1つ）。
 *
 * @param props.coverage 試験の札（roadmap の coverage）
 * @returns <li> の札
 */
export function CoverageChip({ coverage }: { coverage: Coverage }) {
  return (
    <li className="chip" data-testid="coverage-chip">
      {coverage.label}
    </li>
  );
}

/**
 * 札・注・確認日・出典のリンク。
 *
 * @param props.coverage 試験の札（roadmap の coverage）
 * @param props.className 外側の箱に足すクラス（置く場所ごとの余白など）
 */
export function CoverageNote({ coverage, className = "" }: { coverage: Coverage; className?: string }) {
  return (
    <div className={`rounded-md border border-line bg-bg p-3 text-sm ${className}`} data-testid="coverage-note">
      {/* 札は、ヒーローの札と同じ形（.chip）。<ul> の中でないので <p> の中の <span> にする */}
      <p>
        <span className="chip">{coverage.label}</span>
      </p>
      <p className="mt-2 text-sub">{coverage.note}</p>
      {/*
        確認日と出典。確認日は <time> にして、機械にも日付だと分かるようにする。
        出典のリンクは、スマホで1行に入らないことが多いので、折り返してよい（[overflow-wrap:anywhere] は長い名前だけ折る）
      */}
      <p className="mt-1 text-xs text-sub [overflow-wrap:anywhere]">
        <time dateTime={coverage.checkedOn}>{formatCheckedOn(coverage.checkedOn)}</time>に確認。出典：
        {coverage.sources.map((src, i) => (
          <span key={src.url}>
            {i > 0 && "、"}
            <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-navy underline underline-offset-4 hover:no-underline">
              {src.title}
            </a>
          </span>
        ))}
        （新しいタブで開きます）
      </p>
    </div>
  );
}
