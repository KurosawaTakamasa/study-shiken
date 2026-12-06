"use client";

/*
  ================================================================
  スクロールの追いかけ（今どのまとまりが見えているか）。2026-12-06 G-3（docs/spec/17-growth.md 3章）
  ================================================================
  ページの中の場所（見出しの id）のどれが「今見えているか」を、画面をどこまで下に動かしたか（スクロール）から決めます。
  もとは下のタブバー（BottomTabBar.tsx の ActiveTabBar）の中にあったものを取り出して、
  入口のトップの「分野の札の列」（apps/portal/src/components/home/CategoryChips.tsx）でも同じ決まりで使えるようにしました。
  決まりを1か所にしておくと、タブバーと札の列で「選ばれている場所」がずれません。

  ■ 決まり
    ids の順（ページの上から下の順）に見出しを見ていき、見出しの上の端が「線」（画面の上から line の割合。既定 4割）より
    上に来ているもののうち、いちばん後ろのものを「今見えている場所」とする。どれも線より下なら null。
    押して飛んだときも、指で動かしたときも、同じ決まりで決まる。

  ■ フック（hook）とは
    use で始まる関数で、React の部品の中で「状態（useState）」や「画面を描いたあとの処理（useEffect）」を使い回すためのもの。
*/

import { useEffect, useState } from "react";

/**
 * 今見えている場所を決める（純粋な関数。画面がなくても、テストで確かめられるように分けた）。
 *
 * @param ids 見出しの id（ページの上から下の順）
 * @param topOf id の見出しの、画面の上からの位置（px）を返す関数。見出しが見つからなければ null
 * @param line 線の位置（画面の上からの px）
 * @returns 線より上に来た、いちばん後ろの見出しの id。どれも来ていなければ null
 */
export function pickSection(ids: readonly string[], topOf: (id: string) => number | null, line: number): string | null {
  let current: string | null = null;
  for (const id of ids) {
    const top = topOf(id);
    if (top !== null && top <= line) current = id;
  }
  return current;
}

/**
 * 見出しの id のうち、今見えているものを返すフック。
 * スクロール・ページの中の移動（# の変化）・画面の大きさの変化のたびに決め直す。
 *
 * @param ids 見出しの id（ページの上から下の順）。空なら、いつも null
 * @param lineRatio 線の位置（画面の高さに対する割合。既定 0.4 ＝ 上から4割）
 * @returns 今見えている見出しの id（なければ null）
 */
export function useSectionSpy(ids: readonly string[], lineRatio = 0.4): string | null {
  const [section, setSection] = useState<string | null>(null);
  // 配列は描くたびに別の物になるので、中身を1つの文字にして、変わったときだけ決め直す（useEffect の依存に使う）
  const key = ids.join("\n");

  useEffect(() => {
    const list = key === "" ? [] : key.split("\n");
    // 見出しがなければ、何も見張らない（返す値は下の return で null にする）
    if (list.length === 0) return;
    /** 今見えている場所を決め直す */
    const update = () => {
      setSection(
        pickSection(
          list,
          (id) => document.getElementById(id)?.getBoundingClientRect().top ?? null,
          window.innerHeight * lineRatio,
        ),
      );
    };
    update();
    // passive ＝ スクロールを止めない受け取り手だとブラウザに伝え、動きをなめらかにする
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("hashchange", update);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("hashchange", update);
      window.removeEventListener("resize", update);
    };
  }, [key, lineRatio]);

  // 見出しがないときは、前に覚えた値が残っていても null を返す（effect の中で状態を消さずに済むように。
  // effect の中ですぐに状態を変えると、もう一度描き直しになるため、React の lint の決まり set-state-in-effect が止める）
  return key === "" ? null : section;
}
