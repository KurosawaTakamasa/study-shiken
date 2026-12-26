/*
  1問ずつのモード（/single）。ログインした人だけが使える（ゲストにはログインの案内を出す。判定は API でも行う）。
  中身は共有の部品（packages/cert-ui/src/pages/Simple.tsx の SinglePageBody）。
  2026-12-06：解説の中の用語を、用語集（/glossary/<slug>）へのリンクにする（GlossaryLinksProvider。packages/cert-ui の GlossaryLinks.tsx）。
*/

import { GlossaryLinksProvider } from "@study-shiken/cert-ui/components/GlossaryLinks";
import { SinglePageBody } from "@study-shiken/cert-ui/pages/Simple";

import { GLOSSARY_LINKS } from "@/lib/glossary-links";
import { POOL } from "@/lib/pool.server";
import { SITE } from "@/lib/site";

export const metadata = { title: "1問ずつ", robots: { index: false, follow: true } };

/** 1問ずつのモードのページ */
export default function SinglePage() {
  return (
    // 解説の中の用語を用語集へのリンクにする。答えた結果はこの画面の中にだけあるので、新しいタブで開く（sets/[setId]/page.tsx と同じ理由）
    <GlossaryLinksProvider links={GLOSSARY_LINKS} newTab>
      <SinglePageBody site={SITE} pool={POOL} />
    </GlossaryLinksProvider>
  );
}
