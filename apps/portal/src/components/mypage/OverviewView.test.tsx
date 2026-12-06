/*
  入口のマイページの中身（src/components/mypage/OverviewView.tsx）の描画テスト（2026-12-05 の組み直し）。
  ログインした画面は、手元ではテスト用の利用者と API がないと見られないので、サンプルのデータを渡して
  HTML の文字にし（react-dom/server の renderToStaticMarkup ＝ 部品を、ブラウザなしで HTML の文字に変える関数）、
  大事な中身が出ているかを確かめます。
    1. 今日のまとめ（連続・最長・今日）が出る
    2. 試験の行が「最近解いた順」に並び、開いた中（details）に、くわしい数字・苦手な分野・次にやること（最大3つ）がある
    3. まだ解いていない試験が「ほかの試験も始めてみる」に出る
    4. 何も解いていなければ、試験を選ぶ案内が出る
    5. 次のステップ（G-4）：いちばん最近解いた試験から先の道（AWS AI → SAA など）が出る。何も解いていなければ出ない
*/
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { PortalOverview } from "../../../../fe/shared/portal-overview";

import { OverviewView } from "./OverviewView";

const NOW = new Date("2026-12-05T01:00:00Z"); // 日本の時刻で 2026-12-05 の朝10時

const SAMPLE: PortalOverview = {
  streak: { current: 4, longest: 9, studiedToday: false },
  exams: [
    {
      exam: "fe",
      answeredCount: 85,
      attemptCount: 6,
      lastStudiedAt: "2026-11-28T12:00:00.000Z",
      recentRate: 58,
      pass: { unit: "点", value: 550, target: 600 },
      weak: { label: "整列（ソート）", rate: 33 },
      next: [
        { label: "模擬試験 第3回を解く", href: "https://fe.study-shiken.com/mock/3" },
        { label: "2つめ", href: "https://fe.study-shiken.com/2" },
        { label: "3つめ", href: "https://fe.study-shiken.com/3" },
        { label: "4つめ（出さない）", href: "https://fe.study-shiken.com/4" },
      ],
    },
    {
      exam: "aif",
      answeredCount: 140,
      attemptCount: 3,
      lastStudiedAt: "2026-12-05T00:00:00.000Z",
      recentRate: 74,
      pass: { unit: "%", value: 75, target: 70 },
      weak: null,
      next: [],
    },
  ],
};

describe("OverviewView", () => {
  const html = renderToStaticMarkup(<OverviewView overview={SAMPLE} now={NOW} />);

  it("今日のまとめに、連続・最長・今日の勉強が出る", () => {
    expect(html).toContain("今日のまとめ");
    expect(html).toMatch(/data-testid="streak-current".*>4<.*日/);
    expect(html).toMatch(/data-testid="streak-longest".*>9<.*日/);
    expect(html).toContain("今日はまだ解いていません");
  });

  it("試験の行は最近解いた順（AWS AI が先）で、短い日付と合格の目安までの進みが出る", () => {
    expect(html.indexOf('data-testid="exam-card-aif"')).toBeLessThan(html.indexOf('data-testid="exam-card-fe"'));
    expect(html).toContain("今日"); // AWS AI は今日解いた
    expect(html).toContain("11月28日"); // 基本情報は1週間より前なので日付
    expect(html).toContain("目安以上");
    expect(html).toContain("あと50点");
  });

  it("開いた中に、くわしい数字・苦手な分野・次にやること（最大3つ）・各試験のマイページへのリンク", () => {
    expect(html).toContain("<details");
    expect(html).toContain("2026年11月28日");
    expect(html).toContain("整列（ソート）（正答率 <span");
    expect(html).toContain("3つめ");
    expect(html).not.toContain("4つめ（出さない）");
    expect(html).toContain('href="https://fe.study-shiken.com/mypage"');
    // 次にやることがない試験（AWS AI）は、「続きを解く」がその試験のサイトの入口へ
    expect(html).toContain('href="https://aif.study-shiken.com"');
  });

  it("まだ解いていない試験と、登録なしで使う試験の一文", () => {
    expect(html).toContain("ほかの試験も始めてみる");
    expect(html).toContain("情報処理安全確保支援士 科目A-2");
    expect(html).toContain("登録なしで使うサイト");
  });

  it("次のステップ：いちばん最近解いた試験（AWS AI）から先の試験を、PC とスマホの両方の形に出す", () => {
    expect(html).toContain('data-testid="portal-roadmap"');
    expect(html).toContain('data-testid="portal-roadmap-m"');
    expect(html).toContain("いちばん最近解いたAWS AIから、次に進む道です。");
    // AWS AI の次は SAA（step-up の道）。入口は試験のサイトではないので、リンクは完全な URL のまま
    expect(html).toContain('href="https://saa.study-shiken.com"');
    expect(html).toContain("ほかの試験");
  });

  it("何も解いていなければ、試験を選ぶ案内を出し、試験の行は出さない", () => {
    const empty = renderToStaticMarkup(<OverviewView overview={{ streak: null, exams: [] }} now={NOW} />);
    expect(empty).toContain('data-testid="no-exams"');
    expect(empty).toContain("まだ記録がありません");
    expect(empty).not.toContain("exam-card-");
    expect(empty).not.toContain("ほかの試験も始めてみる");
    expect(empty).not.toContain("portal-roadmap");
  });
});
