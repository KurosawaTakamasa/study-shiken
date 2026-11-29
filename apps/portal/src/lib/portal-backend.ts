/*
  ================================================================
  入口のマイページが呼ぶ API（共通のバックエンドの Lambda getPortalOverview）（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  基本情報のアプリのバックエンド（apps/fe/amplify）にある、カスタム操作 getPortalOverview を呼びます。
  ログインした人の、基本情報と AWS AI の記録をまとめたもの（PortalOverview）が返ります。
  だれの記録を返すかは、Lambda がログイン情報（Cognito の sub）で決めるので、画面から他人の記録を読むことはできません
  （ログインしているかは、AppSync の認可ルールと Lambda の2か所で確かめる。CLAUDE.md のルール2）。
  ブラウザ側の部品（"use client"）からだけ使います。

  ■ 型
    Schema … スキーマ（apps/fe/amplify/data/resource.ts）の型。generateClient<Schema>() で、型に合わせて API を呼ぶ道具を作る。
    PortalOverview … 返り値の形（apps/fe/shared/portal-overview.ts。Lambda と同じファイルを読む）。
    どちらも型だけを読み込む（import type）ので、バックエンドのコードがブラウザに送られることはありません。

  AWS AI のアプリの src/lib/aif-backend.ts と同じ書き方です。
*/

import { generateClient } from "aws-amplify/data";

import type { Schema } from "../../../fe/amplify/data/resource";
import type { PortalOverview } from "../../../fe/shared/portal-overview";

/*
  client は最初に使うときに1回だけ作る（ファイルを読み込んだ時点で作ると、Amplify.configure の前に作られることがあるため）
*/
let client: ReturnType<typeof generateClient<Schema>> | null = null;
const api = () => (client ??= generateClient<Schema>());

/**
 * JSON の返り値を、オブジェクトに直す。
 * カスタム操作の返り値は JSON（a.json）にしているので、文字列で届くことがあるためです。
 *
 * @param data 届いた値
 * @returns オブジェクトに直した値
 */
function parseJson<T>(data: unknown): T {
  return (typeof data === "string" ? JSON.parse(data) : data) as T;
}

/**
 * API の結果から、データを取り出す。エラーなら、Lambda が付けたメッセージで例外にする
 * （Lambda で throw new Error("…") したメッセージが、errors[0].message に入って届く）。
 *
 * @param res API の結果
 * @returns データ
 */
function unwrap<T>(res: { data?: unknown; errors?: readonly { message: string }[] }): T {
  if (res.errors && res.errors.length > 0) throw new Error(res.errors[0].message);
  if (res.data === null || res.data === undefined) throw new Error("サーバーから結果が返りませんでした");
  return parseJson<T>(res.data);
}

/**
 * 本人の、試験ごとの学習の状況を読む。
 * authMode "userPool" ＝ ログインの記録（Cognito のトークン）を付けて呼ぶ指定。ゲストは呼べない。
 *
 * @returns 連続学習日数と、勉強している試験ごとの状況
 */
export async function fetchPortalOverview(): Promise<PortalOverview> {
  return unwrap<PortalOverview>(await api().queries.getPortalOverview({ authMode: "userPool" }));
}
