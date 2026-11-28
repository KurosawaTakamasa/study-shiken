/*
  ================================================================
  SignUpConsent：新規登録の画面の「利用規約とプライバシーポリシーに同意します」のチェックボックス
  ================================================================
  docs/spec/07-legal.md の4章。新規登録のときに、利用規約とプライバシーポリシーへの同意を確かめる部品です。
  ログイン画面（src/app/login/LoginScreen.tsx）の Authenticator の、新規登録（Sign Up）のタブの
  入力欄の下・「アカウントを作る」ボタンの上に差し込みます。

  ■ チェックを入れないと登録できないようにする（開発者の決定 2026-11-10）
    「同意して登録」と書いておくだけだと、読まずに押した人も「同意した」ことになり、
    あとで「同意していない」と言われたときに、同意を確かめた証拠として弱くなります。
    そこで、本人がチェックを入れるまで登録できないようにします。

    しくみは、Amplify UI の公式の説明にある「新規登録に項目を足す」やり方です。
      1. この部品で、name="acknowledgement" のチェックボックス（CheckboxField）を出す
      2. Authenticator の services.validateCustomSignUp（新規登録の入力を確かめる関数を差しかえる口）に、
         下の validateSignUpConsent を渡す
    Authenticator は、確かめる関数がエラーを返している間、「アカウントを作る」のボタンを押せなく（disabled に）し、
    送信のときにも同じ関数でもう一度確かめます。
    なお、acknowledgement は Cognito の項目（メールアドレスなど）ではないので、Amplify UI は Cognito へは送りません。
    同意の確認は「登録の画面で、チェックを入れないと先へ進めない」ことで行います。

  ■ なぜボタンの上に置くのか
    「チェックを入れてから、ボタンを押す」という順番どおりに、上から目に入るようにするためです。

  利用規約とプライバシーポリシーは、基本情報のサイト（fe.study-shiken.com）のページを開きます
  （入口のサイトと同じ。src/lib/brand.ts の TERMS_URL・PRIVACY_URL）。
  リンクは新しいタブで開きます（NewTabLink.tsx）。同じタブで開くと、入力中のメールアドレスや
  パスワードが消えてしまうためです。

  ■ 基本情報のアプリ（apps/fe）からのコピー（2026-11-29 MX-7 後半）
    AWS AI のアプリも、基本情報と同じ Cognito のアカウントでログインします（docs/spec/10-multi-exam.md 2-3）。
    このファイルは apps/fe の同じ名前のファイルをコピーして、AWS AI 用に少しだけ直したものです。
    共通の部品（packages/）にまとめると、基本情報の画面にも手が入るため、今回はコピーにしました。
    片方を直すときは、もう片方も同じように直してください（まとめるかどうかは、あとで決める）。
*/

import { CheckboxField } from "@aws-amplify/ui-react";
import { useId } from "react";

import { PRIVACY_URL, TERMS_URL } from "@/lib/brand";

import { NewTabLink } from "./NewTabLink";

/** チェックボックスの名前。Authenticator の入力の値（formData）の中で、この名前で届く */
export const CONSENT_FIELD = "acknowledgement";

/** チェックを入れずに進もうとしたときのエラーの文 */
export const CONSENT_ERROR = "利用規約とプライバシーポリシーへの同意が必要です";

/**
 * 新規登録の入力を確かめる関数（Authenticator の services.validateCustomSignUp に渡す）。
 *
 * Amplify UI は、入力が変わったとき・入力欄から離れたとき・送信のときに、この関数を呼びます。
 * 戻り値に { 項目の名前: エラーの文 } があると、その間は「アカウントを作る」を押せません。
 *
 * ■ エラーの文を、すぐには出さない理由
 *   画面を開いたとたんに赤いエラーが出ると、まだ何もしていないのに叱られているように見えます。
 *   そこで、チェックがない間は、いつもエラーの印は返し（＝登録はできない）、
 *   文は「どれかの入力欄にふれたあと」（touchData に何か入っている）だけ入れます。
 *   文が空のときは、SignUpConsent の側でエラーを表示しません。
 *
 * @param formData 新規登録の入力の値（チェックが入っていれば formData.acknowledgement に "yes" が入る）
 * @param touchData ふれた（入力欄から離れた）ことのある項目の一覧
 * @returns チェックがあれば何も返さない。なければ { acknowledgement: エラーの文（または空の文字） }
 */
export async function validateSignUpConsent(
  formData: Record<string, unknown>,
  touchData: Record<string, unknown>,
): Promise<Record<string, string> | undefined> {
  if (formData[CONSENT_FIELD]) return undefined;
  const touchedSomething = Object.keys(touchData).length > 0;
  return { [CONSENT_FIELD]: touchedSomething ? CONSENT_ERROR : "" };
}

/**
 * 新規登録のタブに出す、同意のチェックボックス。
 *
 * @param props.error 表示するエラーの文（Authenticator の validationErrors.acknowledgement。空なら出さない）
 */
export function SignUpConsent({ error }: { error?: string }) {
  // useId ＝ React が、画面の中で重ならない id を作ってくれるしくみ（リンクと補足の文、チェックボックスとエラーの文を結ぶのに使う）
  const noteId = useId();
  const errorId = useId();

  /*
    ラベル（label）の中にリンクを置いています。ラベルの文字を押すとチェックが切りかわりますが、
    リンクの部分を押したときは、チェックは変わらず、リンクが開きます（ブラウザの決まり）。

    「利用規約とプライバシーポリシーに同意します」が、ひと続きの文として読めるように、
    リンクと文字の間に空白や改行を入れない。
    （JSX では、要素と文字の間の改行は消えるが、文字の途中の改行は半角スペースになるため、1つの文は1行に書く）
  */
  return (
    <div data-testid="signup-consent" className="text-sm leading-relaxed text-ink">
      {/*
        hasError ＝ チェックの四角を、エラーの色にする指定です。
        エラーの文は、CheckboxField の errorMessage ではなく、下に自分で出します。
        Amplify UI の CheckboxField は、エラーの文とチェックボックスを読み上げソフト向けに結んでくれないため、
        aria-invalid（＝この入力にはエラーがある）と aria-describedby（＝エラーの説明はこの id の要素）を
        自分で付けて、チェックボックスを選んだときに、エラーの文も読み上げられるようにしています。
      */}
      <CheckboxField
        name={CONSENT_FIELD}
        value="yes"
        hasError={Boolean(error)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        label={
          <>
            <NewTabLink href={TERMS_URL} noteId={noteId}>
              利用規約
            </NewTabLink>
            と
            <NewTabLink href={PRIVACY_URL} noteId={noteId}>
              プライバシーポリシー
            </NewTabLink>
            に同意します
          </>
        }
      />
      {error && (
        <p id={errorId} className="mt-1 font-bold text-ng">
          {error}
        </p>
      )}
      {/* 上の2つのリンクの aria-describedby で、この文を補足として読み上げる */}
      <p id={noteId} className="mt-1 text-sub">
        （リンクは新しいタブで開くので、入力中の内容は消えません）
      </p>
    </div>
  );
}
