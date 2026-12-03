/*
  ================================================================
  CodeBlockView：コードのかたまり（JSON のポリシー・CloudFormation の一部など）を等幅で出す部品
  ================================================================
  SAA の読み取りの問題（IAM ポリシー・バケットポリシーの JSON など）に使います（docs/spec/13-aws-clf-saa.md 5-5。開発者の決定 Q9）。
  問題文と選択肢の間（解答画面・結果・1問ずつ）と、解説の中（ExplanationView の code の部品）に出します。

  ■ 見た目の決まり
    - 等幅の文字（font-mono）… JSON の字下げ（入れ子の深さ）が、そろって見えるように
    - 折り返さない（whitespace-pre）＋ 横にスクロール（overflow-x-auto）… スマホで折り返すと、行の形が崩れて読めなくなるため。
      はみ出した分は、かたまりの中だけを横に動かして読む（ページ全体は横にずれない）
    - tabIndex={0} … キーボードでもかたまりに移って、矢印キーで横に動かせるようにする（はみ出したときに読めるように）

  ■ 安全のために
    中身は React に文字として渡すだけで、HTML として流し込みません（dangerouslySetInnerHTML は使わない。CLAUDE.md のルール7の考え方）。
    React は文字の中の「<」などを、そのまま文字として出すので、中身に HTML のような文字があっても、画面の部品にはなりません。
    コードは問題文の一部で、正解ではないので、ブラウザに送ってよいものです。
*/

import type { CodeBlock } from "@study-shiken/cert-core/types";

/**
 * コードのかたまりを出す。
 *
 * @param props.code コードのかたまり（言語・中身・説明）
 * @param props.className 外側に足す class（余白など）
 */
export function CodeBlockView({ code, className = "" }: { code: CodeBlock; className?: string }) {
  // 読み上げソフト向けの名前（説明があれば説明、なければ言語の名前）
  const label = code.caption ?? `${code.lang.toUpperCase()} のコード`;
  return (
    <figure className={`min-w-0 ${className}`} data-testid="code-block">
      {code.caption && <figcaption className="mb-1 text-xs font-bold text-sub">{code.caption}</figcaption>}
      <pre
        tabIndex={0}
        aria-label={label}
        className="max-w-full overflow-x-auto rounded-md border border-line bg-slate-50 p-3 font-mono text-[13px] leading-relaxed whitespace-pre text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      >
        <code>{code.text}</code>
      </pre>
    </figure>
  );
}
