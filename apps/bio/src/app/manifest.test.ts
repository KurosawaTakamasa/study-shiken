/*
  Web アプリ マニフェスト（src/app/manifest.ts）の単体テスト（PWA）。高校生物 演習のアプリ。
  ホーム画面に追加できる（Chrome がインストールできると判断する）ための項目がそろっていること、
  manifest に書いたアイコンの画像が public/ に本当にあること、を確かめます。
  また、public/sw.js が AWS AI のアプリと同じ中身であることも確かめます（sw.js の先頭の決まり：すべてのアプリで同じものを置く）。
*/
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import manifest from "./manifest";

test("manifest：名前・起動のしかた・色・言語", () => {
  const m = manifest();
  expect(m.short_name).toBe("高校生物 演習");
  expect(m.name).toContain("スタディしけん");
  expect(m.start_url).toBe("/");
  expect(m.scope).toBe("/");
  expect(m.display).toBe("standalone");
  expect(m.lang).toBe("ja");
  expect(m.theme_color).toBe("#1f3a68");
});

test("manifest：192・512 のアイコンと maskable があり、画像が public/ にある", () => {
  const icons = manifest().icons ?? [];
  expect(icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
  for (const icon of icons) {
    const file = fileURLToPath(new URL(`../../public${icon.src}`, import.meta.url));
    expect(existsSync(file), icon.src).toBe(true);
  }
});

test("public/sw.js が AWS AI のアプリと同じ中身", () => {
  const read = (app: string) => readFileSync(fileURLToPath(new URL(`../../../${app}/public/sw.js`, import.meta.url)), "utf8");
  expect(read("bio")).toBe(read("aif"));
});
