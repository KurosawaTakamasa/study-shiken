"use client";
/*
  ================================================================
  LoginScreen：ログイン・新規登録・パスワード再設定の画面を出し、ログインが終わったら戻り先へ移る
  ================================================================
  画面の中身（入力欄・タブ・同意のチェックボックス・確認コードの入力など）は、3つのアプリで共通の部品
  AuthScreen（packages/ui/src/AuthScreen.tsx）にあります。このファイルの役目は次の2つだけです。
    1. AuthScreen に、利用規約とプライバシーポリシーのリンク先を渡す
    2. ログインが終わったら（useAuthStatus が "authenticated" になったら）、?next= の画面（なければマイページ）へ移る

  ■ Cloudflare 移行の CF-6 で変えたところ
    以前は Amplify UI の Authenticator（ログインの画面一式を用意してくれる大きな部品）と、
    同意のチェックボックスの SignUpConsent.tsx を使っていました。ログインのしくみを Better Auth（apps/api の /auth/*）に
    替えたので、共通の AuthScreen に置きかえ、Amplify UI の読み込み・見た目の調整（ThemeProvider）・日本語化（I18n）はなくしました。
    同意のチェックボックスは AuthScreen の中にあり、考え方（チェックを入れないと登録できない。docs/spec/07-legal.md 4章）は以前と同じです。
    パスワードは AuthScreen から API へそのまま送られるだけで、このアプリでは保存もログへの書き出しもしません。

  ■ 戻り先（?next=）の確かめ
    next には、このサイトの中の画面（"/" で始まり "//" で始まらないもの）だけを受け付けます。
    外のサイトの URL を受け付けると、ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）ができてしまうためです。
    確かめるのは共通の safeNextPath（packages/ui/src/auth-screen-logic.ts）です。以前このファイルにあった判定に加えて、
    タブ・改行などの制御文字や「\」の入った値（例："/\t/evil.com"）も断ります。ブラウザは URL を読むときにタブ・改行を取り除くので、
    "/\t/evil.com" は "//evil.com"（別のサイト）として扱われてしまうためです。

  "use client" ＝ この部品はブラウザの側で動く（ログイン状態を読むフックや、画面の移動を使うため）。
*/

import { AuthScreen } from "@study-shiken/ui/AuthScreen";
import { safeNextPath } from "@study-shiken/ui/auth-screen-logic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { PRIVACY_URL, TERMS_URL } from "@/lib/brand";
import { useAuthStatus } from "@/lib/use-auth-status";

/**
 * ログイン・新規登録・パスワード再設定の画面。
 * ログインが終わると、?next= の画面（なければ /mypage）へ移動します。
 * 受け取る値はありません（戻り先は URL の ?next= から読む）。
 * URL に ?tab=signup があれば、はじめから「新規登録」のタブを出します（トップの「無料で登録」のボタンから来たとき。2026-12-06）。
 */
export function LoginScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"), "/mypage");
  const initialTab = params.get("tab") === "signup" ? "signUp" : "signIn";
  // ログイン状態（use-auth-status.ts）。この画面を開いた時点でログイン中なら、すぐに戻り先へ移動する
  const authStatus = useAuthStatus();

  /*
    ログインが終わったら（authStatus が authenticated になったら）、戻り先へ移動する。
    AuthScreen でログインする（または新規登録の確認コードを確かめる）と、ログインのしくみが「ログインした」知らせを流し、
    useAuthStatus が "authenticated" に変わります。useEffect ＝ 描いたあとに、値が変わったときだけ動かす処理を書くフック。
    router.replace ＝ 今の画面を履歴に残さずに移る（「戻る」でログイン画面に戻らないように）。
  */
  useEffect(() => {
    if (authStatus === "authenticated") router.replace(next);
  }, [authStatus, next, router]);

  return <AuthScreen termsHref={TERMS_URL} privacyHref={PRIVACY_URL} initialTab={initialTab} />;
}
