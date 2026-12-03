"use client";
/*
  ================================================================
  GuestOnly：ログインしている人には出さない部分を囲む部品
  ================================================================
  2026-12-01 の UI の点検で作りました（基本情報のアプリの src/components/GuestOnly.tsx と同じ考え方）。
  トップページの「ログインなしで解ける回」「無料登録で使えます」のような、
  ログインしていない人に向けた案内を、ログインしている人には見せないために使います。

  ■ 最初は出しておき、ログイン中と分かったら消す
    この部品で囲む文は、サーバーで作る HTML（検索エンジンが読むもの）にも入れておきたい文です。
    サーバーではログイン状態が分からない（useAuthStatus はサーバーとハイドレーションの間 "configuring" を返す）ので、
    まずは出しておき、ブラウザで「ログイン中」と分かったときだけ消します。

  ■ 安全のための部品ではない
    隠すのは「見た目の案内」だけです。使ってよいかどうかの判定は、これまでどおりサーバー側で行います。

  "use client" にしているのは、ログイン状態をブラウザで読むためです。
*/

import type { ReactNode } from "react";

import { useAuthStatus } from "../lib/use-auth-status";

/**
 * ログインしていない人（と、ログイン状態を確かめている間）にだけ、中身を出す。
 *
 * @param props.children ゲスト向けの案内
 * @returns ログイン中なら何も出さない
 */
export function GuestOnly({ children }: { children: ReactNode }) {
  const authStatus = useAuthStatus();
  if (authStatus === "authenticated") return null;
  return <>{children}</>;
}
