"use client";
/*
  ================================================================
  AccountSettings：アカウントの設定の中身（入口の /mypage/account。2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  ログイン状態（src/lib/use-auth-status.ts）で出し分けます。
    確かめている途中 … 「読み込んでいます…」
    ゲスト           … ログインの案内
    ログイン中       … 今のメールアドレス（getSessionUser でログインのしくみから読む）と、
                       パスワードの変更（PasswordForm）・メールアドレスの変更（EmailForm）

  アカウントは、基本情報 科目B・AWS 認定・この入口で共通（同じログインのしくみ）なので、
  ここで変えると、すべてのサイトで変わります。そのため、設定の画面は入口の1か所にだけ置き、各試験のマイページからリンクします。

  ■ 今のメールアドレスを、どこから読むか（Cloudflare 移行の CF-6）
    以前は Cognito から読んでいました（Amplify の fetchUserAttributes）。
    今は、共通の部品 getSessionUser（packages/ui/src/api/auth-client.ts。このサイトの /api/auth/get-session を呼ぶ）で、
    API のログインのしくみ（Better Auth）から、毎回読みます。
    学習の記録は利用者の ID で結んでいて、メールアドレスの写しは持っていないので、アドレスを変えても、ほかに直すところはありません。

  ■ セキュリティ（CLAUDE.md のルール2）
    どの利用者の設定を変えるかは、API がログインの印（cookie）で決めます。この画面から利用者の ID は送りません。
    ゲストの案内は表示を分けているだけで、守っているのは API です（ログインの印がなければ、変更の要求は 401 で断られる）。

  ■ スマホ・タブレットの見た目（2026-12-06 開発者の依頼「note のアプリの設定の画面のような形に」。docs/design/brand.md の 10章）
    いちばん上に「設定の行」（SettingsGroup・SettingsRow）を出す：左に項目、右に今の値と「＞」。押すと、このページの中の
    変更のフォーム（#password・#email）へ移る。今の登録メールアドレスの枠と「マイページに戻る」は、行と上の帯（「＜」）に
    同じものがあるので、スマホの見た目では隠す（mob:hidden）。フォームとその動きは、PC と同じものをそのまま使う。
    アカウントの削除（退会）の行は置かない：入口のサイトには退会の手続きの画面がなく（基本情報のサイトの /mypage/delete だけ）、
    新しい行き先を作らない決まりのため。

  "use client" にしているのは、ログイン状態や本人の属性がブラウザで読むものだからです。
*/

import { getSessionUser } from "@study-shiken/ui/api/auth-client";
import { SettingsGroup, SettingsRow } from "@study-shiken/ui/MobileParts";
import { useCallback, useEffect, useState } from "react";

import { LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { PASSWORD_POLICY } from "@/lib/account-settings";
import { useAuthStatus } from "@/lib/use-auth-status";

import { EmailForm } from "./EmailForm";
import { PasswordForm } from "./PasswordForm";

/**
 * 今のメールアドレスを、ログインのしくみから読む。
 * ログインが切れていて利用者が分からないときも、読めなかったものとして扱います（エラーの文を出す）。
 *
 * @returns 今のメールアドレス
 * @throws Error 読めなかったとき
 */
async function readEmail(): Promise<string> {
  const user = await getSessionUser();
  if (!user) throw new Error("not signed in");
  return user.email;
}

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

  /** 今のメールアドレスを読み直す（アドレスを変えたあと） */
  const loadEmail = useCallback(async () => {
    try {
      setEmail(await readEmail());
      setError("");
    } catch {
      setError(LOAD_ERROR);
    }
  }, []);

  // ログインしていると分かったら、今のメールアドレスを読む
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    readEmail()
      .then((address) => !cancelled && setEmail(address))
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
      {/* スマホ・タブレットの見た目のときだけの、設定の行（押すと下のフォームへ移る） */}
      <div className="hidden mob:block">
        <SettingsGroup title="アカウント">
          {/* メールアドレスは本人の画面なので出してよい。長いときは「…」で切る（行の中の truncate） */}
          <SettingsRow label="メールアドレス" value={email} href="#email" />
          <SettingsRow label="パスワード" value="変更する" href="#password" />
          {/* ログインの方法は、今はメールアドレスとパスワードだけ（変える画面はないので、押せない行） */}
          <SettingsRow label="ログインの方法" value="メールアドレスとパスワード" />
        </SettingsGroup>
      </div>
      <Card as="section" aria-labelledby="current-title" className="mob:hidden">
        <h2 id="current-title" className="mb-2 text-lg font-bold text-navy">
          今の登録メールアドレス
        </h2>
        {/* break-all ＝ 長いアドレスでも、375px の画面で横にはみ出さないよう、どこでも折り返す */}
        <p className="break-all font-bold" data-testid="current-email">
          {email}
        </p>
        <p className="mt-2 text-sm text-sub">
          ログインに使うアドレスです。基本情報 科目B・AWS 認定の各サイトと共通のアカウントなので、ここで変えると、すべてのサイトで変わります。
        </p>
      </Card>
      {/* id ＝ スマホの設定の行（#password・#email）からの移動先。scroll-mt-16 で、上に残る題の帯に見出しが隠れないようにする */}
      <div id="password" className="scroll-mt-16">
        <PasswordForm email={email} policy={PASSWORD_POLICY} />
      </div>
      <div id="email" className="scroll-mt-16">
        <EmailForm currentEmail={email} onChanged={() => void loadEmail()} />
      </div>
      <p className="mob:hidden">
        <LinkButton href="/mypage" variant="secondary">
          マイページに戻る
        </LinkButton>
      </p>
    </div>
  );
}
