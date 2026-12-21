/*
  view-mode.css の「写し」が、全アプリの globals.css で、もとと同じになっているかを確かめるテスト（2026-12-06）。
  写しが古いままだと、アプリによって「スマートフォン｜PC」の切り替えが効かなくなるため。
  違っていたら、リポジトリのいちばん上で node packages/ui/scripts/sync-view-mode.mjs を動かす。
*/
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(__dirname, "../../..");
const START = "/* ==== view-mode.css の写しの始まり";
const END = "/* ==== view-mode.css の写しの終わり ==== */";

/** 写しの始まりから終わりまでを取り出す（なければ null） */
function block(text: string): string | null {
  const i = text.indexOf(START);
  const j = text.indexOf(END);
  return i < 0 || j < 0 ? null : text.slice(i, j + END.length);
}

describe("view-mode.css の写し", () => {
  const source = block(readFileSync(join(ROOT, "packages/ui/src/view-mode.css"), "utf8"));
  for (const app of ["portal", "fe", "aif", "clf", "saa", "aib", "sc", "gk", "pyj", "dva", "joho1", "bio"]) {
    it(`${app} の globals.css の写しが、もとと同じ`, () => {
      expect(source).not.toBeNull();
      expect(block(readFileSync(join(ROOT, "apps", app, "src/app/globals.css"), "utf8"))).toBe(source);
    });
  }
});
