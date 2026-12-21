"use client";
/*
  ================================================================
  LoginScreen：ログイン・新規登録・パスワード再設定の画面（入口のサイト）
  ================================================================
  画面の中身（入力欄・タブ・同意のチェックボックス・確認コードの入力など）は、3つのアプリで共通の部品
  AuthScreen（packages/ui/src/AuthScreen.tsx）にあります。このファイルの役目は次の2つだけです。
    1. AuthScreen に、利用規約とプライバシーポリシーのリンク先（この入口のサイトのページ）を渡す
    2. ログインが終わったら、?next= に書かれた画面（なければマイページ）へ移動する

  ■ Cloudflare 移行の CF-6 で変えたこと
    以前は Amplify UI の Authenticator（ログインの画面一式を用意してくれる部品）を使っていました。
    ログインのしくみを API の Worker（Better Auth。apps/api の /auth/*）に替えたので、共通の AuthScreen に置きかえ、
    Amplify UI の読み込み・見た目の調整（ThemeProvider）・日本語化（I18n）はなくしました。
    同意のチェックボックスも AuthScreen の中にあり、考え方（チェックを入れないと登録できない。docs/spec/07-legal.md 4章）は以前と同じです。
    パスワードは AuthScreen から API へそのまま送られるだけで、このアプリでは保存もログへの書き出しもしません。

  ■ 戻り先（?next=）は、このサイトの中の画面と、決めたサイトだけ（オープンリダイレクトを防ぐ）
    決めたサイト ＝ 情報Ⅰ・生物のサイト（G-6。ログインの画面がないので、ここでログインして戻る。src/lib/safe-next.ts の CROSS_SITE_BASES。
      2026-12-21 から study-shiken.com/joho1・/bio。入口と同じオリジンだが別の Worker なので、戻るときはページを読み直す）
    外のサイトの URL を受け付けると、「study-shiken.com のログイン画面」のリンクを使って、
    ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）ができてしまいます。
    そこで src/lib/safe-next.ts の safeNext で確かめます（中身は共通の safeNextPath。"/" で始まり "//" で始まらず、
    タブ・改行などの制御文字や「\」を含まないものだけ）。
*/

import { AuthScreen } from "@study-shiken/ui/AuthScreen";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { PRIVACY_URL, TERMS_URL } from "@/lib/brand";
import { safeNext } from "@/lib/safe-next";
import { useAuthStatus } from "@/lib/use-auth-status";

/**
 * ログイン・新規登録・パスワード再設定の画面。
 * ログインが終わると（この画面を開いた時点でログイン中のときも）、?next= の画面へ移動します。
 *
 * @returns 画面
 */
export function LoginScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  /*
    ?tab=signup で開いたときは、はじめから「新規登録」のタブを出す（2026-12-06。トップの「無料で登録」のボタンから来たとき）。
    それ以外の値や、指定がないときは、今までどおりログインのタブ。
  */
  const initialTab = params.get("tab") === "signup" ? "signUp" : "signIn";
  // ログイン状態（use-auth-status.ts）
  const authStatus = useAuthStatus();

  /*
    ログインが終わったら（authStatus が authenticated になったら）、戻り先へ移動する。
    AuthScreen でログインする（または新規登録の確認コードを確かめる）と、ログインのしくみが「ログインした」知らせを流し、
    useAuthStatus が "authenticated" に変わります。
    router.replace ＝ 今の画面（ログイン）を履歴に残さずに移動する。「戻る」でログイン画面に戻らないようにするため。
  */
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    /*
      情報Ⅰ・生物のサイトへ戻るとき（G-6。safeNext が決めたサイトの URL だけを通す）は、別のサイトなので、
      Next.js の router ではなく、ブラウザの移動（location.replace）を使う。replace なので、ここでも履歴にログイン画面を残さない。
      2026-12-21 から study-shiken.com/joho1 のように入口と同じオリジンになったが、中身は別の Worker（別の Next.js のアプリ）なので、
      router で動くと入口のアプリの中で画面を探してしまう。ブラウザの移動でページを読み直すのは、今も同じく必要（docs/spec/23-path-migration.md）
    */
    if (/^https?:\/\//.test(next)) window.location.replace(next);
    else router.replace(next);
  }, [authStatus, next, router]);

  return <AuthScreen termsHref={TERMS_URL} privacyHref={PRIVACY_URL} initialTab={initialTab} />;
}
