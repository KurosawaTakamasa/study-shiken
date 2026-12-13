"use client";
/*
  ================================================================
  HomeExamEditor：ホームの「いま取り組んでいる試験」を選ぶ・並べかえる欄（2026-12-14 開発者の依頼）
  ================================================================
  開発者の依頼：「そこに表示するものを選べるようにしたい。配置もカードを動かすように変えたい」
  決めたこと（2026-12-14 開発者の回答）：試験ごとに選ぶ・アカウントに覚える・自作の動かし方＋「上へ・下へ」のボタン。

  ■ できること
    - 試験ごとに「ホームに出す」を付けたり外したりする（チェックボックス）
    - 行の左のつまみ（⠿）を、指やマウスでつかんで上下に動かす
    - 「上へ」「下へ」のボタンでも動かせる（キーボードや読み上げを使う人は、つかんで動かすことができないため）
    - 「保存する」で、アカウントに覚える（API の updatePortalHome）。「最近解いた順に戻す」で、覚えた並べ方を消す

  ■ つかんで動かすしくみ（Pointer Events。ライブラリは使わない）
    Pointer Events ＝ マウス・指・ペンの操作を、同じ書き方で受け取れるブラウザのしくみ。
      1. つまみを押す（pointerdown）  … その行を「つかんでいる」と覚え、setPointerCapture でポインタを、つまみに結びつける
                                       （指が行の外へ出ても、離すまで pointermove がつまみに届き続けるようにするため）
      2. 動かす（pointermove）         … 指の高さ（clientY）が、どの行の上にあるかを、各行の位置（getBoundingClientRect）から探し、
                                       つかんだ行をその位置へ入れかえる（動かしながら並びが変わるので、どこに入るかが見える）
      3. 離す（pointerup・pointercancel）… つかむのをやめる
    つまみには touch-action: none（Tailwind の touch-none）を付けます。付けないと、スマホで指を動かしたときに、
    ブラウザが「画面をスクロールする」と受け取ってしまい、行を動かせないためです。
*/

import { useRef, useState } from "react";

import type { PortalExamId } from "../../../../fe/shared/portal-overview";

import { buttonClass } from "@/components/ui/Button";

/** 欄に並べる試験1つ分 */
export type EditorItem = {
  exam: PortalExamId;
  /** 試験の名前（行に出す） */
  name: string;
  /** ホームに出すか */
  shown: boolean;
};

/**
 * 配列の from 番めを to 番めへ動かした、新しい配列を返す（元の配列は変えない）。
 *
 * @param list 元の配列
 * @param from 動かすものの番号
 * @param to 動かす先の番号
 */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  const [picked] = next.splice(from, 1);
  next.splice(to, 0, picked);
  return next;
}

/**
 * 選ぶ・並べかえる欄。
 *
 * @param props.initial 最初の並び（今ホームに出している順。出していない試験も含む）
 * @param props.saving 保存している途中か（ボタンを押せなくする）
 * @param props.error 保存できなかったときの文（なければ null）
 * @param props.onSave 「保存する」を押したとき（並び順と、出さない試験を渡す）
 * @param props.onReset 「最近解いた順に戻す」を押したとき
 * @param props.onCancel 「やめる」を押したとき
 */
export function HomeExamEditor({
  initial,
  saving,
  error,
  onSave,
  onReset,
  onCancel,
}: {
  initial: EditorItem[];
  saving: boolean;
  error: string | null;
  onSave: (order: PortalExamId[], hidden: PortalExamId[]) => void;
  onReset: () => void;
  onCancel: () => void;
}) {
  const [items, setItems] = useState(initial);
  // いまつかんでいる試験（つかんでいなければ null）。番号ではなく ID で覚える（動かすと番号が変わるため）
  const [dragging, setDragging] = useState<PortalExamId | null>(null);
  // 各行の <li>（指の高さが、どの行の上にあるかを調べるため）
  const rowRefs = useRef(new Map<PortalExamId, HTMLLIElement>());

  /** i 番めの行を、to 番めへ動かす */
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    setItems((prev) => moveItem(prev, from, to));
  };

  /** 指の高さ（clientY）が、どの行の上にあるか（行の上下の真ん中より上なら、その行の位置） */
  const indexAt = (clientY: number): number => {
    for (let i = 0; i < items.length; i++) {
      const el = rowRefs.current.get(items[i].exam);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (clientY < r.top + r.height / 2) return i;
    }
    return items.length - 1;
  };

  const shownCount = items.filter((i) => i.shown).length;

  return (
    <div data-testid="home-layout-editor">
      <p className="mb-3 text-sm text-sub">
        ホームに出す試験を選び、⠿ をつかんで上下に動かすと、並びを変えられます。「上へ」「下へ」のボタンでも動かせます。
      </p>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {items.map((item, i) => (
          <li
            key={item.exam}
            ref={(el) => {
              if (el) rowRefs.current.set(item.exam, el);
              else rowRefs.current.delete(item.exam);
            }}
            className={`flex items-center gap-2 p-2 transition-colors ${dragging === item.exam ? "bg-line/60" : ""}`}
            data-testid={`home-editor-row-${item.exam}`}
          >
            {/* つまみ（指・マウス用。キーボードでは「上へ」「下へ」を使うので、読み上げとタブの順からは外す） */}
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 cursor-grab touch-none place-items-center rounded-lg text-xl text-sub select-none hover:bg-line/60 active:cursor-grabbing"
              data-testid={`home-editor-grip-${item.exam}`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setDragging(item.exam);
              }}
              onPointerMove={(e) => {
                if (dragging !== item.exam) return;
                const from = items.findIndex((x) => x.exam === item.exam);
                move(from, indexAt(e.clientY));
              }}
              onPointerUp={() => setDragging(null)}
              onPointerCancel={() => setDragging(null)}
            >
              ⠿
            </span>
            <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-navy"
                checked={item.shown}
                onChange={(e) => setItems((prev) => prev.map((x) => (x.exam === item.exam ? { ...x, shown: e.target.checked } : x)))}
              />
              <span className={`leading-snug font-bold ${item.shown ? "text-ink" : "text-sub"}`}>{item.name}</span>
            </label>
            <span className="flex shrink-0 gap-1">
              <button
                type="button"
                className={buttonClass("secondary", "md", "px-3 text-sm")}
                aria-label={`${item.name}を上へ`}
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                上へ
              </button>
              <button
                type="button"
                className={buttonClass("secondary", "md", "px-3 text-sm")}
                aria-label={`${item.name}を下へ`}
                disabled={i === items.length - 1}
                onClick={() => move(i, i + 1)}
              >
                下へ
              </button>
            </span>
          </li>
        ))}
      </ul>
      {/* 1つも出さないと、ホームのこの段が空になるので、保存の前に知らせる */}
      {shownCount === 0 && <p className="mt-2 text-sm text-sub">1つも選んでいないので、ホームにはこの段が出なくなります。</p>}
      {error && (
        <p className="mt-2 text-sm font-bold text-ng" role="alert">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={buttonClass("primary", "md")}
          disabled={saving}
          onClick={() =>
            onSave(
              items.map((x) => x.exam),
              items.filter((x) => !x.shown).map((x) => x.exam),
            )
          }
        >
          {saving ? "保存しています…" : "保存する"}
        </button>
        <button type="button" className={buttonClass("secondary", "md")} disabled={saving} onClick={onCancel}>
          やめる
        </button>
        <button type="button" className="min-h-11 text-sm font-bold text-navy underline-offset-4 hover:underline disabled:opacity-50" disabled={saving} onClick={onReset}>
          最近解いた順に戻す
        </button>
      </div>
    </div>
  );
}
