"use client";
/*
  ================================================================
  LoginScreen：ログイン・新規登録・パスワード再設定の画面
  ================================================================
  画面の中身は、3つのアプリで共通の部品 AuthScreen（packages/ui/src/AuthScreen.tsx）です。
  ここでは、次の2つだけをします。
    1. AuthScreen に、このアプリの利用規約・プライバシーポリシーの URL を渡す
       （新規登録の「同意します」のチェックボックスの横のリンク。新しいタブで開く）
    2. ログインが終わったら、?next= に書かれた画面（なければ模擬試験の一覧 /mock）へ移動する

  ■ 新しいログインのしくみ（Cloudflare 移行の CF-6）
    以前は Amplify UI の Authenticator（ログインの画面一式を用意してくれる部品）で、Cognito にログインしていました。
    今は、API の Worker のログインのしくみ（Better Auth。/api/auth/…）を呼ぶ AuthScreen に置きかえました。
    パスワードは AuthScreen から API へ送るだけで、この画面では保存も記録もしません（CLAUDE.md のルール3）。
    以前の利用者（Cognito に登録した人）は、最初のログインのときに API の側で新しいしくみへ移されます。

  ■ 「ログインが終わったか」の見分け方
    AuthScreen でログイン（または新規登録の確認コードの入力）が終わると、「ログインした」知らせが流れ、
    useAuthStatus（ログイン状態を読むフック）が "authenticated" に変わります。それを見て移動します。
    この画面を開いた時点でログイン中だった場合も、同じしくみで、すぐに戻り先へ移動します。

  ■ 戻り先（next）の確かめ（セキュリティ）
    next には、このサイトの中の画面（"/" で始まり "//" で始まらないもの）だけを受け付けます。
    外のサイトの URL を受け付けると、ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）が
    できてしまうためです。確かめるのは共通の safeNextPath（packages/ui/src/auth-screen-logic.ts）で、
    "/<タブ>/evil.example" のように、ブラウザが読むときに取り除く文字（タブ・改行など）や "\" が入ったものも断ります
    （以前の確かめ方では、これを通してしまっていました）。
*/

import { AuthScreen } from "@study-shiken/ui/AuthScreen";
import { safeNextPath } from "@study-shiken/ui/auth-screen-logic";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { PRIVACY_URL, TERMS_URL } from "@/lib/brand";
import { useAuthStatus } from "@/lib/use-auth-status";

/** next がないとき・使えないときの戻り先（模擬試験の一覧） */
const DEFAULT_NEXT = "/mock";

/**
 * ログイン・新規登録・パスワード再設定の画面。
 * ログインが終わると、?next= の画面へ移動します（受け取る値はない）。
 */
export function LoginScreen() {
  const router = useRouter();
  // useSearchParams ＝ 今の URL の ? のあと（検索部分）を読むフック
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"), DEFAULT_NEXT);
  // ?tab=signup のときは、はじめから「新規登録」のタブを出す（トップの「無料で登録」のボタンから来たとき。2026-12-06）
  const initialTab = params.get("tab") === "signup" ? "signUp" : "signIn";
  const authStatus = useAuthStatus();

  /*
    ログインが終わったら（authStatus が authenticated になったら）、戻り先へ移動する。
    useEffect ＝ 画面を描いたあとに動かしたい処理を書くフック。[] の中の値が変わるたびに、もう一度動きます。
    replace ＝ 今の画面の履歴を、移動先で置き換える移動（「戻る」でログイン画面に戻らないように）。
  */
  useEffect(() => {
    if (authStatus === "authenticated") router.replace(next);
  }, [authStatus, next, router]);

  return <AuthScreen termsHref={TERMS_URL} privacyHref={PRIVACY_URL} initialTab={initialTab} />;
}
