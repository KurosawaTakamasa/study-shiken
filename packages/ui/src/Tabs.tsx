"use client";

/*
  ================================================================
  タブ（2026-12-01 UI の見直し。参考：過去問道場の「試験回を指定／分野を指定／模擬試験形式」のタブ）
  ================================================================
  1つのページの中で、いくつかの中身（パネル）を切り替えて見せる部品です。
  各アプリのトップの「出題の入口」（模擬試験・練習・1問ずつ）を、1つの場所で選べるようにするために使います。

  ■ 検索エンジンと、JavaScript が動かない環境のために
    すべてのパネルの中身を、最初から HTML に入れておきます（選んでいないパネルは hidden ＝ 見えないだけ）。
    こうすると、検索エンジンはどのパネルの中身も読めます。

  ■ キーボードと読み上げソフトのために（WAI-ARIA の「タブ」の決まり）
    WAI-ARIA ＝ 画面の部品の役割を、読み上げソフトなどに伝えるための HTML の属性の決まり。
      role="tablist" … タブの並び。role="tab" … 1つのタブ。role="tabpanel" … タブで切り替わる中身
      aria-selected … 選んでいるタブか。aria-controls・aria-labelledby … タブとパネルを結びつける
    キーボードでは、← → でタブを移り（その場で切り替わる）、Home・End で最初・最後のタブへ移ります。
    選んでいないタブは tabIndex={-1} にして、Tab キーでは「選んでいるタブ → パネルの中」と進むようにします。

  "use client" ＝ この部品はブラウザの側で動く（押したタブを覚える useState を使うため）。
*/

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/** タブ1つ分 */
export type TabItem = {
  /** タブの ID（URL の #… や、テストの目印にも使える。英数字） */
  id: string;
  /** タブに出す文字 */
  label: ReactNode;
  /** パネルの中身 */
  content: ReactNode;
};

/**
 * タブ。
 *
 * @param props.items タブとパネルの一覧（2つ以上）
 * @param props.label タブの並びの名前（読み上げソフトが読む。例：「出題の入口」）
 * @param props.initialId はじめに選んでおくタブの ID（省略時は最初のタブ）
 * @param props.className 外側の枠に足したいクラス
 */
export function Tabs({
  items,
  label,
  initialId,
  className = "",
}: {
  items: readonly TabItem[];
  label: string;
  initialId?: string;
  className?: string;
}) {
  // useState ＝ 部品の中で値を覚えておくしくみ。値が変わると、その部分だけ描き直される
  const [active, setActive] = useState(initialId ?? items[0]?.id);
  // useId ＝ ページの中で重ならない ID を作る（同じページにタブが2つあっても、ID がぶつからないように）
  const base = useId();
  // useRef ＝ 描き直しても変わらない入れ物。ここでは、キーボードで移ったタブにフォーカスを移すために、タブの要素を覚えておく
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  /** キーボードでタブを移る（← → Home End） */
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = items.length - 1;
    const next =
      e.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : e.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault(); // ページがスクロールしないように
    setActive(items[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className={className}>
      {/*
        タブの並び。下の線の上に、選んだタブだけ紺の太い線を重ねて「今ここ」を示す。
        スマホで入りきらないときは、横に動かして見る（overflow-x-auto）。
      */}
      <div role="tablist" aria-label={label} className="flex overflow-x-auto border-b border-line [scrollbar-width:none]">
        {items.map((item, i) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              data-tab={item.id}
              onClick={() => setActive(item.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={[
                // -mb-px ＝ 下の線（border-b）の上に、選んだタブの線を重ねる
                "-mb-px min-h-12 flex-1 shrink-0 border-b-[3px] px-4 py-2 font-bold whitespace-nowrap transition-colors sm:flex-none sm:px-6",
                "focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-sel",
                selected ? "border-navy text-navy" : "border-transparent text-sub hover:border-line hover:text-ink",
              ].join(" ")}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${base}-panel-${item.id}`}
          aria-labelledby={`${base}-tab-${item.id}`}
          hidden={item.id !== active}
          // パネルにも Tab キーで来られるようにする（中に押せるものがないパネルでも、読み上げで中身にたどり着けるように）
          tabIndex={0}
          data-tabpanel={item.id}
          className="pt-5 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-sel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
