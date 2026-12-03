/*
  マイページ（/mypage）。ログインした人の成績（API の操作 getCertMyStats が本人の分だけ返す）を出す。
  中身は共有の部品（packages/cert-ui/src/pages/Simple.tsx の MyPageBody）。利用者ごとの中身なので、検索に載せない。
*/

import { MyPageBody } from "@study-shiken/cert-ui/pages/Simple";

import { SETS } from "@/lib/sets";
import { SITE } from "@/lib/site";

export const metadata = { title: "マイページ", robots: { index: false, follow: false } };

/** マイページ */
export default function MyPage() {
  return <MyPageBody site={SITE} sets={SETS} />;
}
