"use client";
/*
  ================================================================
  PasswordForm：パスワードの変更（入口の /mypage/account。2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  今のパスワードと、新しいパスワード（2回）を入力して、共通の部品 changePassword（packages/ui/src/api/auth-client.ts）で変えます。
  changePassword は、このサイトの /api/auth/change-password を呼び、API の Worker のログインのしくみ（Better Auth）が、
  ログインの印（cookie）の人のパスワードを変えます（Cloudflare 移行の CF-6。以前は Amplify の updatePassword で Cognito を呼んでいた）。
  API が「今のパスワードが合っているか」「新しいパスワードが決まりを満たすか」を確かめるので、
  この画面のチェックは「送る前に分かるまちがいを早めに知らせる」ためだけのものです。

  ■ ほかの端末のログインは切れる
    changePassword は、変えたあと、ほかの端末（スマホなど）のログインを切ります（revokeOtherSessions）。
    パスワードを知られたかもしれないと思って変えた人が、知らない端末のログインを残さないためです。
    いま使っているこの端末のログインは、そのまま続きます。

  ■ セキュリティ（パスワードを画面・ログ・URL に出さない）
    - 入力欄は type="password"（入力した文字を「●」で隠す）。表示に切り替えるボタンは置きません。
    - 入力欄に name を付けていません。フォームは JavaScript で送り（onSubmit で preventDefault）、
      もし JavaScript が動く前に送られても、name のない欄の値は送られないので、URL（?password=…）に出ることはありません。
      さらに method="post" にして、URL に値を付ける GET の送り方にならないようにしています。
    - 値は部品の中（useState）にだけ持ち、console.log などで記録しません。変え終わったら、入力欄を空に戻します。
    - autocomplete（ブラウザやパスワード管理ソフトに「この欄は何か」を伝える属性）は、
      今のパスワードに current-password、新しいパスワードに new-password を付けます。
      new-password があると、パスワード管理ソフトが強いパスワードを提案し、新しい値を保存し直せます。
      アカウント（メールアドレス）を伝えるため、見えない username の欄も置きます（Chrome の公式の勧め）。
*/

import { changePassword } from "@study-shiken/ui/api/auth-client";
import { useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { accountErrorMessage, passwordRuleText, unmetPasswordRules, type PasswordPolicy } from "@/lib/account-settings";

import { FieldLabel, INPUT_CLASS } from "./fields";

/**
 * パスワードの変更の欄。
 *
 * @param props.email 今のメールアドレス（パスワード管理ソフトに「どのアカウントか」を伝える、見えない欄に入れる）
 * @param props.policy パスワードの決まり（src/lib/account-settings.ts の PASSWORD_POLICY）
 * @returns 入力欄と「パスワードを変える」ボタン
 */
export function PasswordForm({ email, policy }: { email: string; policy: PasswordPolicy }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  // 二重送信の防止（ボタンの disabled が画面に反映される前に2回目が届くことがあるため。退会の画面と同じ）
  const runningRef = useRef(false);

  /**
   * 「パスワードを変える」を押したときの処理。
   * 送る前に、空欄・決まり・2回の入力の一致を確かめ、それから changePassword を呼びます。
   *
   * @param e フォームの送信のできごと（ページの再読み込みを止めるために使う）
   */
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); // ブラウザ標準の「送信してページを読み直す」動きを止める（値を URL やサーバーに送らないため）
    if (runningRef.current) return;
    setDone(false);
    if (!current || !next || !again) return setError("3つの欄が、まだすべて入力されていません。");
    const unmet = unmetPasswordRules(next, policy);
    if (unmet.length > 0) return setError(`新しいパスワードに、次のものが足りません：${unmet.join("・")}`);
    if (next !== again) return setError("新しいパスワードが、確認のための2回目の入力と一致しません。");
    if (next === current) return setError("新しいパスワードが、今のパスワードと同じです。別のパスワードにしてください。");

    runningRef.current = true;
    setSaving(true);
    setError("");
    try {
      await changePassword(current, next);
      // 変え終わったら、入力欄を空に戻す（パスワードを画面の中に残しておかないため）
      setCurrent("");
      setNext("");
      setAgain("");
      setDone(true);
    } catch (err) {
      setError(accountErrorMessage("password", err));
    } finally {
      setSaving(false);
      runningRef.current = false;
    }
  }

  return (
    <Card as="section" aria-labelledby="password-title">
      <h2 id="password-title" className="mb-1 text-lg font-bold text-navy">
        パスワードの変更
      </h2>
      <p className="mb-4 text-sm text-sub" id="password-rule">
        新しいパスワードは、{passwordRuleText(policy)}
      </p>
      <form method="post" onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4" data-testid="password-form">
        {/* パスワード管理ソフトに「どのアカウントのパスワードか」を伝える欄（画面には出さない。name がないので送られもしない） */}
        <input type="email" autoComplete="username" value={email} readOnly hidden />
        <div>
          <FieldLabel htmlFor="current-password">今のパスワード</FieldLabel>
          <input
            id="current-password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            disabled={saving}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <FieldLabel htmlFor="new-password">新しいパスワード</FieldLabel>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            aria-describedby="password-rule"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            disabled={saving}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <FieldLabel htmlFor="new-password-again">新しいパスワード（確認のため、もう一度）</FieldLabel>
          <input
            id="new-password-again"
            type="password"
            autoComplete="new-password"
            value={again}
            onChange={(e) => setAgain(e.target.value)}
            disabled={saving}
            className={INPUT_CLASS}
          />
        </div>
        <Button type="submit" disabled={saving} aria-busy={saving}>
          {saving ? "変えています…" : "パスワードを変える"}
        </Button>
      </form>
      {error && (
        <Notice kind="error" title="パスワードを変えられませんでした" className="mt-4">
          <p className="text-sm">{error}</p>
        </Notice>
      )}
      {done && (
        // role="status" ＝ 読み上げソフトに、変わった内容を（今の読み上げを止めずに）伝える
        <div role="status" className="mt-4">
          <Notice kind="success" title="パスワードを変えました" data-testid="password-done">
            <p className="text-sm">次にログインするときから、新しいパスワードを使います。基本情報 科目B・AWS AI プラクティショナーでも同じパスワードです。</p>
          </Notice>
        </div>
      )}
    </Card>
  );
}
