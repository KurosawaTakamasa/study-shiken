/*
  ボタンとリンクボタン（実体は packages/ui/src/Button.tsx）
  2026-11-28（MX-4）：ほかのアプリと同じ部品を使うので、実体を packages/ui（パッケージ名 @study-shiken/ui）にまとめた。
  このファイルは、今までどおり "@/components/ui/Button" で読み込めるように、実体をそのまま読み込み直す（再エクスポート）だけ。
  見た目や動きを直すときは、packages/ui の方を直す（すべてのアプリにそろって効く）。
*/
export * from "@study-shiken/ui/Button";
