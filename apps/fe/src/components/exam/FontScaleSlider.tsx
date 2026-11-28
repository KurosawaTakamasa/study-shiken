/*
  ================================================================
  FontScaleSlider：文字の大きさのスライダー
  ================================================================
  問題文の文字の大きさを 80%〜150%（10% 刻み）で変えます（docs/spec/03-features.md 2-2）。
  保存は親の部品が行います（src/lib/font-scale.ts の useFontScale。localStorage と、ログイン中ならサーバーにも）。

  本番の CBT でも、問題文の欄の上に「拡大・縮小」のスライダーがあります。
  type="range" の入力欄は、キーボードの ← → キーでも動かせます（マウスが使えない人も操作できる）。

  置く場所の背景に合わせて、色を2種類から選べます。
    dark  … 紺色の帯の上に置くとき（白い文字・白いつまみ）。1問ずつモード・結果画面はこちら
    light … 白い背景の上に置くとき（紺色の文字・紺色のつまみ）。解答画面の問題文の欄の上はこちら
*/

import { FONT_SCALE_MAX, FONT_SCALE_MIN, FONT_SCALE_STEP } from "@/lib/guest-storage";

/**
 * 文字の大きさのスライダー。
 *
 * @param props.value 今の大きさ（%）
 * @param props.onChange 大きさを変えたときに呼ぶ関数（新しい大きさを渡す）
 * @param props.tone 置く場所の背景（"dark"＝紺色の帯の上〈省略時〉、"light"＝白い背景の上）
 */
export function FontScaleSlider({
  value,
  onChange,
  tone = "dark",
}: {
  value: number;
  onChange: (v: number) => void;
  tone?: "dark" | "light";
}) {
  const light = tone === "light";
  return (
    <label className={`flex items-center gap-2 text-sm ${light ? "text-navy" : ""}`}>
      <span className="whitespace-nowrap">
        文字 <span className="inline-block w-10 text-right font-bold tabular-nums">{value}%</span>
      </span>
      {/* type="range" ＝ つまみを左右に動かして数を選ぶ入力欄 */}
      <input
        type="range"
        min={FONT_SCALE_MIN}
        max={FONT_SCALE_MAX}
        step={FONT_SCALE_STEP}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="文字の大きさ"
        // 背景が白いときは、幅を広めにして細かく動かしやすくする
        className={light ? "w-32 accent-navy sm:w-40" : "w-24 accent-white"}
      />
    </label>
  );
}
