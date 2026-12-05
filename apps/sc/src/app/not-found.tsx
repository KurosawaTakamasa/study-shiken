/*
  ページが見つからないときの画面（404）。not-found.tsx は Next.js の決まった名前のファイルです。
  存在しない URL や、notFound() を呼んだとき（知らない回の ID など）に出ます。中身は共有の部品（NotFoundBody）。
*/

import type { Metadata } from "next";

import { NotFoundBody } from "@study-shiken/cert-ui/pages/Simple";

export const metadata: Metadata = { title: "ページが見つかりません" };

/** 404 の画面 */
export default function NotFound() {
  return <NotFoundBody />;
}
