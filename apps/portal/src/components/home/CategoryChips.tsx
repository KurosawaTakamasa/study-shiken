"use client";

/*
  ================================================================
  上に貼りつく分野の札の列（2026-12-06 G-3。docs/spec/17-growth.md 1章の決定1・3章）
  ================================================================
  トップの「目的から選ぶ」の下に、分野の札（IT 国家試験｜AWS｜共通テスト …）を1列に並べます。
  ページを下へ動かしても、札の列は画面の上に貼りついて残り（position: sticky）、押すとその分野の見出しへなめらかに移ります。
  今見えている分野の札は、選ばれた形（紺の面に白い文字）になり、aria-current でも読み上げソフトに伝えます（色だけで伝えない）。

  ■ ほかの分野を隠すタブにしない理由（開発者の決定 2026-12-06）
    札はページの中の移動（#cat-<id> へのリンク）だけで、分野の中身はいつも全部 HTML にあり、全部見えています。
    タブの切り替えにすると、選んでいない分野の試験や記事が隠れて、検索エンジンにも、スクロールして探す人にも見えなくなるためです。

  ■ 貼りつく位置（top）
    サイトのヘッダー（紺の帯）は貼りつかず、ページと一緒に上へ流れていきます。そのため札の列は、画面のいちばん上（top: 0）に貼りつけます。
    ホーム画面から開いたとき（PWA）の、iPhone の上の帯（時計や電池）の分は env(safe-area-inset-top) だけ下げます
    （statusBarStyle が "default" なので、ふだんは 0）。
    貼りつくのは、包む箱（page.tsx の home-categories ＝ 分野のまとまりの全部）の中だけなので、
    下の「特長」「よくある質問」「お知らせ」まで来ると、札の列も一緒に上へ流れていきます。

  ■ なめらかに移る
    src/app/globals.css の scroll-behavior: smooth（このページのときだけ）で、ブラウザが自分で動かします（JavaScript は使わない）。
    「動きを減らす」設定（prefers-reduced-motion: reduce）の人には、なめらかにせず、すぐに移ります。

  ■ 今見えている分野の決め方
    下のタブバー（packages/ui/src/BottomTabBar.tsx）と同じ決まり（packages/ui/src/use-section-spy.ts）：
    分野の見出しが、画面の上から4割の線より上に来たら、その分野が見えているとみなす。
    最後の分野を過ぎて「特長」の見出し（endId）が線より上に来たら、どの札も選ばない。

  "use client" ＝ スクロールの位置は、見ている人のブラウザでしか分からないため。
  サーバーで作る HTML（全員共通）には、どの札も選ばれていない形が入り、リンクはすべて HTML にあります。
*/

import { useEffect, useMemo, useRef } from "react";

import { useSectionSpy } from "@study-shiken/ui/use-section-spy";

/** 札1枚 */
export type CategoryChip = {
  /** 分野の id（テストの目印 goal-<id> に使う） */
  id: string;
  /** 札の文字（分野の短い名前） */
  label: string;
  /** 移動先の見出しの id（cat-<id>） */
  anchor: string;
};

/**
 * 上に貼りつく分野の札の列。
 *
 * @param props.chips 札（分野の並びの順）
 * @param props.endId 最後の分野のあとに来る見出しの id。そこまで来たら、どの札も選ばない
 */
export function CategoryChips({ chips, endId }: { chips: CategoryChip[]; endId: string }) {
  // 見出しの id（ページの上から下の順）。最後に endId を足して、「分野を過ぎた」ことが分かるようにする
  const ids = useMemo(() => [...chips.map((c) => c.anchor), endId], [chips, endId]);
  const current = useSectionSpy(ids);
  const rowRef = useRef<HTMLUListElement>(null);

  // 選ばれた札が、横に流れる列の外（スマホで札が入りきらないとき）にあれば、列の中だけを横に動かして見せる。
  // scrollIntoView を使わないのは、ページ全体まで縦に動いてしまうことがあるため
  useEffect(() => {
    const row = rowRef.current;
    if (!row || current === null) return;
    const chip = row.querySelector<HTMLElement>(`[data-anchor="${current}"]`);
    if (!chip) return;
    const left = chip.offsetLeft - row.offsetLeft;
    if (left < row.scrollLeft || left + chip.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollTo({ left: Math.max(0, left - 16) });
    }
  }, [current]);

  return (
    <nav
      aria-label="分野へ移る"
      data-testid="category-chips"
      // sticky ＝ 画面の上に貼りつく（位置は上の説明の「貼りつく位置」）。z-30 ＝ カードより上、スマホのメニュー（z-40）とタブバー（z-40）より下。
      // 背景はすりガラス（後ろが少し透けてぼやける）。対応していないブラウザでは、ほとんど透けない背景の色のまま。
      // -mx-4 px-4 ＝ スマホでは、画面の端まで帯を広げる（main の左右の余白 px-4 の分だけ外へ）
      className="sticky top-[env(safe-area-inset-top)] z-30 -mx-4 mb-6 border-b border-line bg-bg/90 px-4 py-1 backdrop-blur-md"
    >
      {/*
        札が画面の幅に入りきらないときは、札の列の中だけ横に動かせる（ページは横にはみ出さない）。
        [scrollbar-width:none] ＝ 横のスクロールバーを出さない（指でずらせば動く。札が切れて見えるので、続きがあると分かる）
        py-1 px-1 ＝ 横に動かせる箱は、はみ出した部分を切り取るので、キーボードで選んだときの枠（札の外側 2px）が切れないよう、内側をあける
      */}
      <ul ref={rowRef} className="flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
        {chips.map((c) => {
          const active = current === c.anchor;
          return (
            <li key={c.id} className="shrink-0">
              <a
                href={`#${c.anchor}`}
                data-anchor={c.anchor}
                data-testid={`goal-${c.id}`}
                // aria-current="location" ＝ 「ページの中の、今いる場所」を指すリンクだと読み上げソフトに伝える（下のタブバーと同じ）
                aria-current={active ? "location" : undefined}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 text-sm font-bold whitespace-nowrap text-ink transition-colors hover:bg-bg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel aria-[current]:border-navy aria-[current]:bg-navy aria-[current]:text-white"
              >
                {c.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
