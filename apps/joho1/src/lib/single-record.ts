/*
  ================================================================
  1問ずつの記録（この端末の localStorage）の、情報Ⅰのアプリでの設定
  ================================================================
  記録の形・読み書き・集計は、生物のアプリと共通のパッケージ packages/single-core にあります（2026-11-30）。
  ここでは、情報Ⅰのアプリで使うキーの名前を決めます。

  ■ 範囲（分野）の呼び名などは src/lib/single-areas.ts に分けた（2026-12-01）
    このファイルは端末の記録を読むフック（packages/single-core/src/store.ts。ブラウザでだけ動く）を読み込むので、
    サーバーの部品（トップのページなど）からは読み込めません。フックを使わない関数は single-areas.ts に置き、
    ここからは今までの import（"@/lib/single-record" の groupLabel など）がそのまま動くように、読み込み直して出す（再エクスポート）だけにします。

  ■ キーの名前
    回の記録（src/lib/guest-records.ts の "joho1.guest-records.v1"）にそろえて "joho1.single-record.v1" にします。
    末尾の v1 は保存の形の版です。形を変えたら v2 にします（古い形のデータを読み違えないように）。
    残すのは、問題の ID・正解したか・解いた日時だけです（個人情報は残さない。packages/single-core/src/record.ts）。
*/

import { createSingleStore } from "@study-shiken/single-core/store";

/** 1問ずつの記録の読み書きの道具（localStorage のキーは "joho1.single-record.v1"） */
export const singleStore = createSingleStore("joho1.single-record.v1");

// フックを使わない、範囲（分野）の道具の再エクスポート（上の説明のとおり、今までの import を動かし続けるため）
export { areasLabel, groupLabel, parseAreas, SINGLE_GROUPS } from "@/lib/single-areas";
