"use client";
/*
  ================================================================
  受験日のカウントダウン（docs/spec/03-features.md 4-3）
  ================================================================
  「受験日まであと○日」を表示し、受験日を設定・変更・削除できるようにする部品です。
  "use client" ＝ ブラウザで動く部品にする印です。ログイン状態・localStorage・今日の日付を読むため、ブラウザで動かします。

  ■ 2つの見せ方（variant）
    "card"    … マイページ用。カウントダウンと、受験日の設定・変更・削除のフォーム
    "compact" … トップページ用。1行のカウントダウンと、設定への案内
                 ログイン中の人 → マイページへのリンク
                 ゲスト         → マイページはログインした人向けなので、この部品の中でフォームを開く

  ■ 受験日の保存先
    ログイン中の人 … サーバー（UserSettings.examDate）。読むのは fetchMySettings、保存・削除は saveExamDate
                     （サーバーの updateMySettings も日付を確かめます。画面の確認は書き換えられるため）
    ゲスト         … このブラウザの localStorage（src/lib/exam-date-storage.ts）

  ■ 日数の数え方
    shared/my-stats.ts の examCountdown を使い、日本（Asia/Tokyo）の日付で数えます。
    海外にいる人や、夜中の 0 時前後でも、試験と同じ日本の日付で数えるためです。

  ■ ハイドレーションの注意
    「今日の日付」と localStorage は、サーバーで HTML を作るときとブラウザで動かすときで値が変わりえます。
    食い違うとエラーになるので、useMounted が true になる（ブラウザで表示が始まる）までは
    「読み込んでいます…」を出し、日付も localStorage も読みません（src/lib/use-mounted.ts の説明を参照）。
*/

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";

import { addDays, jstDate } from "../../../shared/date";
import { EXAM_DATE_MAX_DAYS, examCountdown, parseExamDate, type Countdown } from "../../../shared/my-stats";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fetchMySettings, saveExamDate } from "@/lib/api";
import { loadGuestExamDate, saveGuestExamDate } from "@/lib/exam-date-storage";
import { useAuthStatus } from "@/lib/use-auth-status";
import { useMounted } from "@/lib/use-mounted";

// ---------------------------------------------------------------
// 時刻に関わる小さな関数
// ---------------------------------------------------------------
/*
  new Date()（今の時刻）は呼ぶたびに結果が変わる関数です。部品の中に直接書くと、
  React のルール（部品は、同じ入力なら同じ表示を返す）の検査（lint）に引っかかるため、部品の外に置きます。
  これらは、ブラウザで表示が始まったあと（mounted が true のとき）だけ呼びます。
*/

/**
 * 今の時刻で、受験日までのカウントダウンを求める。
 *
 * @param examDate 受験日 "YYYY-MM-DD"（未設定なら null）
 * @returns カウントダウンの種類（unset・days・today・past）
 */
function countdownNow(examDate: string | null): Countdown {
  return examCountdown(examDate, new Date());
}

/**
 * 日付の入力欄で選べる範囲（今日〜2年後）を、日本の日付で求める。
 * 入力欄の min・max に使い、カレンダーで範囲の外を選びにくくします（最終的な確認は parseExamDate とサーバー）。
 *
 * @returns { min, max }（どちらも "YYYY-MM-DD"）
 */
function selectableRange(): { min: string; max: string } {
  const today = jstDate(new Date());
  return { min: today, max: addDays(today, EXAM_DATE_MAX_DAYS) };
}

/**
 * "YYYY-MM-DD" を「2027年4月18日（日）」の形にする。
 *
 * @param date "YYYY-MM-DD"
 * @returns 画面に出す日付の文字列
 */
function formatDate(date: string): string {
  // 日本の 0 時（+09:00）として読み、日本の暦で曜日を出す（ブラウザの時間帯の設定に左右されないように）
  return new Date(`${date}T00:00:00+09:00`).toLocaleDateString("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  });
}

// ---------------------------------------------------------------
// カウントダウンの文言
// ---------------------------------------------------------------

/**
 * カウントダウンの文言を表示する。色だけに頼らず、文章で状態が分かるようにしています。
 *
 * @param props.countdown examCountdown の結果
 * @param props.size "large"（マイページ用：数字を大きく）か "small"（トップページ用：1行に収める）
 */
function CountdownText({ countdown, size }: { countdown: Countdown; size: "large" | "small" }) {
  const numberClass = size === "large" ? "mx-1 text-4xl font-bold text-navy" : "mx-1 text-2xl font-bold text-navy";
  switch (countdown.kind) {
    case "unset":
      return <span>受験日を設定しよう</span>;
    case "days":
      return (
        <span>
          受験日まであと
          {/* 数字だけを大きくして、ひと目で分かるようにする */}
          <span className={numberClass} data-testid="exam-countdown-days">
            {countdown.days}
          </span>
          日
        </span>
      );
    case "today":
      return <span className="font-bold">今日が受験日です。落ち着いて、いってらっしゃい。</span>;
    case "past":
      return <span>お疲れさまでした。次の受験日を設定できます。</span>;
  }
}

// ---------------------------------------------------------------
// 受験日の設定・変更・削除のフォーム
// ---------------------------------------------------------------

/**
 * 受験日を選んで保存するフォーム。
 *
 * 保存の中身（サーバーか localStorage か）は、親の部品から onSave で受け取ります。
 * フォームは「入力を確かめて、onSave を呼び、失敗したらメッセージを出す」ことだけを受け持ちます。
 *
 * @param props.examDate 今の受験日（未設定なら null）。入力欄の最初の値になる
 * @param props.signedIn ログインしているか（ゲストには「このブラウザにだけ保存」と伝える）
 * @param props.onSave 保存・削除する関数（削除は null）。失敗したら、メッセージ付きのエラーを投げる
 * @param props.onDone 保存・削除が終わったあとに呼ぶ関数（トップページで、開いたフォームを閉じるため）
 */
function ExamDateForm({
  examDate,
  signedIn,
  onSave,
  onDone,
}: {
  examDate: string | null;
  signedIn: boolean;
  onSave: (examDate: string | null) => Promise<void>;
  onDone?: () => void;
}) {
  const [draft, setDraft] = useState(examDate ?? ""); // 入力欄の値（まだ保存していない）
  const [error, setError] = useState(""); //            確認やサーバーで断られたときのメッセージ
  const [busy, setBusy] = useState(false); //           保存中（ボタンを2回押せないようにする）
  /*
    useId ＝ 部品ごとに重ならない ID を作るフック。
    同じページに2つ置かれても、label と input の結びつきが混ざらないようにします。
  */
  const inputId = useId();
  const range = selectableRange();

  /**
   * 保存・削除の共通の流れ。
   *
   * @param value 保存する受験日（確かめたあと）。削除なら null
   */
  async function run(value: string | null) {
    setBusy(true);
    try {
      await onSave(value);
      onDone?.();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  /** 「保存する」ボタン（フォームの送信） */
  function submit(e: FormEvent<HTMLFormElement>) {
    // フォームの送信でページが読み込み直されないようにする（ブラウザの標準の動きを止める）
    e.preventDefault();
    setError("");
    if (draft === "") {
      setError("受験日を選んでください");
      return;
    }
    let value: string | null;
    try {
      // 送る前に、形・実在する日付か・範囲を確かめる（サーバーでも同じ確認をする）
      value = parseExamDate(draft, new Date());
    } catch (err) {
      setError((err as Error).message);
      return;
    }
    void run(value);
  }

  /** 「受験日を消す」ボタン */
  function remove() {
    if (!window.confirm("受験日を消しますか？")) return;
    setError("");
    void run(null);
  }

  return (
    <form onSubmit={submit} className="mt-3" noValidate>
      <label htmlFor={inputId} className="mb-1 block text-sm font-bold">
        受験日
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={inputId}
          type="date"
          value={draft}
          min={range.min}
          max={range.max}
          onChange={(e) => setDraft(e.target.value)}
          // スマホ幅では1行まるごと使う（ボタンと同じ行に詰めると、日付が途中までしか見えないため）
          // min-h-11 ＝ 高さ 44px 以上（指で押しやすい大きさ。docs/design/guidelines.md）
          className="min-h-11 w-full rounded-md border border-line bg-white px-3 py-2 sm:w-auto"
          aria-describedby={error ? `${inputId}-error` : undefined}
        />
        {/* ボタンの見た目は共通の部品 Button にそろえる。消す操作は、ほかと見分けられるよう danger にする */}
        <Button type="submit" disabled={busy}>
          {busy ? "保存しています…" : "保存する"}
        </Button>
        {examDate && (
          <Button variant="danger" onClick={remove} disabled={busy}>
            受験日を消す
          </Button>
        )}
      </div>
      {error && (
        // role="alert" ＝ 画面の読み上げソフトに、すぐに読み上げてもらうための印
        <p id={`${inputId}-error`} className="mt-2 text-sm text-ng" role="alert">
          {error}
        </p>
      )}
      {!signedIn && (
        <p className="mt-2 text-sm text-sub">
          ログインしていないので、受験日はこのブラウザにだけ保存されます。
        </p>
      )}
    </form>
  );
}

// ---------------------------------------------------------------
// 本体
// ---------------------------------------------------------------

/**
 * 受験日のカウントダウン。
 *
 * @param props.variant "card"（マイページ用。初期値）か "compact"（トップページ用）
 */
export function ExamCountdown({ variant = "card" }: { variant?: "card" | "compact" }) {
  // ログイン状態は、ブラウザで表示が始まってから読む（StartForm.tsx と同じ書き方）
  const mounted = useMounted();
  const rawStatus = useAuthStatus();
  const authStatus = mounted ? rawStatus : "configuring";
  const signedIn = authStatus === "authenticated";
  const guest = authStatus === "unauthenticated";

  /*
    useState ＝ 部品の中で「変わる値」を覚えておくフック。
    server     … ログイン中の人の設定（サーバーから読んだもの）。読み込み中は null
    loadError  … サーバーから読めなかったときのメッセージ
    guestSaved … ゲストがこの画面で保存した受験日。まだ保存していなければ undefined（そのときは localStorage を読む）
    formOpen   … トップページで、ゲストがフォームを開いているか
  */
  const [server, setServer] = useState<{ examDate: string | null } | null>(null);
  const [loadError, setLoadError] = useState("");
  const [guestSaved, setGuestSaved] = useState<string | null | undefined>(undefined);
  const [formOpen, setFormOpen] = useState(false);

  /*
    ログインしている人は、サーバーから受験日を読む。
    useEffect ＝ 表示が終わったあとに動かす処理を書くフック。
    setState は、サーバーの返事が届いたあと（then の中）で呼びます。
    効果（effect）の中ですぐに setState すると、表示がもう一度やり直しになるため、React の lint で禁止されています。
    cancelled は、返事が届く前にログアウトしたり画面を離れたりしたとき、古い結果を表示しないための印です。
    後片づけ（return の関数）で読んだ値を消すのは、ログアウトして別の人がログインしたとき、
    前の人の受験日が一瞬でも表示されないようにするためです。
  */
  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    fetchMySettings()
      .then((s) => {
        if (!cancelled) setServer(s);
      })
      .catch(() => {
        if (!cancelled) setLoadError("受験日を読み込めませんでした。時間をおいて、もう一度開いてください。");
      });
    return () => {
      cancelled = true;
      setServer(null);
      setLoadError("");
    };
  }, [signedIn]);

  /*
    ゲストの受験日は、localStorage から毎回読みます（読むのは軽い処理です）。
    保存したあとは guestSaved を使います（state が変わると、部品が表示し直されるため）。
  */
  const guestDate = guest ? (guestSaved !== undefined ? guestSaved : loadGuestExamDate()) : null;
  const examDate = signedIn ? (server?.examDate ?? null) : guestDate;
  // 表示してよい状態か（ログイン状態が分かり、ログイン中ならサーバーの返事が届いている）
  const ready = guest || (signedIn && server !== null);

  /**
   * 受験日を保存・削除する（ExamDateForm の onSave に渡す）。
   *
   * @param value 受験日 "YYYY-MM-DD"。削除なら null
   * @throws 保存できなかったとき（メッセージは画面に出す）
   */
  async function save(value: string | null): Promise<void> {
    if (signedIn) {
      // サーバーが日付を確かめ、本人の UserSettings だけに書く。断られたらエラーが投げられる
      const s = await saveExamDate(value);
      setServer(s);
      return;
    }
    if (!saveGuestExamDate(value)) {
      throw new Error("このブラウザでは保存できませんでした。プライベートブラウズなど、保存が止められている可能性があります。");
    }
    setGuestSaved(value);
  }

  // まだ表示の準備ができていないとき（読み込み中・読み込みの失敗）
  if (!ready) {
    // トップページ（compact）では、読み込み中も機能の説明を出す（StudyStreak と同じ理由。2026-11-29）
    const message = loadError || (variant === "compact" ? "受験日を登録すると、試験の日までの日数を表示します。" : "受験日を読み込んでいます…");
    const text = (
      <p className={loadError ? "text-sm text-ng" : "text-sm text-sub"} role={loadError ? "alert" : undefined}>
        {message}
      </p>
    );
    if (variant === "card") {
      return (
        <Card as="section" aria-label="受験日のカウントダウン" data-testid="exam-countdown">
          <h2 className="mb-3 text-lg font-bold text-navy">受験日</h2>
          {text}
        </Card>
      );
    }
    return (
      <section
        aria-label="受験日のカウントダウン"
        data-testid="exam-countdown"
        className="mb-6 rounded-md border border-line bg-paper px-4 py-3"
      >
        {text}
      </section>
    );
  }

  const countdown = countdownNow(examDate);

  // ---- トップページ用（1行） ----
  if (variant === "compact") {
    return (
      <section
        aria-label="受験日のカウントダウン"
        data-testid="exam-countdown"
        className="mb-6 rounded-md border border-line bg-paper px-4 py-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          {/* aria-live ＝ 内容が変わったら、読み上げソフトに知らせる印（保存したあとの日数の変化など） */}
          <p aria-live="polite">
            <CountdownText countdown={countdown} size="small" />
          </p>
          {signedIn ? (
            <Link href="/mypage" className="text-sm text-navy underline">
              {examDate ? "マイページで受験日を変更する" : "マイページで受験日を設定する"}
            </Link>
          ) : (
            // ゲストはマイページを使えないので、この場でフォームを開く
            <button
              type="button"
              onClick={() => setFormOpen((open) => !open)}
              aria-expanded={formOpen}
              className="text-sm text-navy underline"
            >
              {formOpen ? "閉じる" : examDate ? "受験日を変更する" : "受験日を設定する"}
            </button>
          )}
        </div>
        {formOpen && guest && (
          // key を受験日にしておくと、保存後に開き直したとき、入力欄が新しい受験日から始まる
          <ExamDateForm
            key={examDate ?? ""}
            examDate={examDate}
            signedIn={false}
            onSave={save}
            onDone={() => setFormOpen(false)}
          />
        )}
      </section>
    );
  }

  // ---- マイページ用（カード） ----
  return (
    // 白いカード（Card）にして、マイページのほかのまとまりと見た目をそろえる
    <Card as="section" aria-labelledby="exam-countdown-title" data-testid="exam-countdown">
      <h2 id="exam-countdown-title" className="mb-3 text-lg font-bold text-navy">
        受験日
      </h2>
      <p aria-live="polite" className="text-lg">
        <CountdownText countdown={countdown} size="large" />
      </p>
      {examDate && <p className="mt-1 text-sm text-sub">受験日：{formatDate(examDate)}</p>}
      {/* key を受験日にしておくと、保存・削除のあと、入力欄が新しい受験日で始め直される */}
      <ExamDateForm key={examDate ?? ""} examDate={examDate} signedIn={signedIn} onSave={save} />
    </Card>
  );
}
