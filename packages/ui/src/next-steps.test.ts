/*
  「次のステップ」の部品（NextSteps.tsx。G-4）のテスト。
  部品を react-dom/server の renderToStaticMarkup（部品を、ブラウザなしで HTML の文字に変える関数）で HTML にして、
    1. 空なら何も出さない（見出しも出さない）
    2. 今いるサイトの中のリンクは道（/sets/...）に、ほかのサイトは完全な URL のままにする
    3. 種類（ほかの試験・練習・記事）を文字の札でも出す（サムネイルは読み上げないため）
  を確かめます。JSX を使わず createElement で組むのは、このファイルを .ts のままにして、
  ほかのアプリ（apps/aif の vitest.config.ts）の「packages/ui の *.test.ts」の対象に入れるためです。
*/
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { recommendNext } from "@study-shiken/roadmap/recommend";

import { localizeHref, NextSteps } from "./NextSteps";

describe("NextSteps", () => {
  it("空なら何も出さない", () => {
    expect(renderToStaticMarkup(createElement(NextSteps, { steps: [] }))).toBe("");
  });

  it("CLF の結果（目安に届いた）：SAA へは完全な URL、CLF の中は道。種類の札と理由も出る", () => {
    const steps = recommendNext({ where: "result", exam: "clf", passed: true });
    const html = renderToStaticMarkup(createElement(NextSteps, { steps, currentExam: "clf" }));
    expect(html).toContain("次のステップ");
    expect(html).toContain('href="https://saa.study-shiken.com"');
    expect(html).toContain("ほかの試験");
    expect(html).toContain(steps[0].reason);
    expect(html.match(/data-testid="roadmap-next-card"/g)).toHaveLength(steps.length);
  });

  it("localizeHref：今いるサイトの URL で始まるものだけ道に直す", () => {
    expect(localizeHref("https://clf.study-shiken.com/sets/clf-p1-01", "clf")).toBe("/sets/clf-p1-01");
    expect(localizeHref("https://saa.study-shiken.com/sets/saa-p1-01", "clf")).toBe("https://saa.study-shiken.com/sets/saa-p1-01");
    expect(localizeHref("https://clf.study-shiken.com/sets/clf-p1-01")).toBe("https://clf.study-shiken.com/sets/clf-p1-01");
    // 試験のサイトのトップ（末尾に / がない）は、ほかのサイトの入口として、そのまま
    expect(localizeHref("https://saa.study-shiken.com", "clf")).toBe("https://saa.study-shiken.com");
  });
});
