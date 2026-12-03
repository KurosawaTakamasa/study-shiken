/*
  ================================================================
  JsonLd：検索エンジン向けの「構造化データ」をページに入れる部品（AWS AI のアプリ apps/aif/src/components/JsonLd.tsx の写し。2026-12-03 の AWS-9 で SAA にも）
  ================================================================
  構造化データ（JSON-LD）＝ 「このページは何のサイトか」を、検索エンジンが読みやすい決まった形
  （schema.org という共通の語彙）で書いたもの。画面には何も表示されません。
  Google はこれを読んで、検索結果にサイトの名前を正しく出すなどに使います。

  ■ dangerouslySetInnerHTML を使う理由と、安全にしている点
    <script> の中身は、React にふつうに渡すと文字が置き換えられて JSON として読めなくなるので、
    Next.js の公式ガイド（node_modules/next/dist/docs/01-app/02-guides/json-ld.md）と同じく、
    dangerouslySetInnerHTML（文字をそのまま HTML に入れる書き方）を使います。
    ここに入れるのは、このサイトのコードに書いた決まった値だけです。利用者が入力した文字は入れません
    （CLAUDE.md の「絶対に守るルール」7）。さらに念のため、「<」を < に置き換えて、
    中身に </script> のような文字があっても、<script> の外に出られないようにしています。
*/

/**
 * 構造化データを <script type="application/ld+json"> として出す。
 *
 * @param props.data schema.org の形のオブジェクト（このサイトのコードに書いた値だけを渡すこと）
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
