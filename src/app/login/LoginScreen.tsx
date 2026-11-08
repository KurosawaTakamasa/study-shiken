"use client";
/*
  ================================================================
  LoginScreen：Amplify UI の Authenticator を表示する
  ================================================================
  Authenticator は、ログイン・新規登録（確認コードの入力を含む）・パスワード再設定の画面を
  まとめて用意してくれる部品です。パスワードは Cognito に直接送られ、このアプリでは扱いません。
  文言は AmplifyClient.tsx で日本語にしています。

  ログインが終わったら、?next= に書かれた画面（なければセット一覧）へ移動します。
  next には、このサイトの中の画面（"/" で始まり "//" で始まらないもの）だけを受け付けます。
  外のサイトの URL を受け付けると、ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）が
  できてしまうためです。
*/

import "@aws-amplify/ui-react/styles.css";

import { Authenticator, useAuthenticator } from "@aws-amplify/ui-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/** 戻り先として使ってよい URL か（このサイトの中の画面だけ） */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/mock";
}

export function LoginScreen() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus]);

  // ログインが終わったら（authStatus が authenticated になったら）、戻り先へ移動する
  useEffect(() => {
    if (authStatus === "authenticated") router.replace(next);
  }, [authStatus, next, router]);

  return <Authenticator loginMechanisms={["email"]} signUpAttributes={["email"]} />;
}
