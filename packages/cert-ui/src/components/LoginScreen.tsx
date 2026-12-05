"use client";
/*
  ================================================================
  LoginScreen：ログイン・新規登録・パスワード再設定の画面（AWS 認定 CLF・SAA で共通）
  ================================================================
  AWS AI のアプリ（apps/aif/src/app/login/LoginScreen.tsx）と同じです。中身の部品は、すべてのサイトで共通の AuthScreen
  （packages/ui/src/AuthScreen.tsx。ログインのしくみは API の Worker の Better Auth）です。
  アカウントは、基本情報・AWS AI などと共通です（同じメールアドレスとパスワードでログインできる）。
  "use client" にしているのは、ログインの状態を読み、ログインが終わったら画面を移すためです。
*/

import { AuthScreen } from "@study-shiken/ui/AuthScreen";
import { safeNextPath } from "@study-shiken/ui/auth-screen-logic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { useAuthStatus } from "../lib/use-auth-status";

/**
 * ログイン・新規登録・パスワード再設定の画面。
 * ログインが終わると、?next= の画面（なければ /mypage）へ移動します。
 * ?next= の値は safeNextPath で「このサイトの中のパス」だけにします（よそのサイトへ飛ばされないように）。
 * ?tab=signup のときは、はじめから「新規登録」のタブを開きます（トップの「無料で登録」のボタンから来たとき。2026-12-06）。
 *
 * @param props.termsHref 利用規約のページの URL
 * @param props.privacyHref プライバシーポリシーのページの URL
 */
export function LoginScreen({ termsHref, privacyHref }: { termsHref: string; privacyHref: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"), "/mypage");
  const initialTab = params.get("tab") === "signup" ? "signUp" : "signIn";
  const authStatus = useAuthStatus();
  /*
    ログインが終わったら（authStatus が authenticated になったら）、戻り先へ移動する。
    router.replace ＝ 今の画面を履歴に残さずに移る（「戻る」でログイン画面に戻らないように）。
  */
  useEffect(() => {
    if (authStatus === "authenticated") router.replace(next);
  }, [authStatus, next, router]);
  return <AuthScreen termsHref={termsHref} privacyHref={privacyHref} initialTab={initialTab} />;
}
