"use client";
/*
  ================================================================
  ReviewView：過去の受験の見直し（/result/[attemptId] の中身。2026-11-29）
  ================================================================
  "use client" にしているのは、ログイン状態を読み、本人の受験を API の操作（getCertReview）から読むためです（試験の ID も送り、API は本人・その試験の受験だけを読む）。
  ほかの人の受験の ID を開いても、API が「受験が見つかりません」と断ります（本人の受験かどうかはサーバーで確かめる）。
  表示は、解いた直後の結果画面（ResultView）と同じ部品を使います。正誤は今の正解で付け直したものです（apps/api/src/routes/cert-exam.ts の getCertReview の説明）。
*/

import { useEffect, useState } from "react";

import type { ExamId } from "@study-shiken/cert-core/exam-spec";

import { fetchReview, type AttemptReview } from "../../lib/backend";
import { useAuthStatus } from "../../lib/use-auth-status";
import { ResultView } from "../ResultView";
import { LinkButton } from "../ui/Button";
import { Notice, PageHeader } from "../ui/Card";

/** ISO 形式の時刻を、日本の時刻の「2026/11/29 9:05」の形にする */
function jpDateTime(iso: string): string {
  return new Date(iso).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo", dateStyle: "medium", timeStyle: "short" });
}

/**
 * 過去の受験の見直し。
 *
 * @param props.exam 試験の ID
 * @param props.attemptId 受験の ID（URL から）
 */
export function ReviewView({ exam, attemptId }: { exam: ExamId; attemptId: string }) {
  const status = useAuthStatus();
  const [review, setReview] = useState<AttemptReview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    fetchReview(exam, attemptId)
      .then((r) => !cancelled && setReview(r))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "読み込めませんでした。"));
    return () => {
      cancelled = true;
    };
  }, [status, exam, attemptId]);

  if (status === "configuring") return <p className="text-sub">読み込んでいます…</p>;
  if (status === "unauthenticated") {
    return (
      <Notice kind="info" title="ログインすると、受験の見直しができます" data-testid="review-login">
        <LinkButton href={`/login?next=${encodeURIComponent(`/result/${attemptId}`)}`}>ログイン</LinkButton>
      </Notice>
    );
  }
  if (error) {
    return (
      <Notice kind="error" title="見直しを開けませんでした" data-testid="review-error">
        <p className="mb-3">{error}</p>
        <LinkButton href="/mypage" variant="secondary">
          マイページへ
        </LinkButton>
      </Notice>
    );
  }
  if (!review) return <p className="text-sub">読み込んでいます…</p>;

  return (
    <>
      <PageHeader
        title={`${review.title} の見直し`}
        description={`${jpDateTime(review.submittedAt)} に受験。正誤は今の正解で付けています。`}
      />
      <ResultView
        exam={exam}
        result={review}
        questions={review.questions}
        restartHref={`/sets/${review.setId}`}
        saved
        late={review.late}
        loginHref="/login"
      />
    </>
  );
}
