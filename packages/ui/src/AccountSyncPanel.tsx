"use client";
/*
  ================================================================
  AccountSyncPanel：「アカウントに保存（任意）」の欄（G-6。docs/spec/17-growth.md 4-5）
  ================================================================
  ログインのないアプリ（情報Ⅰ・生物）の記録は、ブラウザの中（localStorage）にだけあります。
  この欄で、ログインしている人は、その記録をアカウント（API の Worker の D1）にも保存し、ほかの端末で読み込めます。
  ファイルへの書き出し・読み込み（BackupPanel。G-1）の「ファイル」の代わりに「アカウント」を使う形です。

  ■ 登録なしで使える形は崩さない
    - ログインしていないときは、小さな案内と、入口のサイトのログインへのリンクだけを出します。押さなければ、今までと何も変わりません。
    - ログインのあとは、?next= で、このページ（#account）に戻ってきます（入口のログイン画面の戻り先の決まり。
      apps/portal/src/lib/safe-next.ts。スタディしけんのサイトだけを受け付ける）。

  ■ 自動では同期しない
    保存も読み込みも、利用者がボタンを押したときだけ行います。
    自動で読み込むと、端末の記録を、利用者の知らないうちに書きかえてしまいます（たとえば、ほかの人と共用の端末で
    ログインしたとたんに、その端末の記録が混ざる、など）。どの記録をどう入れるかは、中身の数を見てから選んでもらいます。

  ■ 保存は「合わせる」、読み込みは「合わせる（既定）／置きかえる」
    - 保存：アカウントにある記録と、この端末の記録を合わせて保存します（API の saveKyotsuRecords。2台の端末から交互に保存しても、
      前の記録が消えないように）。
    - 読み込み：ファイルの読み込みと同じく、中身の数を見せてから、合わせる（既定）か置きかえるかを選んでもらいます。
      合わせ方の決まりは、ファイルのときと同じ mergeBackup（packages/single-core/src/backup.ts）です。

  ■ 個人のデータは HTML に入れない
    記録は、ブラウザの中でだけ API から読みます（サーバーで HTML を作るときには読まない）。
    ログイン状態も、ブラウザで確かめるまでは「確かめている途中」として、何も出しません（useAuthStatus）。
    だれが使ってよいか・だれの記録かは、API が毎回ログインの印で確かめます（CLAUDE.md のルール2）。

  ■ この部品は「画面」だけ
    どのキーを扱うか・どう確かめ・どう合わせるかは、BackupPanel と同じく、各アプリが controller として渡します
    （packages/single-core/src/backup-browser.ts の createBackupController で作ったもの）。
*/

import { useEffect, useId, useState } from "react";

import { ApiCallError, callApi } from "./api/client";
import { useAuthStatus } from "./api/use-auth-status";
import { Button, buttonClass } from "./Button";
import type { BackupCount, BackupImportMode, BackupInspectResult } from "./BackupPanel";
import { Card, Notice } from "./Card";

/** この部品が使う操作（packages/single-core/src/backup-browser.ts の BackupController の一部と同じ形） */
export type AccountSyncController = {
  /** アカウントに保存するための、今の記録（キー → 中身）と数 */
  exportRecords: () => { records: Record<string, unknown>; counts: BackupCount[] } | null;
  /** アカウントから読んだ記録を確かめる（まだ書き込まない） */
  inspectAccount: (records: Readonly<Record<string, unknown>>, savedAt: string | null) => BackupInspectResult;
  /** 確かめた中身を入れる。入れたあとの数を返す（書き込めないときは null） */
  apply: (values: ReadonlyMap<string, unknown>, mode: BackupImportMode) => BackupCount[] | null;
};

/** API の getKyotsuRecords が返すもの */
type GetResult = { site: string; savedAt: string | null; records: Record<string, unknown>; counts: BackupCount[] };
/** API の saveKyotsuRecords が返すもの */
type SaveResult = { site: string; savedAt: string; counts: BackupCount[] };

/** 画面に出す知らせ */
type Message = { kind: "success" | "error" | "info"; text: string } | null;

/**
 * 数の一覧を「回の記録 12件・用語 85語・1問ずつ 40問」の形にする。
 *
 * @param counts 数の一覧
 */
function countsText(counts: readonly BackupCount[]): string {
  return counts.map((c) => `${c.label} ${c.count}${c.unit}`).join("・");
}

/**
 * 日時を「2026/12/06 12:00」の形にする（日本の時刻）。読めないときは null。
 *
 * @param iso ISO 8601 の文字
 */
function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/**
 * API のエラーを、利用者向けの文にする。
 *
 * @param e 投げられたもの
 * @param action 何をしようとしたか（「保存」「読み込み」）
 */
function apiErrorText(e: unknown, action: string): string {
  if (e instanceof ApiCallError) {
    // 401 ＝ ログインの期限が切れた・ほかのタブでログアウトした
    if (e.status === 401) return `ログインの期限が切れたため、${action}できませんでした。もう一度ログインしてください。`;
    if (e.status === 413) return "記録が大きすぎるため、保存できませんでした。";
    return `${action}できませんでした。${e.message}`;
  }
  return `${action}できませんでした。時間をおいてもう一度お試しください。`;
}

/**
 * 「アカウントに保存（任意）」の欄。
 *
 * @param props.controller 記録の操作（各アプリの src/lib/backup.ts）
 * @param props.site サイトの名前（API に渡す。"joho1" か "bio"）
 * @param props.loginUrl 入口のサイトのログイン画面の URL（例："https://study-shiken.com/login"）。戻り先（?next=）はこの部品が付ける
 * @param props.id 欄の id（ログインのあとに戻ってくる場所。省略時は "account"）
 */
export function AccountSyncPanel({
  controller,
  site,
  loginUrl,
  id = "account",
}: {
  controller: AccountSyncController;
  site: "joho1" | "bio";
  loginUrl: string;
  id?: string;
}) {
  const status = useAuthStatus();
  const uid = useId();
  const titleId = `${uid}-title`;
  /** 最後に保存した日時（undefined ＝ まだ確かめていない、null ＝ まだ保存していない） */
  const [savedAt, setSavedAt] = useState<string | null | undefined>(undefined);
  const [pending, setPending] = useState<Extract<BackupInspectResult, { ok: true }> | null>(null);
  const [mode, setMode] = useState<BackupImportMode>("merge");
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);

  /*
    ログインしていると分かったら、最後に保存した日時を読む（画面に出すため）。
    ここで読んだ記録は、端末には入れない（入れるのは「読み込む」を押したときだけ。ファイル先頭の「自動では同期しない」）。
    cancelled ＝ 読み終わる前に部品が消えた・ログアウトしたときに、古い結果で画面を書きかえないための印
  */
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;
    callApi<GetResult>("getKyotsuRecords", { site }).then(
      (r) => {
        if (!cancelled) setSavedAt(r.savedAt);
      },
      () => {
        if (!cancelled) setSavedAt(undefined);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [status, site]);

  // 確かめている途中（サーバーで HTML を作るときも、これ）は何も出さない（ログインしているかで中身が変わるため）
  if (status === "configuring") return null;

  if (status === "unauthenticated") {
    /*
      ログインのあとに戻ってくる先（このページの #id）。この枝はブラウザでログイン状態を確かめたあとにだけ通るので、window を使える。
      ?・# の後ろ（検索の条件など）は入れない（戻り先の URL を短く、決まった形にするため）
      pathname には住所の頭も入っている（2026-12-21 から、例："https://study-shiken.com/joho1/record#account"）。
      入口のログイン画面は、この「オリジン＋住所の頭」で戻ってよいサイトかを確かめる（apps/portal/src/lib/safe-next.ts の CROSS_SITE_BASES）
    */
    const back = `${window.location.origin}${window.location.pathname}#${id}`;
    return (
      <section id={id} aria-labelledby={titleId} className="scroll-mt-24" data-testid="account-sync">
        <h2 id={titleId} className="section-title mb-2">
          アカウントに保存（任意）
        </h2>
        <Card>
          <p className="text-sm leading-relaxed text-sub">
            {"スタディしけんのアカウント（無料）にログインすると、この端末の記録をアカウントにも保存して、ほかの端末で読み込めます。登録しなくても、今までどおり使えます。"}
          </p>
          <div className="mt-3">
            {/* 別のサイト（入口）へ移るので、Next.js の Link ではなく、ふつうの <a> にする */}
            <a href={`${loginUrl}?next=${encodeURIComponent(back)}`} className={buttonClass("secondary")} data-testid="account-sync-login">
              ログイン・新規登録へ
            </a>
          </div>
        </Card>
      </section>
    );
  }

  /** アカウントに保存する（アカウントにある記録と合わせる） */
  async function onSave() {
    const current = controller.exportRecords();
    if (!current) {
      setMessage({ kind: "error", text: "この端末では記録を読み書きできない設定のため、保存できませんでした。" });
      return;
    }
    setBusy(true);
    setPending(null);
    try {
      const r = await callApi<SaveResult>("saveKyotsuRecords", { site, records: current.records });
      setSavedAt(r.savedAt);
      setMessage({ kind: "success", text: `アカウントに保存しました。アカウントの記録は、${countsText(r.counts)}です。` });
    } catch (e) {
      setMessage({ kind: "error", text: apiErrorText(e, "保存") });
    } finally {
      setBusy(false);
    }
  }

  /** アカウントから読む（まだ入れない。中身の数を見せて、入れ方を選んでもらう） */
  async function onLoad() {
    setBusy(true);
    setPending(null);
    try {
      const r = await callApi<GetResult>("getKyotsuRecords", { site });
      setSavedAt(r.savedAt);
      const result = controller.inspectAccount(r.records, r.savedAt);
      if (!result.ok) {
        setMessage({ kind: "info", text: "アカウントに保存した記録は、まだありません。" });
        return;
      }
      setMode("merge");
      setPending(result);
      setMessage({ kind: "info", text: `アカウントの記録をたしかめました。${countsText(result.counts)}です。下で入れ方を選べます。` });
    } catch (e) {
      setMessage({ kind: "error", text: apiErrorText(e, "読み込み") });
    } finally {
      setBusy(false);
    }
  }

  /** 確かめた中身を、この端末に入れる */
  function onApply() {
    if (!pending) return;
    const counts = controller.apply(pending.values, mode);
    if (!counts) {
      setMessage({ kind: "error", text: "記録を入れられませんでした。ブラウザの設定（プライベートブラウズなど）や空き容量によって、保存できないことがあります。" });
      return;
    }
    setPending(null);
    setMessage({ kind: "success", text: `この端末に記録を入れました。今の記録は、${countsText(counts)}です。` });
  }

  /** 入れるのをやめる */
  function onCancel() {
    setPending(null);
    setMessage({ kind: "info", text: "読み込みをやめました。この端末の記録は変わっていません。" });
  }

  const savedText = savedAt === undefined ? null : savedAt === null ? "まだ保存していません" : formatDate(savedAt);

  return (
    <section id={id} aria-labelledby={titleId} className="scroll-mt-24" data-testid="account-sync">
      <h2 id={titleId} className="section-title mb-2">
        アカウントに保存
      </h2>
      <Card>
        <p className="text-sm leading-relaxed text-sub">
          {"この端末の記録を、ログインしているアカウントにも保存できます。ほかの端末でこのサイトを開いてログインすると、保存した記録を読み込めます。保存も読み込みも、ボタンを押したときだけ行います（自動では行いません）。"}
        </p>
        {savedText && (
          <p className="mt-2 text-sm" data-testid="account-sync-saved-at">
            最後に保存した日時：{savedText}
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onSave} disabled={busy} data-testid="account-sync-save">
            アカウントに保存
          </Button>
          <Button variant="secondary" onClick={onLoad} disabled={busy} data-testid="account-sync-load">
            アカウントから読み込む
          </Button>
        </div>

        {/* aria-live="polite" ＝ 中身が変わったら、読み上げソフトが、今読んでいるところのあとで読む */}
        <div aria-live="polite" className="mt-4 space-y-4">
          {message && (
            <Notice kind={message.kind} data-testid={`account-sync-message-${message.kind}`}>
              <p className="text-sm">{message.text}</p>
            </Notice>
          )}
        </div>

        {pending && (
          <div className="mt-4 rounded-xl border border-line/70 p-4" data-testid="account-sync-confirm">
            <p className="font-bold">アカウントの記録</p>
            <ul className="mt-1 list-disc pl-5 text-sm" data-testid="account-sync-counts">
              {pending.counts.map((c) => (
                <li key={c.key}>
                  {c.label}：{c.count}
                  {c.unit}
                </li>
              ))}
            </ul>

            <fieldset className="mt-4">
              <legend className="font-bold">入れ方</legend>
              <div className="mt-2 space-y-3">
                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="radio"
                    name={`${uid}-mode`}
                    value="merge"
                    checked={mode === "merge"}
                    onChange={() => setMode("merge")}
                    className="mt-1.5 size-4 shrink-0 accent-navy"
                  />
                  <span>
                    <span className="font-bold">合わせる（おすすめ）</span>
                    <span className="block text-sm text-sub">この端末の記録を残したまま、アカウントの記録を足します。同じ記録は重ねません。</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="radio"
                    name={`${uid}-mode`}
                    value="replace"
                    checked={mode === "replace"}
                    onChange={() => setMode("replace")}
                    className="mt-1.5 size-4 shrink-0 accent-navy"
                  />
                  <span>
                    <span className="font-bold">置きかえる</span>
                    <span className="block text-sm text-sub">この端末の記録を消して、アカウントの記録だけにします。消した記録は元に戻せません。</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant={mode === "replace" ? "danger" : "primary"} onClick={onApply} data-testid="account-sync-apply">
                {mode === "replace" ? "置きかえて入れる" : "合わせて入れる"}
              </Button>
              <Button variant="secondary" onClick={onCancel}>
                やめる
              </Button>
            </div>
          </div>
        )}
      </Card>
    </section>
  );
}
