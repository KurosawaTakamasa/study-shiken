"use client";

/*
  ================================================================
  チェックの枠を並べて、いくつでも選べる部品（2026-12-01 UI の見直し）
  ================================================================
  参考：過去問道場の「分野を選択」（チェックの付いた枠が並び、各分野の問題数が小さく出て、
  「全項目チェック ON／OFF」でまとめて選べる）。見た目はこのサイトに合わせています。
  1問ずつモードで、出題する分野（や難易度）を、いくつでも組み合わせて選ぶために使います。

  ■ しくみ
    中身は、ふつうの <input type="checkbox"> と <label> です。
    枠全体が <label> なので、枠のどこを押してもチェックが切り替わります（スマホで押しやすい）。
    チェックの枠は <fieldset> と <legend> で囲み、読み上げソフトが「分野、グループ」と、まとまりの名前を読むようにします。

  ■ 選んだ値は、この部品の外（使う画面）で覚えます（selected と onChange）。
    この部品は「表示と操作」だけを受け持ち、何を選んだかを画面の側で URL や記録に使えるようにするためです。
    （このような、値を外から渡してもらう部品を「制御された部品（controlled component）」と呼びます）
*/

import type { ReactNode } from "react";

/** 選べるもの1つ分 */
export type CheckTileOption<V extends string | number> = {
  /** 値（分野の ID など） */
  value: V;
  /** 枠に出す名前 */
  label: ReactNode;
  /** 問題数など、名前の横に小さく出す数（省略できる） */
  count?: number;
  /** 名前の下に小さく出す説明（省略できる） */
  note?: ReactNode;
};

/**
 * チェックの枠の並び。
 *
 * @param props.legend まとまりの名前（例：「分野」）
 * @param props.options 選べるものの一覧
 * @param props.selected 今選んでいる値の一覧
 * @param props.onChange 選び方が変わったときに、新しい「選んでいる値の一覧」を受け取る関数
 * @param props.columns PC の幅での列の数（2 か 3。省略時は 2）。スマホの幅では1列
 * @param props.countUnit 数の単位（省略時は「問」）
 * @param props.name テストの目印（data-check-tiles）
 */
export function CheckTiles<V extends string | number>({
  legend,
  options,
  selected,
  onChange,
  columns = 2,
  countUnit = "問",
  name,
}: {
  legend: ReactNode;
  options: readonly CheckTileOption<V>[];
  selected: readonly V[];
  onChange: (next: V[]) => void;
  columns?: 2 | 3;
  countUnit?: string;
  name?: string;
}) {
  const allSelected = options.every((o) => selected.includes(o.value));
  const noneSelected = options.every((o) => !selected.includes(o.value));

  /** 1つの枠のチェックを切り替える（並びの順は、options の順にそろえる） */
  function toggle(value: V) {
    const set = new Set(selected);
    if (set.has(value)) set.delete(value);
    else set.add(value);
    onChange(options.map((o) => o.value).filter((v) => set.has(v)));
  }

  const smallButton =
    "min-h-9 rounded-full border border-line bg-white px-3 text-sm font-bold whitespace-nowrap text-navy hover:border-navy/60 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel";

  return (
    <fieldset data-check-tiles={name}>
      {/*
        legend は fieldset のいちばん最初の子でないと、まとまりの名前として読まれないので、外の div に入れない。
        スマホ（狭い画面）：見出しを1行めに置き、「すべて選ぶ・外す」はその下の行にする。
          見出しが長い（例：「アルゴリズム・プログラミング」）と、同じ行ではボタンに隠れてしまったため（2026-12-01 に開発者が見つけた）。
        sm 以上（広い画面）：sm:float-left で左に寄せ、右のボタンと同じ行に並べる（legend は flex の中に入れられないため）。
      */}
      <legend className="mb-2 w-full font-bold sm:float-left sm:mt-1.5 sm:w-auto">{legend}</legend>
      <div className="mb-2 flex flex-wrap items-center justify-start gap-2 sm:justify-end">
        {/* まとめて選ぶ・外すボタン（過去問道場の「全項目チェック ON／OFF」にあたる） */}
        <div className="flex gap-2">
          <button type="button" className={smallButton} disabled={allSelected} onClick={() => onChange(options.map((o) => o.value))}>
            すべて選ぶ
          </button>
          <button type="button" className={smallButton} disabled={noneSelected} onClick={() => onChange([])}>
            すべて外す
          </button>
        </div>
      </div>
      <div className={`grid clear-both grid-cols-1 gap-2 ${columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {options.map((o) => {
          const checked = selected.includes(o.value);
          return (
            <label
              key={String(o.value)}
              // has-[:focus-visible] ＝ 中のチェックボックスをキーボードで選んだときに、枠全体に印を出す
              className={[
                "flex min-h-12 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 transition-colors",
                "has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sel",
                checked ? "border-navy/60 bg-[#f3f6fb]" : "border-line bg-white hover:border-navy/40",
              ].join(" ")}
            >
              {/* accent-navy ＝ チェックの色をサイトの紺にする。size-5 ＝ 押しやすい大きさ */}
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-navy" checked={checked} onChange={() => toggle(o.value)} />
              <span className="min-w-0 flex-1 leading-snug">
                <span className="font-bold">{o.label}</span>
                {o.count !== undefined && (
                  <span className="ml-2 inline-block rounded-full bg-bg px-2 text-xs leading-5 text-sub">
                    {o.count}
                    {countUnit}
                  </span>
                )}
                {o.note && <span className="mt-0.5 block text-xs text-sub">{o.note}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
