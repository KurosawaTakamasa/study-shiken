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

  ■ 見た目（M5）
    Authenticator の標準の色は緑がかった青（teal）なので、ThemeProvider でアプリの色（navy）に合わせます。
    ThemeProvider ＝ Amplify UI の「テーマ」（色・角の丸み・文字の書体などの決まり）を、
    中にある部品にまとめて当てる部品です。中身は CSS 変数（--amplify-colors-primary-80 など）を書きかえています。
*/

import "@aws-amplify/ui-react/styles.css";

import { Authenticator, ThemeProvider, useAuthenticator, type Theme } from "@aws-amplify/ui-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

/*
  ログイン画面のテーマ。
  色は src/app/globals.css の @theme（--color-navy など）と同じ値を、CSS 変数で参照します。
  色の値を2か所に書かないようにするためです（navy を変えたら、ログイン画面の色もいっしょに変わる）。

  Amplify UI の「primary」の色は、10（いちばん薄い）〜100（いちばん濃い）の段階で決まっています。
  ボタンの地の色は 80、マウスを乗せたときは 90、押したときは 100、選んだタブの文字や枠は 80 などを使います。
  そこで 80 を navy、60 を navy2（少し明るい色）にして、薄い段階（10・20）は navy を白に混ぜた色にします。
  color-mix(in srgb, A 10%, white) ＝ 「A を 10%、白を 90% 混ぜた色」を作る CSS の関数です。
*/
const loginTheme: Theme = {
  name: "kamokub-login",
  tokens: {
    colors: {
      primary: {
        10: { value: "color-mix(in srgb, var(--color-navy) 8%, white)" },
        20: { value: "color-mix(in srgb, var(--color-navy) 18%, white)" },
        40: { value: "color-mix(in srgb, var(--color-navy) 45%, white)" },
        60: { value: "var(--color-navy2)" },
        80: { value: "var(--color-navy)" },
        90: { value: "color-mix(in srgb, var(--color-navy) 85%, black)" },
        100: { value: "color-mix(in srgb, var(--color-navy) 70%, black)" },
      },
      border: {
        // 入力欄などの枠線を、アプリの枠線の色（line）にそろえる
        primary: { value: "var(--color-line)" },
        /*
          キーボードで選んだとき（フォーカス）の枠の色。標準では濃い primary（navy に近い色）で、
          navy のボタンの周りに出ても見分けにくいので、アプリのフォーカスの色（sel）にする（アクセシビリティ）
        */
        focus: { value: "var(--color-sel)" },
      },
    },
    // 書体は、アプリ全体（layout.tsx で決めたもの）をそのまま使う
    fonts: {
      default: {
        variable: { value: "inherit" },
        static: { value: "inherit" },
      },
    },
    // 角の丸みを、アプリのボタン（rounded-md ＝ 0.375rem）に近づける
    radii: {
      small: { value: "0.375rem" },
      medium: { value: "0.5rem" },
    },
    components: {
      // フォーカスの枠を太く（3px）して、どこを選んでいるかを分かりやすくする
      fieldcontrol: {
        _focus: { boxShadow: { value: "0 0 0 3px var(--color-sel)" } },
      },
      button: {
        // 濃い色のボタンは、白いすき間をはさんで枠を出す（アプリの Button の focus-visible と同じ見え方）
        primary: {
          _focus: { boxShadow: { value: "0 0 0 2px white, 0 0 0 5px var(--color-sel)" } },
        },
      },
      authenticator: {
        /*
          Authenticator の枠は、標準では幅が 30rem（480px）に決まっています。
          このページの本文の幅（max-w-md ＝ 28rem）より広く、横にはみ出してしまうので、
          親の幅いっぱい（100%）にします。スマホ幅（375px）でもはみ出しません。
        */
        container: { widthMax: { value: "100%" } },
        router: {
          borderColor: { value: "var(--color-line)" },
          backgroundColor: { value: "var(--color-paper)" },
          boxShadow: { value: "0 1px 2px rgb(0 0 0 / 0.05)" },
        },
      },
    },
  },
};

/** 戻り先として使ってよい URL か（このサイトの中の画面だけ） */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/mock";
}

/**
 * ログイン・新規登録・パスワード再設定の画面（Authenticator）。
 * ログインが終わると、?next= の画面へ移動します。
 */
export function LoginScreen() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { authStatus } = useAuthenticator((ctx) => [ctx.authStatus]);

  // ログインが終わったら（authStatus が authenticated になったら）、戻り先へ移動する
  useEffect(() => {
    if (authStatus === "authenticated") router.replace(next);
  }, [authStatus, next, router]);

  return (
    // colorMode="light" … 端末がダークモードでも、アプリのほかの画面と同じ明るい配色で出す
    <ThemeProvider theme={loginTheme} colorMode="light">
      {/*
        画面の幅が 30rem より狭いとき、Authenticator の枠は中身の幅に縮んで、左右がそろわなくなります。
        [&_[data-amplify-container]]:w-full ＝ 「この div の中の data-amplify-container という印の付いた要素」に
        w-full（幅いっぱい）を当てる、Tailwind の書き方です（Amplify UI の部品には、直接クラスを付けられないため）。
      */}
      <div className="[&_[data-amplify-container]]:w-full">
        <Authenticator loginMechanisms={["email"]} signUpAttributes={["email"]} />
      </div>
    </ThemeProvider>
  );
}
