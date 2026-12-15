/*
  Web アプリ マニフェスト（src/app/manifest.ts）と Service Worker（public/sw.js）の単体テスト（PWA）。
  ホーム画面に追加できるための項目がそろっていること、アイコンの画像が public/ に本当にあること、
  sw.js がほかのアプリ（AWS AI）とまったく同じであること（sw.js の先頭の決まり）を確かめます。
*/
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

import manifest from "./manifest";

test("manifest：名前・起動のしかた・色・言語", () => {
  const m = manifest();
  expect(m.short_name).toBe("Python実践 模試");
  expect(m.name).toContain("スタディしけん");
  expect(m.start_url).toBe("/");
  expect(m.display).toBe("standalone");
  expect(m.lang).toBe("ja");
  expect(m.theme_color).toBe("#1f3a68");
});

test("manifest：192・512 のアイコンと maskable があり、画像が public/ にある", () => {
  const icons = manifest().icons ?? [];
  expect(icons.map((i) => i.sizes)).toEqual(expect.arrayContaining(["192x192", "512x512"]));
  expect(icons.some((i) => i.purpose === "maskable")).toBe(true);
  for (const icon of icons) expect(existsSync(fileURLToPath(new URL(`../../public${icon.src}`, import.meta.url))), icon.src).toBe(true);
});

test("public/sw.js が AWS AI のアプリと同じ中身", () => {
  const read = (app: string) => readFileSync(fileURLToPath(new URL(`../../../${app}/public/sw.js`, import.meta.url)), "utf8");
  expect(read("pyj")).toBe(read("aif"));
});
