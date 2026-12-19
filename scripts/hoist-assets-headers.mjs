/*
  ================================================================
  住所の頭（basePath）があるアプリの _headers を、置き場所のいちばん上に移す（2026-12-20。docs/spec/23-path-migration.md）
  ================================================================
  使い方（アプリのフォルダで、opennextjs-cloudflare build のあとに）：
    node ../../scripts/hoist-assets-headers.mjs

  ■ なぜ要るのか
    public/_headers は、Cloudflare Workers の静的なファイルの応答に付ける見出し（Cache-Control など）の決まりです。
    Cloudflare は、置き場所（.open-next/assets）の「いちばん上」の _headers しか読みません。
    ところが basePath（例："/clf"）があると、OpenNext は public の中身を .open-next/assets/clf/ の下に入れるので、
    _headers も .open-next/assets/clf/_headers になり、読まれなくなります（/_next/static/ の1年のキャッシュが効かなくなる）。
    そこで、下のフォルダの _headers を、道に頭を付けて（/_next/static/* → /clf/_next/static/*）いちばん上に移します。

  ■ 頭のないアプリ
    下のフォルダに _headers がないので、何もしません（何回動かしても同じ結果）。
*/

import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(process.cwd(), ".open-next", "assets");

/**
 * _headers の中の「道の行」（"/" で始まる行）に、頭を付ける。見出しの行（字下げした行）・説明の行（#）はそのまま。
 *
 * @param text _headers の中身
 * @param head 住所の頭（例："/clf"）
 * @returns 頭を付けた中身
 */
export function prefixHeaders(text, head) {
  return text
    .split("\n")
    .map((line) => (line.startsWith("/") ? `${head}${line}` : line))
    .join("\n");
}

if (!existsSync(ROOT)) {
  console.error(`${ROOT} がありません。先に opennextjs-cloudflare build を動かしてください`);
  process.exit(1);
}

const rootHeaders = join(ROOT, "_headers");
let merged = existsSync(rootHeaders) ? readFileSync(rootHeaders, "utf8") : "";
let moved = 0;
for (const name of readdirSync(ROOT)) {
  const dir = join(ROOT, name);
  const sub = join(dir, "_headers");
  if (!statSync(dir).isDirectory() || !existsSync(sub)) continue;
  merged += `${merged && !merged.endsWith("\n") ? "\n" : ""}${prefixHeaders(readFileSync(sub, "utf8"), `/${name}`)}`;
  rmSync(sub);
  moved++;
}
if (moved > 0) {
  writeFileSync(rootHeaders, merged);
  console.log(`_headers を ${moved} 個、置き場所のいちばん上に移しました`);
} else {
  console.log("移す _headers はありません（住所の頭のないアプリ）");
}
