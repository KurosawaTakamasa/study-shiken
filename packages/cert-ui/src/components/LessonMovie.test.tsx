/*
  動画解説の部品（packages/ui/src/LessonMovie.tsx）と、それを置いた解説の部品（AnswerSections）の描画テスト。
  packages/ui には .tsx のテストを動かす設定がないので、使う側の cert-ui に置いています
  （ExplanationView.test.tsx と同じく、CLF・G検定などのアプリのテストから一緒に動く）。
    1. 動画のない問題では、何も出ない
    2. 押すまで読み込まない指定（preload="none"）・操作のボタン・見出し・クレジットが付く
*/
import { LessonMovie } from "@study-shiken/ui/LessonMovie";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { AnswerSections } from "./ExplanationView";

const MOVIE = { src: "https://movie.example/clf/x.mp4", seconds: 121 };

/** 解説の部品を HTML の文字にする */
const sections = (movie?: typeof MOVIE) =>
  renderToStaticMarkup(
    <AnswerSections domainLabel="分野1" topic="題" answer={["A"]} selected={["A"]} correct expl={[{ t: "p", text: "解説の文" }]} choiceNotes={[]} movie={movie} />,
  );

it("動画のない問題では、何も出ない", () => {
  expect(renderToStaticMarkup(<LessonMovie />)).toBe("");
  expect(sections()).not.toMatch(/video|動画|VOICEVOX/);
});

it("動画のある問題では、見出し・動画・クレジットが出る。押すまで読み込まない", () => {
  const html = sections(MOVIE);
  expect(html).toContain("動画で解説（約2分）");
  expect(html).toContain("音声 VOICEVOX:四国めたん");
  const video = /<video[^>]*>/.exec(html)?.[0] ?? "";
  expect(video).toContain(`src="${MOVIE.src}"`);
  expect(video).toContain('preload="none"');
  expect(video).toMatch(/ controls/);
  expect(video).toMatch(/ playsInline/i);
  expect(video).not.toMatch(/autoplay/i);
  // 声が1つしかない問題では、切り替えを出さない
  expect(html).not.toContain("動画の声");
});

it("青山龍星の動画もある問題では、声の切り替えが出る。何も選んでいなければ四国めたん", () => {
  const html = renderToStaticMarkup(<LessonMovie movie={{ ...MOVIE, ryusei: { src: "https://movie.example/clf/y.mp4", seconds: 122 } }} />);
  expect(html).toMatch(/aria-pressed="true"[^>]*aria-label="四国めたん"/);
  expect(html).toMatch(/aria-pressed="false"[^>]*aria-label="青山龍星"/);
  expect(html).toContain(`src="${MOVIE.src}"`);
  expect(html).not.toContain("clf/y.mp4");
  expect(html).toContain("音声 VOICEVOX:四国めたん");
});
