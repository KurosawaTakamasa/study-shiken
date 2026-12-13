/*
  ================================================================
  入口のマイページが呼ぶ API（操作 getPortalOverview）（2026-11-29 docs/spec/10-multi-exam.md 9-11。CF-6 で新しい API へ）
  ================================================================
  API の Worker（apps/api/src/routes/portal.ts）の操作 getPortalOverview を呼びます。
  ログインした人の、基本情報と AWS 認定の記録をまとめたもの（PortalOverview）が返ります。

  ■ 呼び方（Cloudflare 移行の CF-6）
    以前は Amplify の generateClient で AppSync のカスタム操作を呼んでいました。
    今は、共通の部品 callApi（packages/ui/src/api/client.ts）で、このサイトの /api/v1/getPortalOverview を呼びます。
    画面の Worker（src/app/api/[...path]/route.ts）が、それを API の Worker へ取り次ぎます。
    ログインの印（cookie）は、同じサイトへの通信なので、ブラウザが自動で付けます。

  ■ セキュリティ（CLAUDE.md のルール2）
    だれの記録を返すかは、API がログインの印（cookie）から決めます。画面から利用者の ID は送らないので、
    他人の記録を読むことはできません。ゲストが呼ぶと、API が 401（ログインが必要）で断ります。

  ■ 型
    PortalOverview … 返り値の形（apps/fe/shared/portal-overview.ts。API と同じファイルを読む）。
    型だけを読み込む（import type）ので、バックエンドのコードがブラウザに送られることはありません。

  ブラウザ側の部品（"use client"）からだけ使います。
*/

import { callApi } from "@study-shiken/ui/api/client";

import type { ExamDateEntry } from "../../../fe/shared/exam-dates";
import type { PortalHomeLayout } from "../../../fe/shared/portal-home";
import type { PortalExamId, PortalOverview } from "../../../fe/shared/portal-overview";

/**
 * 本人の、試験ごとの学習の状況を読む。
 *
 * @returns 連続学習日数と、勉強している試験ごとの状況
 * @throws ApiCallError API がエラーを返したとき（message は画面に出してよい日本語の文）
 */
export async function fetchPortalOverview(): Promise<PortalOverview> {
  return callApi<PortalOverview>("getPortalOverview");
}

/**
 * 試験の受験日を、アカウントに保存する（2026-12-14。API の updateExamDate）。
 *
 * @param exam 試験の ID
 * @param date 受験日（"YYYY-MM-DD"）。null なら消す
 * @returns 保存したあとの、本人の受験日の全部（近い順）
 * @throws ApiCallError API がエラーを返したとき（過去の日など。message は画面に出してよい日本語の文）
 */
export async function saveExamDate(exam: PortalExamId, date: string | null): Promise<ExamDateEntry[]> {
  const r = await callApi<{ examDates: ExamDateEntry[] }>("updateExamDate", { exam, date });
  return r.examDates;
}

/**
 * ホームの「いま取り組んでいる試験」の並べ方を、アカウントに保存する（2026-12-14。API の updatePortalHome）。
 *
 * @param layout 並べ方。null なら覚えた並べ方を消す（最近解いた順に戻す）
 * @returns 保存したあとの並べ方
 * @throws ApiCallError API がエラーを返したとき（message は画面に出してよい日本語の文）
 */
export async function savePortalHomeLayout(layout: PortalHomeLayout | null): Promise<PortalHomeLayout | null> {
  const r = await callApi<{ homeLayout: PortalHomeLayout | null }>("updatePortalHome", { layout });
  return r.homeLayout;
}
