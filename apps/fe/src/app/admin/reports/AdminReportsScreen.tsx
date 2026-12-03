"use client";
/*
  ================================================================
  AdminReportsScreen：誤り報告の管理画面の本体（M10）
  ================================================================
  上から順に、次のまとまりを並べます。
    1. 報告の一覧（状態・種類・問題IDで絞り込み。新しい順）。各行で状態を変えられる
    2. 問題ごとの平均評価と件数（平均の低い順）

  ■ 利用者のコメントの表示
    コメントは利用者が書いた文なので、{comment} のように React にそのまま渡して、文字として表示します。
    React は < や > を「記号の文字」に置き換えてから表示するので、タグを書き込まれても動きません。
    dangerouslySetInnerHTML（HTML として表示する書き方）は使いません（CLAUDE.md の「絶対に守るルール」7）。
    利用者のメールアドレスなど、だれが送ったかは表示しません（管理に要らないため）。

  "use client" にしているのは、管理者のログイン情報で API を呼ぶことと、絞り込み・状態の変更の操作があるためです。
*/

import { useEffect, useMemo, useState } from "react";

import {
  filterReports,
  REPORT_CATEGORIES,
  REPORT_CATEGORY_LABELS,
  REPORT_STATUSES,
  REPORT_STATUS_LABELS,
  summarizeRatings,
  type ReportFilter,
  type ReportRow,
  type ReportStatus,
} from "../../../../shared/feedback";
import { LinkButton } from "@/components/ui/Button";
import { Card, Notice } from "@/components/ui/Card";
import { fetchAllRatings, fetchAllReports, isAdmin, updateReportStatus } from "@/lib/api";
import { useAuthStatus } from "@/lib/use-auth-status";

/** 読み込んだもの */
type Loaded = { reports: ReportRow[]; ratings: { questionId: string; score: number }[] };

/** 画面の状態 */
type State =
  | { kind: "loading" }
  | { kind: "not-admin" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: Loaded };

/** 管理画面の本体 */
export function AdminReportsScreen() {
  const authStatus = useAuthStatus();
  const [state, setState] = useState<State>({ kind: "loading" });

  // 管理者なら、報告と評価をすべて読む
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let cancelled = false;
    (async () => {
      try {
        if (!(await isAdmin())) {
          if (!cancelled) setState({ kind: "not-admin" });
          return;
        }
        const [reports, ratings] = await Promise.all([fetchAllReports(), fetchAllRatings()]);
        if (!cancelled) setState({ kind: "ready", data: { reports, ratings } });
      } catch (e) {
        if (!cancelled) setState({ kind: "error", message: (e as Error).message });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authStatus]);

  if (authStatus === "configuring") return <p role="status">読み込んでいます…</p>;
  if (authStatus !== "authenticated") {
    return (
      <Notice kind="info" title="ログインが必要です">
        <p className="mb-4">この画面は、管理者のアカウントでログインして使います。</p>
        <LinkButton href="/login?next=/admin/reports">ログイン</LinkButton>
      </Notice>
    );
  }
  if (state.kind === "loading") return <p role="status">読み込んでいます…</p>;
  if (state.kind === "not-admin") {
    return (
      <Notice kind="warning" title="この画面は管理者だけが使えます">
        <p>管理者のアカウントでログインしてください。</p>
      </Notice>
    );
  }
  if (state.kind === "error") {
    return (
      <Notice kind="error" title="読み込めませんでした">
        <p>{state.message}</p>
      </Notice>
    );
  }

  /** 1件の状態を変えたあと、画面の一覧も同じ状態にする */
  const onStatusChanged = (id: string, status: ReportStatus) =>
    setState((prev) =>
      prev.kind !== "ready"
        ? prev
        : {
            kind: "ready",
            data: { ...prev.data, reports: prev.data.reports.map((r) => (r.id === id ? { ...r, status } : r)) },
          },
    );

  return (
    <>
      <ReportList reports={state.data.reports} onStatusChanged={onStatusChanged} />
      <RatingTable ratings={state.data.ratings} />
    </>
  );
}

/**
 * 報告の一覧と絞り込み。
 *
 * @param props.reports すべての報告
 * @param props.onStatusChanged 状態を変えられたときに呼ぶ
 */
function ReportList({
  reports,
  onStatusChanged,
}: {
  reports: ReportRow[];
  onStatusChanged: (id: string, status: ReportStatus) => void;
}) {
  // 最初は「未対応」だけを出す（対応が必要なものから見られるように）
  const [filter, setFilter] = useState<ReportFilter>({ status: "open", category: "all", questionId: "" });
  // useMemo ＝ 一覧か条件が変わったときだけ、絞り込みをやり直す
  const shown = useMemo(() => filterReports(reports, filter), [reports, filter]);

  return (
    <section aria-labelledby="admin-reports-heading" className="mb-10">
      <h2 id="admin-reports-heading" className="mb-3 text-xl font-bold text-navy">
        報告の一覧
      </h2>

      <div className="mb-4 flex flex-wrap items-end gap-4">
        <label className="flex flex-col text-sm">
          <span className="font-bold">状態</span>
          <select
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value as ReportFilter["status"] })}
            className="rounded-md border border-line bg-paper p-2"
          >
            <option value="all">すべて</option>
            {REPORT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {REPORT_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          <span className="font-bold">種類</span>
          <select
            value={filter.category}
            onChange={(e) => setFilter({ ...filter, category: e.target.value as ReportFilter["category"] })}
            className="rounded-md border border-line bg-paper p-2"
          >
            <option value="all">すべて</option>
            {REPORT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {REPORT_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col text-sm">
          <span className="font-bold">問題ID（途中まででも可）</span>
          <input
            type="search"
            value={filter.questionId}
            onChange={(e) => setFilter({ ...filter, questionId: e.target.value })}
            placeholder="例：alg-0001"
            className="rounded-md border border-line bg-paper p-2"
          />
        </label>
        <p role="status" className="text-sm text-sub">
          {shown.length}件（全{reports.length}件）
        </p>
      </div>

      {shown.length === 0 ? (
        <p className="text-sub">条件に合う報告はありません。</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((r) => (
            <li key={r.id}>
              <ReportItem report={r} onStatusChanged={onStatusChanged} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * 報告1件。状態を選ぶと、すぐにサーバーに保存する。
 *
 * @param props.report 報告
 * @param props.onStatusChanged 保存できたときに呼ぶ
 */
function ReportItem({
  report,
  onStatusChanged,
}: {
  report: ReportRow;
  onStatusChanged: (id: string, status: ReportStatus) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  /** 状態を保存する */
  async function change(status: ReportStatus) {
    setSaving(true);
    setError("");
    try {
      await updateReportStatus(report.id, status);
      onStatusChanged(report.id, status);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card as="article" data-testid={`admin-report-${report.id}`}>
      <header className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-bold">{report.questionId}</span>
        <span className="rounded-md border border-line px-2 py-0.5 text-sm">{REPORT_CATEGORY_LABELS[report.category]}</span>
        <span className="text-sm text-sub">{new Date(report.createdAt).toLocaleString("ja-JP")}</span>
        <label className="ml-auto flex items-center gap-2 text-sm">
          <span>状態</span>
          <select
            value={report.status}
            disabled={saving}
            onChange={(e) => change(e.target.value as ReportStatus)}
            className="rounded-md border border-line bg-paper p-1"
          >
            {REPORT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {REPORT_STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
      </header>
      {/* 利用者の文なので、文字としてそのまま表示する（ファイル先頭の説明）。改行は whitespace-pre-wrap で残す */}
      <p className="text-sm whitespace-pre-wrap">{report.comment === "" ? "（コメントなし）" : report.comment}</p>
      {error && (
        <p role="alert" className="mt-2 text-sm text-ng">
          {error}
        </p>
      )}
    </Card>
  );
}

/**
 * 問題ごとの平均評価と件数の表（平均の低い順）。
 *
 * @param props.ratings すべての評価
 */
function RatingTable({ ratings }: { ratings: { questionId: string; score: number }[] }) {
  const rows = useMemo(() => summarizeRatings(ratings), [ratings]);
  return (
    <section aria-labelledby="admin-ratings-heading">
      <h2 id="admin-ratings-heading" className="mb-3 text-xl font-bold text-navy">
        問題ごとの評価
      </h2>
      {rows.length === 0 ? (
        <p className="text-sub">まだ評価はありません。</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full max-w-xl border-collapse text-sm">
            <caption className="mb-2 text-left text-sub">平均の低い順（直したほうがよさそうな問題が上）</caption>
            <thead>
              <tr className="border-b-2 border-line text-left">
                <th scope="col" className="py-2 pr-4">
                  問題ID
                </th>
                {/* 数の列（平均・件数）は、見出しも数も中央にそろえる（ほかの表と同じ考え。packages/ui/src/table-layout.ts。2026-12-03） */}
                <th scope="col" className="py-2 pr-4 text-center whitespace-nowrap">
                  平均（星）
                </th>
                <th scope="col" className="py-2 text-center whitespace-nowrap">
                  件数
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.questionId} className="border-b border-line">
                  <td className="py-2 pr-4 whitespace-nowrap">{r.questionId}</td>
                  <td className="py-2 pr-4 text-center tabular-nums">{r.average.toFixed(1)}</td>
                  <td className="py-2 text-center tabular-nums">{r.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
