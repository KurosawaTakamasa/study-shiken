/*
  Web アプリ マニフェスト（src/app/manifest.ts）の単体テスト（PWA。2026-11-29）。入口のサイト。
  ホーム画面に追加できる（Chrome がインストールできると判断する）ための項目がそろっていること、
  manifest に書いたアイコンの画像が public/ に本当にあること、を確かめます。
  画像がないと、manifest はあってもインストールできなくなるためです。
*/
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import manifest from "./manifest";

test("manifest：名前・起動のしかた・色・言語", () => {
  const m = manifest();
  expect(m.short_name).toBe("スタディしけん");
  expect(m.name).toContain("スタディしけん");
  expect(m.start_url).toBe("/");
  expect(m.scope).toBe("/");
  expect(m.display).toBe("standalone");
  expect(m.lang).toBe("ja");
  expect(m.theme_color).toBe("#1f3a68");
  expect(m.background_color).toMatch(/^#[0-9a-f]{6}$/);
});

test("manifest：192・512 のアイコンと maskable があり、画像が public/ にある", () => {
  const icons = manifest().icons ?? [];
  expect(icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
  for (const icon of icons) {
    // "/pwa-icon-192.png" → public/pwa-icon-192.png（このファイルは src/app/ にあるので、2つ上が アプリのフォルダ）
    const file = fileURLToPath(new URL(`../../public${icon.src}`, import.meta.url));
    expect(existsSync(file), icon.src).toBe(true);
  }
});

/*
  public/sw.js は、3つのアプリにまったく同じものを置く決まりです（sw.js の先頭の説明）。
  1つだけ直して、ほかを直し忘れると、サイトによってキャッシュのしかたが変わってしまうので、ここで確かめます。
*/
test("3つのアプリの public/sw.js が同じ中身", () => {
  const read = (name: string) => readFileSync(fileURLToPath(new URL(`../../../${name}/public/sw.js`, import.meta.url)), "utf8");
  const portal = read("portal");
  expect(read("fe")).toBe(portal);
  expect(read("aif")).toBe(portal);
  // キャッシュの名前に版が入っていること（古いキャッシュを消すしくみの前提）
  expect(portal).toMatch(/const CACHE_VERSION = "v\d+";/);
});
