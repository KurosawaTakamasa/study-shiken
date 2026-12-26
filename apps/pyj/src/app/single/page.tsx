/*
  1問ずつのモード（/single）。ログインした人だけが使える（ゲストにはログインの案内を出す。判定は API でも行う）。
  中身は共有の部品（packages/cert-ui/src/pages/Simple.tsx の SinglePageBody）。
*/

import { SinglePageBody } from "@study-shiken/cert-ui/pages/Simple";

import { POOL } from "@/lib/pool.server";
import { SITE } from "@/lib/site";

export const metadata = { title: "1問ずつ", robots: { index: false, follow: true } };

/** 1問ずつのモードのページ */
export default function SinglePage() {
  return <SinglePageBody site={SITE} pool={POOL} />;
}
