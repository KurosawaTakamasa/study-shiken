"use client";

/*
  ================================================================
  1問ずつのモード：「未解答の問題の順番」の小さな選択（2026-12-06 開発者の依頼）
  ================================================================
  出し方が「おすすめ順」か「未解答の問題だけ」のときに、出し方のラジオボタンのすぐ下に出します。
    順番どおり … まだ解いていない問題を、問題の ID の順に出す（既定。今までの動き）
    ランダム   … まだ解いていない問題を、でたらめな順に出す
  ランダムにしても、並べかえるのは未解答の問題のまとまりの中だけです（おすすめ順の「→ 間違えた → 正解した」はそのまま）。
  並べかえの計算は、各アプリの純粋な関数（pickSingle・applySingleOrder）が受け持ち、この部品は「表示と操作」だけをします。

  すべてのサイト（基本情報・AWS AI・支援士・CLF・SAA・AIB・情報Ⅰ・生物）の1問ずつのモードで同じ見た目にするため、
  共通の部品にしました。選んだ値は、使う画面の側で覚えます（制御された部品。CheckTiles.tsx の説明を参照）。

  ■ 見た目
    丸い枠のラジオボタンを横に2つ並べます（スマホでも2つが1行に入る短い文字にしている）。
    枠全体が <label> なので、枠のどこを押しても選べます（指で押しやすい）。
    has-checked: ＝ 中のラジオボタンが選ばれているとき、has-focus-visible: ＝ キーボードで選んでいるときの見た目（Tailwind v4）。
    bg-white・bg-[#f3f6fb] は、暗い表示のときに packages/ui/src/mobile.css が暗い色に入れかえます。
*/

/**
 * 「未解答の問題の順番」の選択。
 *
 * @param props.shuffle 今の値（true ＝ ランダム、false ＝ 順番どおり）
 * @param props.onChange 選び直したときに、新しい値を受け取る関数
 * @param props.className 外側の余白など（使う画面で、ラジオボタンの並びに合わせて字下げする）
 */
export function UnansweredOrderChoice({
  shuffle,
  onChange,
  className = "",
}: {
  shuffle: boolean;
  onChange: (shuffle: boolean) => void;
  className?: string;
}) {
  const options = [
    { value: false, label: "順番どおり" },
    { value: true, label: "ランダム" },
  ];
  return (
    // fieldset と legend ＝ ラジオボタンのまとまりと、その名前（読み上げソフトが「未解答の問題の順番、グループ」と読む）
    <fieldset className={className} data-testid="single-shuffle">
      <legend className="mb-1.5 text-sm font-bold">未解答の問題の順番</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o.label}
            className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white px-3 text-sm hover:border-navy/40 has-checked:border-navy/60 has-checked:bg-[#f3f6fb] has-checked:font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sel"
          >
            {/* value は URL の ?shuffle= と同じ書き方（1 ＝ ランダム、0 ＝ 順番どおり） */}
            <input
              type="radio"
              name="single-shuffle"
              value={o.value ? "1" : "0"}
              checked={shuffle === o.value}
              onChange={() => onChange(o.value)}
              className="size-4 shrink-0 accent-navy"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
