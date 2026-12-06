"use client";
/*
  ================================================================
  BackupPanel：「記録の引っ越し・バックアップ」の欄（G-1。docs/spec/17-growth.md）
  ================================================================
  ログインのないアプリ（情報Ⅰ・生物）では、記録はブラウザの中（localStorage）にだけあります。
  この欄で、記録を1つのファイルに保存（書き出し）し、別の端末やあとで、そのファイルから記録を入れ（読み込み）ます。

  ■ この部品は「画面」だけ
    どのキーを扱うか・ファイルをどう確かめるか・どう合わせるかは、この部品は知りません。
    それは各アプリが controller（packages/single-core/src/backup-browser.ts の createBackupController で作ったもの）として渡します。
    こうしておくと、同じ画面の部品を、どのサイトでも使えます。

  ■ 流れ
    書き出し：ボタン → controller.exportFile() で中身を作る → Blob（ブラウザの中で作るファイルのかたまり）にして、
              a 要素の download（リンクを押すと、開かずに保存する印）で保存してもらう。
    読み込み：ファイルを選ぶ → ブラウザの中だけで文字として読む（サーバーには送らない）→ controller.inspect で確かめる
              → 中身の数を見せ、入れ方（合わせる・置きかえる）を選んでもらう → controller.apply で入れる → 結果を知らせる。

  ■ セキュリティ
    - ファイルの中の文字（記録の題など）は、この部品では画面に出しません。出すのは、確かめたあとの「数」と、書き出した日時だけです。
      それも React の {…} で出すので、文字はただの文字として表示されます（dangerouslySetInnerHTML は使わない。
      使うと、ファイルに書かれた HTML やスクリプトがページの一部として動いてしまうおそれがあるため。CLAUDE.md の決まり 7）。
    - 大きなファイルは、読む前に大きさで断ります（ブラウザが固まらないように）。

  ■ 読み上げ（アクセシビリティ）
    - ファイルを選ぶボタンは、本物の <input type="file"> に <label> を付けたもの（見た目だけボタンにする）。キーボードでも選べます。
    - 確かめた結果・入れた結果は aria-live（中身が変わったら、読み上げソフトが読む場所）の中に出します。
    - 入れ方は <fieldset> と <legend> でまとめ、ラジオボタン（1つだけ選べる丸い印）で選びます。
*/

import { useId, useRef, useState, type ChangeEvent } from "react";

import { Button } from "./Button";
import { Card, Notice } from "./Card";

/** キーごとの数（controller が返すもの） */
export type BackupCount = { key: string; label: string; unit: string; count: number };

/** 入れ方 */
export type BackupImportMode = "merge" | "replace";

/** 確かめた結果（controller.inspect が返すもの） */
export type BackupInspectResult =
  | { ok: true; exportedAt: string | null; values: ReadonlyMap<string, unknown>; counts: BackupCount[] }
  | { ok: false; error: string };

/** この部品が使う操作（packages/single-core/src/backup-browser.ts の BackupController と同じ形） */
export type BackupPanelController = {
  exportFile: () => { fileName: string; text: string } | null;
  inspect: (text: string) => BackupInspectResult;
  apply: (values: ReadonlyMap<string, unknown>, mode: BackupImportMode) => BackupCount[] | null;
};

/** 読み込めるファイルの大きさの上限（packages/single-core/src/backup.ts の MAX_BACKUP_BYTES と同じ 1MB） */
const MAX_BYTES = 1024 * 1024;

/**
 * 数の一覧を「回の記録 12件・用語 85語・1問ずつ 40問」の形にする。
 *
 * @param counts 数の一覧
 * @returns 文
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
 * 読み込みを断った理由を、利用者向けの文にする。
 *
 * @param error 理由（packages/single-core/src/backup.ts の BackupError）
 * @param siteName サイトの名前（「情報Ⅰ」など）
 */
function errorText(error: string, siteName: string): string {
  switch (error) {
    case "too-large":
      return "ファイルが大きすぎるため、読み込めませんでした（1MB まで）。このサイトで保存したファイルを選んでください。";
    case "version":
      return "このページより新しい形のファイルのため、読み込めませんでした。ページを再読み込みしてから、もう一度お試しください。";
    case "other-site":
      return `ほかのサイトの記録のファイルのため、読み込めませんでした。${siteName}のサイトで保存したファイルを選んでください。`;
    case "empty":
      return "このファイルには、入れられる記録がありませんでした。";
    case "read":
      return "ファイルを読めませんでした。もう一度お試しください。";
    default:
      // not-json・not-backup（壊れたファイル・ほかのファイル）
      return "このファイルは記録のファイルではないか、壊れているため、読み込めませんでした。このサイトの「記録をファイルに保存する」で作ったファイルを選んでください。";
  }
}

/** 画面に出す知らせ（種類と文） */
type Message = { kind: "success" | "error" | "info"; text: string } | null;

/**
 * 「記録の引っ越し・バックアップ」の欄。
 *
 * @param props.controller 書き出し・読み込みの操作（各アプリの src/lib/backup.ts）
 * @param props.siteName サイトの名前（知らせの文に使う。「情報Ⅰ」など）
 * @param props.id 欄の id（ほかのページから #backup でたどるため。省略時は "backup"）
 */
export function BackupPanel({ controller, siteName, id = "backup" }: { controller: BackupPanelController; siteName: string; id?: string }) {
  // useId ＝ この部品ごとに重ならない id を作る React のフック（label と input を結びつけるため）
  const uid = useId();
  const fileId = `${uid}-file`;
  const titleId = `${uid}-title`;
  /** 確かめ終えて、入れるのを待っている中身（なければ null） */
  const [pending, setPending] = useState<Extract<BackupInspectResult, { ok: true }> | null>(null);
  const [mode, setMode] = useState<BackupImportMode>("merge");
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  // useRef ＝ 描き直しても同じものを指す入れ物。ここではファイルを選ぶ欄そのもの（選んだあとに空にするため）
  const inputRef = useRef<HTMLInputElement>(null);

  /** 記録をファイルに保存する */
  function onExport() {
    const file = controller.exportFile();
    if (!file) {
      setMessage({ kind: "error", text: "この端末では記録を読み書きできない設定のため、保存できませんでした。" });
      return;
    }
    // Blob からブラウザの中だけで使える一時的な URL を作り、見えないリンクを押して保存してもらう
    const url = URL.createObjectURL(new Blob([file.text], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = file.fileName;
    document.body.append(a);
    a.click();
    a.remove();
    // すぐに消すと、ブラウザによっては保存が始まる前に URL がなくなるので、少し待ってから消す（メモリを返すため）
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setMessage({ kind: "success", text: `記録のファイル（${file.fileName}）を作りました。ダウンロードした場所に保存されています。` });
  }

  /** ファイルを選んだとき：読んで確かめる（まだ入れない） */
  async function onChoose(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // 同じファイルをもう一度選んでも動くように、選んだ欄を空にしておく
    e.target.value = "";
    setPending(null);
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setMessage({ kind: "error", text: errorText("too-large", siteName) });
      return;
    }
    setBusy(true);
    let text: string;
    try {
      // file.text() ＝ 選んだファイルを、ブラウザの中で文字として読む（FileReader の新しい書き方。サーバーには送らない）
      text = await file.text();
    } catch {
      setBusy(false);
      setMessage({ kind: "error", text: errorText("read", siteName) });
      return;
    }
    setBusy(false);
    const result = controller.inspect(text);
    if (!result.ok) {
      setMessage({ kind: "error", text: errorText(result.error, siteName) });
      return;
    }
    setMode("merge");
    setPending(result);
    setMessage({ kind: "info", text: `ファイルの中身をたしかめました。${countsText(result.counts)}です。下で入れ方を選べます。` });
  }

  /** 確かめた中身を入れる */
  function onApply() {
    if (!pending) return;
    const counts = controller.apply(pending.values, mode);
    if (!counts) {
      setMessage({ kind: "error", text: "記録を入れられませんでした。ブラウザの設定（プライベートブラウズなど）や空き容量によって、保存できないことがあります。" });
      return;
    }
    setPending(null);
    setMessage({ kind: "success", text: `記録を入れました。今の記録は、${countsText(counts)}です。` });
  }

  /** 入れるのをやめる */
  function onCancel() {
    setPending(null);
    setMessage({ kind: "info", text: "読み込みをやめました。記録は変わっていません。" });
    inputRef.current?.focus();
  }

  const exportedAt = formatDate(pending?.exportedAt ?? null);

  return (
    <section id={id} aria-labelledby={titleId} className="scroll-mt-24" data-testid="backup-panel">
      <h2 id={titleId} className="section-title mb-2">
        記録の引っ越し・バックアップ
      </h2>
      <Card>
        {/* 文は1行で書く（JSX の中で改行すると、そこに空白が入り「と、 その」のように見えるため） */}
        <p className="text-sm leading-relaxed text-sub">
          {"この端末の記録を、1つのファイルに保存できます。スマホを買いかえるときや、ブラウザのデータを消す前に保存しておくと、そのファイルから記録を入れ直せます。ファイルはこの端末の中だけで作り・読み、サーバーには送りません。"}
        </p>

        <div className="mt-4">
          <Button variant="secondary" onClick={onExport} data-testid="backup-export">
            記録をファイルに保存する
          </Button>
        </div>

        <h3 className="mt-6 font-bold text-navy">ファイルから記録を入れる</h3>
        <p className="mt-1 text-sm text-sub">前に保存したファイル（.json）を選ぶと、入れる前に中身の数をお見せします。</p>
        <div className="mt-3">
          {/*
            本物の <input type="file"> は、見た目を整えにくいので、画面からは隠し（sr-only ＝ 見えないが、キーボードと読み上げでは使える）、
            <label> をボタンの見た目にする。label を押すと、結びついた input が押されたのと同じになる。
            peer ＝ 前にある兄弟の要素の状態で見た目を変える Tailwind のしくみ。input にキーボードで来たとき、label に枠を出す。
          */}
          <input
            ref={inputRef}
            id={fileId}
            type="file"
            accept=".json,application/json"
            className="peer sr-only"
            onChange={onChoose}
            disabled={busy}
            data-testid="backup-file"
          />
          <label
            htmlFor={fileId}
            className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-navy/30 bg-white px-4 py-2 leading-normal font-bold tracking-wide text-navy shadow-sm transition hover:border-navy/70 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sel"
          >
            保存したファイルを選ぶ
          </label>
        </div>

        {/* aria-live="polite" ＝ 中身が変わったら、読み上げソフトが、今読んでいるところのあとで読む */}
        <div aria-live="polite" className="mt-4 space-y-4">
          {message && (
            <Notice kind={message.kind} data-testid={`backup-message-${message.kind}`}>
              <p className="text-sm">{message.text}</p>
            </Notice>
          )}
        </div>

        {pending && (
          <div className="mt-4 rounded-xl border border-line/70 p-4" data-testid="backup-confirm">
            <p className="font-bold">ファイルの中身</p>
            <ul className="mt-1 list-disc pl-5 text-sm" data-testid="backup-counts">
              {pending.counts.map((c) => (
                <li key={c.key}>
                  {c.label}：{c.count}
                  {c.unit}
                </li>
              ))}
            </ul>
            {exportedAt && <p className="mt-1 text-xs text-sub">保存した日時：{exportedAt}</p>}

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
                    <span className="block text-sm text-sub">今の記録を残したまま、ファイルの記録を足します。同じ記録は重ねません。</span>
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
                    <span className="block text-sm text-sub">今の記録を消して、ファイルの記録だけにします。消した記録は元に戻せません。</span>
                  </span>
                </label>
              </div>
            </fieldset>

            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant={mode === "replace" ? "danger" : "primary"} onClick={onApply} data-testid="backup-apply">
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
