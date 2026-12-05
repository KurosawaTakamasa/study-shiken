/*
  ================================================================
  HeaderPlaceholder：ヘッダーが届くまで、ヘッダーと同じ高さの場所を取っておく部品（2026-11-29 SEO の点検）
  ================================================================
  ヘッダー（Header.tsx）は今の URL（usePathname）を読むので、layout.tsx で <Suspense> に入れています。
  Suspense の中身は、HTML の中ではページの本文（<main>）より後ろに置かれ、あとから小さなスクリプトで、上の正しい場所に移されます。
  そのため、スマホの回線のように HTML が少しずつ届くときは、
    1. まずヘッダーのない状態で本文が描かれ、
    2. あとからヘッダー（スマホで約 63px）が上に入って、本文全体が押し下げられる
  ことがありました。表示の途中で画面の中身がずれる量を CLS（Cumulative Layout Shift）といい、
  Google はページの使いやすさの目安の1つにしています（Lighthouse の Performance で、スマホの多くのページで 0.076 出ていた）。

  そこで、Suspense の fallback（中身が届くまで代わりに出すもの）に、ヘッダーと同じ色・同じ高さの帯を出します
  （色は Header と同じ site-header ＝ 紺から少し深い紺への帯。packages/ui/src/brand.css）。
  ヘッダーが届くと帯と入れ替わるので、本文は動きません。届いたあとの見た目は、今までと同じです。

  ■ 高さ（ヘッダーを手元のビルドで測った値。Header.tsx の中身を変えて高さが変わったら、ここも合わせる）
    画面の幅が 640px より狭い（スマホ）  … 65px（＋ iPhone の画面の切り欠きの分。Header と同じ pt-[env(safe-area-inset-top)]）
    640px 以上 1024px より狭い          … 112px（メニューが2段に折り返す）
    1024px 以上                         … 64px
    （2026-12-05 にロゴを入れてヘッダーの形を変えたとき、測り直した。それまでは 62.5px・112px・68px）
    box-content ＝ 高さ（h-…）に、上の余白（pt-…）を足した分を、帯の高さにする指定（Header と同じ足し方にするため）。

  ■ 解答画面（/exam/…）では出さない
    Header は解答画面では何も出しません（本番に近い画面にするため）。そこで、解答画面のページに付けた印（data-no-site-header）が
    あるときは、この帯を CSS で隠します（globals.css。:has() ＝「中に〜を含む要素」を選ぶ CSS の書き方）。

  aria-hidden ＝ 読み上げソフトに読ませない印（ただの色の帯で、意味がないため）。
*/

/** ヘッダーと同じ高さの帯（受け取る値はない） */
export function HeaderPlaceholder() {
  return (
    <div
      aria-hidden="true"
      data-header-placeholder
      className="site-header box-content h-[65px] max-sm:pt-[env(safe-area-inset-top)] sm:h-28 lg:h-16"
    />
  );
}
