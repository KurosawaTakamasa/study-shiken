/*
  Web アプリ マニフェスト（/manifest.webmanifest。PWA）。ホーム画面に追加したときの名前・アイコン・色を決めるファイル。
  中身の組み立ては、すべてのサイトで共通の部品（packages/ui/src/pwa.ts の buildPwaManifest）です。
*/

import type { MetadataRoute } from "next";

import { buildPwaManifest } from "@study-shiken/ui/pwa";
import { SITE_NAME } from "@study-shiken/cert-ui/site";

import { SITE } from "@/lib/site";

/** manifest の中身 */
export default function manifest(): MetadataRoute.Manifest {
  return buildPwaManifest({ name: `${SITE_NAME}｜${SITE.appName}`, shortName: SITE.shortName, description: SITE.description });
}
