"use client";
/*
  ================================================================
  EmailForm：登録メールアドレスの変更（入口の /mypage/account。2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  次の2段階で変えます（Cloudflare 移行の CF-6 から。共通の部品 packages/ui/src/api/auth-client.ts の関数を使う）。

    1) 新しいアドレスを入力 → requestEmailChange（このサイトの /api/auth/email-otp/request-email-change）
       → API のログインのしくみ（Better Auth）が、新しいアドレスに6けたの確認コードをメールで送る
    2) 届いた確認コードを入力 → changeEmail（/api/auth/email-otp/change-email）→ ここで初めてアドレスが変わる
  以前は Amplify の updateUserAttributes・confirmUserAttribute で Cognito を呼んでいました。流れは同じです。

  ■ 確認が終わるまで、ログインに使うアドレスは変わらない（安全のため）
    1) の時点では、API はアドレスを変えず、確認コードを送るだけです。
    そのため、打ちまちがえたアドレスを送っても、確認コードを入力しないかぎり、今のアドレスでそのままログインできます。
    もし確認の前にアドレスが変わると、まちがったアドレスではログインも再設定もできなくなるおそれがあります。

  ■ 別のアカウントで使われているアドレスのとき
    API は、1) の時点では「そのアドレスが使われているか」を教えません（コードを送ったのと同じ答えを返す）。
    だれかが登録しているかどうかを、ほかの人に知られないようにするためです。
    使われているアドレスだったときは、2) で確認コードを入れたときに断られ、その案内を出します（src/lib/account-settings.ts）。

  ■ 確認コードの扱い（セキュリティ）
    確認コードは URL に入れません（URL は履歴やアクセスの記録に残るため）。入力欄に name を付けず、JavaScript で送ります。
    autocomplete="one-time-code" を付けると、スマホがメールや SMS のコードを入力の候補に出してくれます。

  ■ 変えたあと
    基本情報 科目B・AWS AI プラクティショナーも同じアカウントなので、次からは新しいアドレスでログインします。
    ログインの印（cookie）の中身は、API が changeEmail の応答で新しいアドレスのものに入れ替えるので、
    この画面では、今のアドレスを読み直す（onChanged）だけです。
*/

import { changeEmail, requestEmailChange } from "@study-shiken/ui/api/auth-client";
import { useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { accountErrorMessage, looksLikeEmail } from "@/lib/account-settings";

import { FieldLabel, INPUT_CLASS } from "./fields";

/**
 * 進み具合。
 *   edit    … 新しいアドレスを入力するところ
 *   confirm … 確認コードを入力するところ（新しいアドレスにコードを送ったあと）
 *   done    … 変え終わった
 */
type Step = "edit" | "confirm" | "done";

/**
 * メールアドレスの変更の欄。
 *
 * @param props.currentEmail 今のメールアドレス（同じアドレスへの変更を断るのに使う）
 * @param props.onChanged 変え終わったときに呼ぶ関数（親の部品が、今のアドレスを読み直す）
 * @returns 入力欄とボタン（進み具合で中身が変わる）
 */
export function EmailForm({ currentEmail, onChanged }: { currentEmail: string; onChanged: () => void }) {
  const [step, setStep] = useState<Step>("edit");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  /** 確認コードを送った先（入力された新しいアドレス。確認コードの入力の段階で、このアドレスに変える） */
  const [destination, setDestination] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  // 二重送信の防止（PasswordForm と同じ）
  const runningRef = useRef(false);

  /**
   * 処理を1つ動かす共通の入れ物。二重送信を防ぎ、処理中の表示とエラーの文をまとめて扱う。
   *
   * @param action エラーの文を選ぶための「何をしているか」
   * @param work 動かす処理
   */
  async function run(action: "email" | "code", work: () => Promise<void>) {
    if (runningRef.current) return;
    runningRef.current = true;
    setBusy(true);
    setError("");
    setInfo("");
    try {
      await work();
    } catch (err) {
      setError(accountErrorMessage(action, err));
    } finally {
      setBusy(false);
      runningRef.current = false;
    }
  }

  /**
   * 新しいアドレスに、確認コードを送ってもらう（「確認コードをもう一度送る」でも使う）。
   * まだアドレスは変わりません（2) で確認コードを入れたときに変わる）。
   *
   * @param address 新しいアドレス
   */
  async function requestCode(address: string) {
    await requestEmailChange(address);
    setDestination(address);
    setStep("confirm");
  }

  /** 1) 新しいアドレスの送信 */
  function handleEmailSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // ブラウザ標準の送信を止める（値を URL やサーバーに送らないため）
    const address = email.trim();
    if (!looksLikeEmail(address)) return setError("メールアドレスの形が正しくないようです。もう一度確かめてください。");
    // 大文字・小文字の違いだけのときも同じアドレスとみなす（メールアドレスは、ふつう大文字・小文字を区別しないため）
    if (address.toLowerCase() === currentEmail.toLowerCase()) {
      return setError("今のメールアドレスと同じです。別のアドレスを入力してください。");
    }
    void run("email", () => requestCode(address));
  }

  /** 2) 確認コードの送信 */
  function handleCodeSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // 全角の数字や空白が入っても受け付けられるよう、半角の数字だけにそろえる
    const digits = code.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\D/g, "");
    if (digits.length === 0) return setError("確認コードが、まだ入力されていません。");
    void run("code", async () => {
      // 確認コードを送ったときのアドレス（destination）に変える。入力欄の値をあとで書きかえても、コードを送った先と食い違わないように
      await changeEmail(destination, digits);
      setCode("");
      setStep("done");
      onChanged();
    });
  }

  /** 「やめる」：入力の途中の内容を消して、最初に戻る */
  function reset() {
    setStep("edit");
    setEmail("");
    setCode("");
    setDestination("");
    setError("");
    setInfo("");
  }

  return (
    <Card as="section" aria-labelledby="email-title">
      <h2 id="email-title" className="mb-1 text-lg font-bold text-navy">
        メールアドレスの変更
      </h2>

      {step === "edit" && (
        <>
          <p className="mb-4 text-sm text-sub">
            新しいアドレスに確認コードを送ります。コードを入力し終わるまでは、今のアドレスのままです（ログインにも今のアドレスを使えます）。
          </p>
          <form method="post" onSubmit={handleEmailSubmit} noValidate className="space-y-4" data-testid="email-form">
            <div>
              <FieldLabel htmlFor="new-email">新しいメールアドレス</FieldLabel>
              <input
                id="new-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={busy}
                className={INPUT_CLASS}
              />
            </div>
            <Button type="submit" disabled={busy} aria-busy={busy}>
              {busy ? "送っています…" : "確認コードを送る"}
            </Button>
          </form>
        </>
      )}

      {step === "confirm" && (
        <>
          <p className="mb-4 text-sm" data-testid="email-code-sent">
            <span className="break-all font-bold">{destination}</span>{" "}
            に、6けたの確認コードを送りました。メールに書かれたコードを入力すると、メールアドレスが変わります。メールが見つからないときは、迷惑メールのフォルダもご確認ください。
          </p>
          <form method="post" onSubmit={handleCodeSubmit} noValidate className="space-y-4" data-testid="email-code-form">
            <div>
              <FieldLabel htmlFor="email-code">確認コード</FieldLabel>
              <input
                id="email-code"
                type="text"
                autoComplete="one-time-code"
                inputMode="numeric"
                maxLength={12}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                disabled={busy}
                className={`${INPUT_CLASS} tracking-widest sm:max-w-48`}
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={busy} aria-busy={busy}>
                {busy ? "確かめています…" : "メールアドレスを変える"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  void run("email", async () => {
                    await requestCode(destination);
                    setInfo("確認コードをもう一度送りました。いちばん新しいメールのコードをお使いください。");
                  })
                }
              >
                確認コードをもう一度送る
              </Button>
              <Button type="button" variant="secondary" disabled={busy} onClick={reset}>
                やめる
              </Button>
            </div>
          </form>
        </>
      )}

      {step === "done" && (
        <div role="status">
          <Notice kind="success" title="メールアドレスを変えました" data-testid="email-done">
            <p className="text-sm">
              次にログインするときから、新しいアドレスを使います。基本情報 科目B・AWS AI プラクティショナーでも同じです。
            </p>
          </Notice>
        </div>
      )}

      {info && (
        <p role="status" className="mt-4 text-sm text-ok">
          {info}
        </p>
      )}
      {error && (
        <Notice kind="error" title={step === "confirm" ? "メールアドレスを変えられませんでした" : "確認コードを送れませんでした"} className="mt-4">
          <p className="text-sm">{error}</p>
        </Notice>
      )}
    </Card>
  );
}
