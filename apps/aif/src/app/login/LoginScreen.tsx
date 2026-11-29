"use client";
/*
  ================================================================
  LoginScreen：Amplify UI の Authenticator を表示する
  ================================================================
  Authenticator は、ログイン・新規登録（確認コードの入力を含む）・パスワード再設定の画面を
  まとめて用意してくれる部品です。パスワードは Cognito に直接送られ、このアプリでは扱いません。
  文言は、このファイルの上のほう（I18n）で日本語にしています。

  ■ Amplify UI を読み込むのはこの画面だけ（2026-11-18 の性能の見直し）
    Amplify UI（@aws-amplify/ui-react）は大きなライブラリ（gzip 後で約100KB）なので、ほかの画面では読み込みません。
    以前は AmplifyClient.tsx（すべての画面の外側）で、Authenticator.Provider と日本語の文言の読み込みをしていましたが、
    この画面へ移しました。ほかの画面のログイン状態は、src/lib/use-auth-status.ts の useAuthStatus で読みます。
    この画面の「ログインが終わったら戻り先へ移動する」判定も useAuthStatus で行います
    （Authenticator でログインすると、Amplify の Hub に "signedIn" の知らせが流れ、useAuthStatus が "authenticated" に変わる）。
    なお、このファイルには Authenticator.Provider を書いていません。Authenticator は、外側に Provider がないときは
    自分の中に Provider を1つ作って包むしくみになっているためです。下の FormFields の useAuthenticator
    （validationErrors を読む）は、その Authenticator の中の Provider を読みます。
    つまり「入力のエラー」は Authenticator の Provider から、「ログインが終わったか（移動するか）」は useAuthStatus から、
    と分けて読んでいます。

  ログインが終わったら、?next= に書かれた画面（なければマイページ）へ移動します。
  next には、このサイトの中の画面（"/" で始まり "//" で始まらないもの）だけを受け付けます。
  外のサイトの URL を受け付けると、ログインのあとに偽のサイトへ連れて行く悪用（オープンリダイレクト）が
  できてしまうためです。

  ■ 見た目（M5）
    Authenticator の標準の色は緑がかった青（teal）なので、ThemeProvider でアプリの色（navy）に合わせます。
    ThemeProvider ＝ Amplify UI の「テーマ」（色・角の丸み・文字の書体などの決まり）を、
    中にある部品にまとめて当てる部品です。中身は CSS 変数（--amplify-colors-primary-80 など）を書きかえています。

  ■ 新規登録の同意のチェックボックス（M6。docs/spec/07-legal.md 4章。開発者の決定 2026-11-10）
    Authenticator の components（部品の差し込み口）を使い、新規登録のタブの入力欄の下に
    「利用規約とプライバシーポリシーに同意します」のチェックボックス（SignUpConsent）を足します。
    さらに services（Authenticator の処理を差しかえる口）の validateCustomSignUp で、
    チェックが入っていないと「アカウントを作る」を押せないようにします（くわしくは SignUpConsent.tsx）。

  ■ 基本情報のアプリ（apps/fe）からのコピー（2026-11-29 MX-7 後半）
    AWS AI のアプリも、基本情報と同じ Cognito のアカウントでログインします（docs/spec/10-multi-exam.md 2-3）。
    このファイルは apps/fe の同じ名前のファイルをコピーして、AWS AI 用に少しだけ直したものです。
    共通の部品（packages/）にまとめると、基本情報の画面にも手が入るため、今回はコピーにしました。
    片方を直すときは、もう片方も同じように直してください（まとめるかどうかは、あとで決める）。
*/

/*
  Amplify UI の見た目。styles.layer.css は、中身をすべて「@layer amplify」（CSS のレイヤー）に入れた版です（2026-11-29）。
  以前の styles.css はレイヤーに入っていないため、ログインしたあと別の画面へ移っても読み込まれたまま残り、
  「button の文字の大きさは親と同じ（font: inherit）」などの決まりが、Tailwind のクラスより強くなって、
  画面の見た目が崩れることがありました（基本情報のアプリで見つかった問題と同じ）。レイヤーの強さの順は src/app/globals.css の先頭で決めています。
*/
import "@aws-amplify/ui-react/styles.layer.css";

import { Authenticator, ThemeProvider, translations, useAuthenticator, type Theme } from "@aws-amplify/ui-react";
import { I18n } from "aws-amplify/utils";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { CONSENT_FIELD, SignUpConsent, validateSignUpConsent } from "@/components/legal/SignUpConsent";
import { useAuthStatus } from "@/lib/use-auth-status";

/*
  Authenticator の文言を日本語にする。
  translations ＝ Amplify UI が用意している、各国語の文言の一覧。I18n（Internationalization ＝ 多言語対応の略）に
  それを登録し、使う言語を日本語（"ja"）に決めます。
  ファイルが読み込まれたときに1回だけ動けばよいので、部品の外に書いています。
*/
I18n.putVocabularies(translations);
I18n.setLanguage("ja");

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
  name: "aif-login",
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

/*
  Authenticator に差し込む部品（components）。
  Amplify UI は、画面ごとに Header（上）・FormFields（入力欄）・Footer（下）を差しかえられるようにしています。
  Footer は「アカウントを作る」ボタンの下に出るので、ボタンの上に出したい今回は FormFields を使い、
    1. Authenticator.SignUp.FormFields（標準の入力欄。メールアドレス・パスワードなど）
    2. その下に SignUpConsent（同意のチェックボックス）
  の順に並べます。標準の入力欄をそのまま描くので、入力のチェックや送信のしくみは変わりません
  （Amplify UI の公式の説明にある「新規登録に項目を足す」ときと同じ書き方です）。

  関数の外で1回だけ作るのは、描き直すたびに新しいオブジェクトになって、
  Authenticator が「部品が変わった」と判断し、入力欄を作り直してしまうのを避けるためです。
*/
const authComponents = {
  SignUp: {
    FormFields() {
      /*
        validationErrors ＝ 入力を確かめる関数（下の authServices）が返したエラーの一覧。
        useAuthenticator は Authenticator の状態を読むフック（use で始まる、部品の中で使う関数）です。
        この部品は Authenticator の中に差し込まれるので、Authenticator が自分の中に作った Provider を読みます
        （このファイルの先頭の説明を参照）。
      */
      const { validationErrors } = useAuthenticator((ctx) => [ctx.validationErrors]);
      const consentError = validationErrors[CONSENT_FIELD];
      return (
        <>
          <Authenticator.SignUp.FormFields />
          {/* エラーは文字か文字の配列で届くので、文字だけを渡す */}
          <SignUpConsent error={typeof consentError === "string" ? consentError : undefined} />
        </>
      );
    },
  },
};

/*
  Authenticator に渡す処理（services）。validateCustomSignUp ＝ 新規登録の入力を確かめる関数を差しかえる口です。
  ここでは「同意のチェックが入っているか」を確かめます。components と同じ理由で、関数の外で1回だけ作ります。
*/
const authServices = {
  validateCustomSignUp: validateSignUpConsent,
};

/** 戻り先として使ってよい URL か（このサイトの中の画面だけ） */
function safeNext(next: string | null): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/mypage";
}

/**
 * ログイン・新規登録・パスワード再設定の画面（Authenticator）。
 * ログインが終わると、?next= の画面へ移動します。
 */
export function LoginScreen() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  // ログイン状態（use-auth-status.ts）。この画面を開いた時点でログイン中なら、すぐに戻り先へ移動する
  const authStatus = useAuthStatus();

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
        <Authenticator
          loginMechanisms={["email"]}
          signUpAttributes={["email"]}
          components={authComponents}
          services={authServices}
        />
      </div>
    </ThemeProvider>
  );
}
