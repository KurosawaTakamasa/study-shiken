"use client";
/*
  ================================================================
  GuestOnly：ログインしている人には出さない部分を囲む部品
  ================================================================
  2026-11-27 の使いやすさの改善 C で作りました。
  「会員登録をしなくても、すぐに解き始められます」「ログインしないで試すなら」のような、
  ログインしていない人に向けた案内を、ログインしている人には見せないために使います。

  ■ 最初は出しておき、ログイン中と分かったら消す
    この部品で囲む文は、サーバーで作る HTML（検索エンジンが読むもの）にも入れておきたい文です。
    サーバーではログイン状態が分からないので、まずは出しておき、ブラウザで「ログイン中」と分かったときだけ消します。
    逆（最初は隠して、ゲストと分かったら出す）にすると、検索エンジンにもゲストにも、文が届くのが遅れます。

  ■ 安全のための部品ではない
    隠すのは「見た目の案内」だけです。使ってよいかどうかの判定は、これまでどおりサーバー側で行います。

  "use client" にしているのは、ログイン状態をブラウザで読むためです。
  中身（children）はサーバーコンポーネントのままでも渡せます（ここでは表示するかどうかを決めるだけ）。
*/

import type { ReactNode } from "react";

import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";

/**
 * ログインしていない人（と、ログイン状態を確かめている間）にだけ、中身を出す。
 *
 * @param props.children ゲスト向けの案内
 * @returns ログイン中なら何も出さない
 */
export function GuestOnly({ children }: { children: ReactNode }) {
  const mounted = useMounted();
  const authStatus = useAuthStatus();
  // ブラウザで表示が始まる前は、サーバーの HTML と同じく「出す」（use-mounted.ts の説明）
  if (mounted && authStatus === "authenticated") return null;
  return <>{children}</>;
}
