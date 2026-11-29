"use client";
/*
  ================================================================
  AccountSettings：アカウントの設定の中身（入口の /mypage/account。2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  ログイン状態（src/lib/use-auth-status.ts）で出し分けます。
    確かめている途中 … 「読み込んでいます…」
    ゲスト           … ログインの案内
    ログイン中       … 今のメールアドレス（fetchUserAttributes で Cognito から読む）と、
                       パスワードの変更（PasswordForm）・メールアドレスの変更（EmailForm）

  アカウントは、基本情報 科目B・AWS AI プラクティショナー・この入口で共通（同じ Cognito のユーザープール）なので、
  ここで変えると、すべてのサイトで変わります。そのため、設定の画面は入口の1か所にだけ置き、各試験のマイページからリンクします。

  ■ 今のメールアドレスを、どこから読むか
    毎回 Cognito から読みます（fetchUserAttributes ＝ Cognito の GetUser を呼び、本人の属性を返す関数）。
    このアプリのデータベースや Lambda は、利用者のメールアドレスの写しを持っていません（記録は Cognito の sub〈利用者ごとの ID〉で結んでいる）。
    写しがないので、アドレスを変えても、ほかに直すところはありません。

  ■ セキュリティ
    どの利用者の設定を変えるかは、Cognito がログイン情報（アクセストークン）で決めます。この画面から利用者の ID は送りません。
    ゲストの案内は表示を分けているだけで、守っているのは Cognito です（トークンがなければ、変更の API は断られる）。

  "use client" にしているのは、ログイン状態や本人の属性がブラウザで読むものだからです。
*/

import { fetchUserAttributes } from "aws-amplify/auth";
import { useCallback, useEffect, useState } from "react";

import { LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import type { PasswordPolicy } from "@/lib/account-settings";
import { useAuthStatus } from "@/lib/use-auth-status";

import outputs from "../../../amplify_outputs.json";

import { EmailForm } from "./EmailForm";
import { PasswordForm } from "./PasswordForm";

/*
  パスワードの決まり。Cognito の設定が amplify_outputs.json に書き出されたものを、そのまま使います
  （src/lib/account-settings.ts の説明。秘密の情報ではないので、ブラウザに渡しても問題ない）。
*/
const POLICY: PasswordPolicy = outputs.auth.password_policy ?? {};

/** 今のメールアドレスを読めなかったときの文 */
const LOAD_ERROR = "アカウントの情報を読み込めませんでした。通信の状態を確かめて、ページを読み込み直してください。";

/**
 * アカウントの設定の中身。
 *
 * @returns 状態に合わせた表示
 */
export function AccountSettings() {
  const status = useAuthStatus();
  const [email, setEmail] = useState<string | null>(null);
  const [error, setError] = useState("");

  /** 今のメールアドレスを Cognito から読む（最初と、アドレスを変えたあと） */
  const loadEmail = useCallback(async () => {
    try {
      const attrs = await fetchUserAttributes();
      setEmail(attrs.email ?? "");
      setError("");
    } catch {
      setError(LOAD_ERROR);
    }
  }, []);

  // ログインしていると分かったら、今のメールアドレスを読む
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    fetchUserAttributes()
      .then((attrs) => !cancelled && setEmail(attrs.email ?? ""))
      .catch(() => !cancelled && setError(LOAD_ERROR));
    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === "configuring") return <p className="text-sub">読み込んでいます…</p>;
  if (status === "unauthenticated") {
    return (
      <Notice kind="info" title="ログインすると、アカウントの設定ができます" data-testid="account-login">
        <p className="mb-3">パスワードや登録メールアドレスは、ログインしてから変えられます。</p>
        <LinkButton href="/login?next=%2Fmypage%2Faccount">ログイン</LinkButton>
      </Notice>
    );
  }
  if (error) {
    return (
      <Notice kind="error" title="読み込めませんでした">
        <p>{error}</p>
      </Notice>
    );
  }
  if (email === null) return <p className="text-sub">アカウントの情報を読み込んでいます…</p>;

  return (
    <div className="space-y-6" data-testid="account-settings">
      <Card as="section" aria-labelledby="current-title">
        <h2 id="current-title" className="mb-2 text-lg font-bold text-navy">
          今の登録メールアドレス
        </h2>
        {/* break-all ＝ 長いアドレスでも、375px の画面で横にはみ出さないよう、どこでも折り返す */}
        <p className="break-all font-bold" data-testid="current-email">
          {email}
        </p>
        <p className="mt-2 text-sm text-sub">
          ログインに使うアドレスです。基本情報 科目B・AWS AI プラクティショナーと共通のアカウントなので、ここで変えると、すべてのサイトで変わります。
        </p>
      </Card>
      <PasswordForm email={email} policy={POLICY} />
      <EmailForm currentEmail={email} onChanged={() => void loadEmail()} />
      <p>
        <LinkButton href="/mypage" variant="secondary">
          マイページに戻る
        </LinkButton>
      </p>
    </div>
  );
}
