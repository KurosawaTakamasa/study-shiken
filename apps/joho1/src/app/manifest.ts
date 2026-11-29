/*
  Web アプリ マニフェスト（/manifest.webmanifest）。共通テスト「情報Ⅰ」のアプリ（joho1.study-shiken.com）を PWA にするためのファイル（AWS AI のアプリと同じ作り）。
  PWA（Progressive Web App）＝ ホーム画面に追加して、アプリのように使える Web サイト。
  manifest.ts は Next.js の決まった名前のファイルで、ここで返した値が JSON になって /manifest.webmanifest で配られ、
  すべてのページの <head> に <link rel="manifest"> が自動で入ります
  （node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/01-metadata/manifest.md）。
  だれが見ても同じ中身なので、ビルドのときに1回だけ作られます。

  色・アイコン・表示のしかたはすべてのアプリで共通なので、packages/ui/src/pwa.ts の buildPwaManifest で作ります。
  ここでは、このアプリの名前と説明だけを渡します（名前は src/lib/brand.ts から読む）。
*/

import type { MetadataRoute } from "next";

import { buildPwaManifest } from "@study-shiken/ui/pwa";

import { APP_DESCRIPTION, APP_NAME, SHORT_NAME, SITE_NAME } from "@/lib/brand";

/** manifest の中身 */
export default function manifest(): MetadataRoute.Manifest {
  return buildPwaManifest({
    name: `${SITE_NAME}｜${APP_NAME}`,
    shortName: SHORT_NAME, // ホーム画面のアイコンの下に出る短い名前
    description: APP_DESCRIPTION,
  });
}
