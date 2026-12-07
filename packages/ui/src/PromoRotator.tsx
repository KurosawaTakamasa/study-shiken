"use client";
/*
  ================================================================
  PromoRotator：差し込む枠の候補から、開くたびに1つを選んで見せる（G-5。ブラウザで動く部分）
  ================================================================
  PromoSlot.tsx（サーバーで HTML を作る部品）が、候補のカードを全部作って children で渡します。
  この部品は、ブラウザで表示のあとに、乱数（promo/pick.ts の pickIndex）で1つを選び、それだけを見せます。

  ■ 画面がずれない（CLS が出ない）しくみ
    CLS（Cumulative Layout Shift）＝ 読み込みのあとに、中身が入って下の文がずれること。読んでいる場所を見失うので、避けます。
    候補のカードを全部、CSS グリッドの「同じ1マス」（col-start-1 row-start-1）に重ねて置きます。
    見せないカードは visibility: hidden（invisible）にするだけなので、場所は取ったまま。
    枠の高さは「いちばん高いカード」で最初から決まり、どれを選んでも、文字の大きさを変えても、高さが変わりません。

  ■ JavaScript が動かないとき・選ぶ前
    候補の先頭（promoCandidates の並びの1件め）を見せます。
    何も出さないと、高さだけ取った空白が残ってしまい、先頭を出せば、JavaScript がなくても「PR」の札と決まりの表示つきで読めるためです。
    選んだあとに先頭以外になると、同じ場所で中身だけが入れかわります（場所も高さも変わらない）。

  ■ 見せないカードは、読み上げもキーボードも届かないように
    invisible（visibility: hidden）の要素は、読み上げソフトにも読まれず、Tab キーでも選べません。
    念のため inert（中のリンクを押せなくする HTML の印）も付けます。
*/

import { Children, createContext, useEffect, useState, type ReactNode } from "react";

import { pickIndex } from "./promo/pick";

/**
 * 「このカードは今、見せているか」を、カードの中の部品に伝えるしくみ（2026-12-07）。
 * createContext ＝ 親から、間の部品を通さずに、奥の部品へ値を渡すしくみ。
 * 商品の画像（PromoImage.tsx）は、見せているカードのときだけ読み込みます（見えない候補の画像まで、Amazon から読まないように）。
 * この部品の外（1件だけを出すとき）では、既定の true（見せている）になります。
 */
export const PromoShownContext = createContext(true);

/**
 * 候補のカードを重ねて置き、1つだけ見せる。
 *
 * @param props.children 候補のカード（PromoSlot.tsx の PromoCard）
 */
export function PromoRotator({ children }: { children: ReactNode }) {
  // useState ＝ 部品の中で値を覚えるしくみ。最初は先頭（サーバーの HTML と同じ）にして、表示のずれ（hydration のくい違い）を防ぐ
  const [chosen, setChosen] = useState(0);
  const cards = Children.toArray(children);
  const count = cards.length;
  // useEffect ＝ 表示のあと（ブラウザの中だけ）で動く処理。ここで乱数を引くので、サーバーの HTML は、だれが見ても同じ
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 乱数はブラウザでだけ引く（サーバーと最初の表示を同じにするため）。開いたときに1回だけなので、描き直しも1度
    setChosen(Math.max(0, pickIndex(count)));
  }, [count]);

  return (
    /*
      grid-cols-1 ＝ 列を「minmax(0, 1fr)」の1本にする（幅は親の幅まで。中身に合わせて広がらない）。
      grid だけだと、列の幅が「中身のいちばん長い1行」に合わせて広がり、スマホの幅で画面の右へはみ出していた
      （2026-12-07 に見つけた。記事のページが 36〜79px ほど横に動いた）。
    */
    <div className="grid grid-cols-1" data-testid="promo-rotator">
      {cards.map((card, i) => (
        <div
          key={i}
          className={`col-start-1 row-start-1 ${i === chosen ? "" : "invisible"}`}
          aria-hidden={i === chosen ? undefined : true}
          inert={i === chosen ? undefined : true}
          data-promo-shown={i === chosen ? "true" : "false"}
        >
          <PromoShownContext.Provider value={i === chosen}>{card}</PromoShownContext.Provider>
        </div>
      ))}
    </div>
  );
}
