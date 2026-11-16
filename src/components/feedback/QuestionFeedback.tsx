"use client";
/*
  ================================================================
  QuestionFeedback：解説の下に出す「評価（星1〜5）」と「誤りの報告」の欄（M10）
  ================================================================
  docs/spec/03-features.md 5章。結果画面（全問の解説）と、1問ずつモードの解説の下に置きます。

    - ログインしている人 … 星をえらんで評価できる。「誤りを報告する」を押すと、報告のフォームが開く
    - ゲスト             … 「ログインすると、評価と報告ができます」の案内と、ログインの画面へのリンクだけ
      （いたずらの大量投稿を減らすため、評価と報告はログインした人だけにしている）

  だれが送れるか・回数の制限・文字数の上限は、サーバー（Lambda）が必ず確かめます。
  この欄での確認（文字数の表示など）は、使う人に早く知らせるためのものです。

  "use client" にしているのは、星を押す・フォームを開く・送るといった操作と、その結果の表示があるためです。
*/

import Link from "next/link";
import { useId, useState } from "react";

import {
  countChars,
  REPORT_CATEGORIES,
  REPORT_CATEGORY_LABELS,
  REPORT_COMMENT_MAX,
  type ReportCategory,
} from "../../../shared/feedback";
import { Button } from "@/components/ui/Button";
import { sendRating, sendReport } from "@/lib/api";
import type { FeedbackAccess } from "@/lib/use-feedback";

/**
 * 評価と報告の欄。
 *
 * @param props.questionId 問題ID
 * @param props.access 今の人の状態（useFeedback で読んだもの）
 * @param props.myScore 前につけた星（まだなら undefined）
 * @param props.onRated 星を送れたときに呼ぶ（画面の上のほうで覚えている星を新しくするため）
 */
export function QuestionFeedback({
  questionId,
  access,
  myScore,
  onRated,
}: {
  questionId: string;
  access: FeedbackAccess;
  myScore?: number;
  onRated: (questionId: string, score: number) => void;
}) {
  // 確かめ中は何も出さない（案内とフォームが入れ替わって、画面がちらつかないように）
  if (access === "loading") return null;

  return (
    <section
      aria-label="この問題の評価と誤りの報告"
      data-testid={`feedback-${questionId}`}
      className="mt-4 border-t border-line pt-4"
    >
      {access === "member" ? (
        <>
          <StarRating questionId={questionId} myScore={myScore} onRated={onRated} />
          <ReportForm questionId={questionId} />
        </>
      ) : (
        <p className="text-sm text-sub">
          ログインすると、この問題の評価と誤りの報告ができます。
          <Link href="/login" className="ml-1 font-bold text-navy underline">
            ログイン・新規登録
          </Link>
        </p>
      )}
    </section>
  );
}

/**
 * 星1〜5 の評価。押すとすぐに送ります。
 * 星は、色だけでなく「★／☆」の形と、読み上げ用の名前（星3 など）でも区別できるようにしています。
 */
function StarRating({
  questionId,
  myScore,
  onRated,
}: {
  questionId: string;
  myScore?: number;
  onRated: (questionId: string, score: number) => void;
}) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  /** 星を送る。送れたら画面の星を新しくする */
  async function rate(score: number) {
    setSending(true);
    setError("");
    try {
      await sendRating(questionId, score);
      onRated(questionId, score);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="text-sm font-bold">この問題の評価</span>
      {/* role="group" と aria-label で、5つのボタンが1つのまとまりだと読み上げソフトに伝える */}
      <div role="group" aria-label="この問題の評価（星1〜5）" className="flex">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = myScore !== undefined && n <= myScore;
          return (
            <button
              key={n}
              type="button"
              disabled={sending}
              onClick={() => rate(n)}
              // aria-pressed ＝ 押された状態のボタンか（今の評価の星の数と同じボタンを「押された」にする）
              aria-pressed={myScore === n}
              aria-label={`星${n}`}
              className={`px-1 text-2xl leading-none disabled:opacity-50 ${filled ? "text-accent" : "text-line"}`}
            >
              {filled ? "★" : "☆"}
            </button>
          );
        })}
      </div>
      {/* role="status" ＝ 中身が変わったときに、読み上げソフトが読んでくれる場所 */}
      <span role="status" className="text-sm text-sub">
        {sending ? "送っています…" : myScore ? `あなたの評価：星${myScore}` : "まだ評価していません"}
      </span>
      {error && (
        <p role="alert" className="w-full text-sm text-ng">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * 誤りの報告のフォーム。「誤りを報告する」を押すと開きます。
 * 送れたら、フォームを閉じて「受け付けました」と表示します。
 */
function ReportForm({ questionId }: { questionId: string }) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ReportCategory | "">("");
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  /*
    useId ＝ ページの中で重ならない ID を作るフック。結果画面にはこのフォームが何問分も並ぶので、
    ラベルと入力欄を結び付ける id が重ならないように使います。
  */
  const baseId = useId();
  const length = countChars(comment.trim());
  const tooLong = length > REPORT_COMMENT_MAX;

  /** 送る。断られたら、サーバーのメッセージ（画面にそのまま出せる文）を表示する */
  async function submit(e: React.FormEvent) {
    e.preventDefault(); // フォームの標準の動き（ページの読み直し）を止める
    if (!category) {
      setError("報告の種類を選んでください");
      return;
    }
    setSending(true);
    setError("");
    try {
      await sendReport(questionId, category, comment);
      setDone(true);
      setOpen(false);
      setCategory("");
      setComment("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  if (!open) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          className="text-sm"
          aria-expanded={false}
          onClick={() => {
            setOpen(true);
            setDone(false);
          }}
        >
          誤りを報告する
        </Button>
        {done && (
          <p role="status" className="text-sm font-bold text-ok">
            ✓ 報告を受け付けました。ありがとうございます。
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-lg border border-line bg-bg p-4" aria-label="誤りの報告">
      {/* fieldset と legend ＝ ラジオボタンのまとまりと、その見出し（読み上げソフトが一緒に読む） */}
      <fieldset className="mb-3">
        <legend className="mb-2 text-sm font-bold">報告の種類</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {REPORT_CATEGORIES.map((c) => (
            <label key={c} className="flex items-center gap-1 text-sm">
              <input
                type="radio"
                name={`${baseId}-category`}
                value={c}
                checked={category === c}
                onChange={() => setCategory(c)}
              />
              {REPORT_CATEGORY_LABELS[c]}
            </label>
          ))}
        </div>
      </fieldset>

      <label htmlFor={`${baseId}-comment`} className="mb-1 block text-sm font-bold">
        コメント{category === "other" ? "（「その他」のときは必要です）" : "（なくてもかまいません）"}
      </label>
      <textarea
        id={`${baseId}-comment`}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={4}
        aria-describedby={`${baseId}-count`}
        className="w-full rounded-md border border-line bg-paper p-2 text-sm"
      />
      <p id={`${baseId}-count`} className={`mb-3 text-right text-xs ${tooLong ? "font-bold text-ng" : "text-sub"}`}>
        {length} / {REPORT_COMMENT_MAX}文字{tooLong ? "（多すぎます）" : ""}
      </p>

      {error && (
        <p role="alert" className="mb-3 text-sm text-ng">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={sending || tooLong} className="text-sm">
          {sending ? "送っています…" : "報告を送る"}
        </Button>
        <Button type="button" variant="secondary" className="text-sm" onClick={() => setOpen(false)}>
          やめる
        </Button>
      </div>
    </form>
  );
}
