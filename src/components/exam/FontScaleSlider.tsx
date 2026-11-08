/*
  ================================================================
  FontScaleSlider：文字の大きさのスライダー
  ================================================================
  問題文の文字の大きさを 80%〜150%（10% 刻み）で変えます（docs/spec/03-features.md 2-2）。
  保存は親の部品が行います（M1 は localStorage、M2 以降はログインユーザーの UserSettings にも）。
*/

import { FONT_SCALE_MAX, FONT_SCALE_MIN, FONT_SCALE_STEP } from "@/lib/guest-storage";

/**
 * 文字の大きさのスライダー。
 *
 * @param props.value 今の大きさ（%）
 * @param props.onChange 大きさを変えたときに呼ぶ関数（新しい大きさを渡す）
 */
export function FontScaleSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="whitespace-nowrap">文字 {value}%</span>
      {/* type="range" ＝ つまみを左右に動かして数を選ぶ入力欄 */}
      <input
        type="range"
        min={FONT_SCALE_MIN}
        max={FONT_SCALE_MAX}
        step={FONT_SCALE_STEP}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="文字の大きさ"
        className="w-24 accent-white"
      />
    </label>
  );
}
