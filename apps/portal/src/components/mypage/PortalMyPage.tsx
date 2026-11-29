"use client";
/*
  ================================================================
  PortalMyPage：入口のマイページの「ログインの確認とデータの読み込み」（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  ログイン状態（src/lib/use-auth-status.ts）で出し分けます。
    確かめている途中 … 「読み込んでいます…」
    ゲスト           … ログインの案内
    ログイン中       … Lambda getPortalOverview から本人の状況を読み、OverviewView で表示する

  "use client" にしているのは、ログイン状態を読み、本人の記録をブラウザから Lambda に問い合わせるためです。
  利用者ごとのデータなので、サーバーで HTML を作るときには読みません（CLAUDE.md の Next.js 16 の注意：
  ある人のデータが、キャッシュを通して別の人に見えてしまわないように）。
  だれの記録を返すかは Lambda がログイン情報で決めるので、この画面から他人の記録を読むことはできません。
*/

import { useEffect, useState } from "react";

import type { PortalOverview } from "../../../../fe/shared/portal-overview";

import { LinkButton } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Card";
import { fetchPortalOverview } from "@/lib/portal-backend";
import { useAuthStatus } from "@/lib/use-auth-status";

import { OverviewView } from "./OverviewView";

/**
 * マイページの中身（ログインの確認・データの読み込み・表示の出し分け）。
 *
 * @returns 状態に合わせた表示
 */
export function PortalMyPage() {
  const status = useAuthStatus();
  const [overview, setOverview] = useState<PortalOverview | null>(null);
  const [error, setError] = useState("");

  // ログインしていると分かったら、本人の状況を読む
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない（離れたあとに状態を変えないため）
    fetchPortalOverview()
      .then((o) => !cancelled && setOverview(o))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : "学習の状況を読み込めませんでした。"));
    return () => {
      cancelled = true;
    };
  }, [status]);

  if (status === "configuring") return <p className="text-sub">読み込んでいます…</p>;
  if (status === "unauthenticated") {
    return (
      <Notice kind="info" title="ログインすると、マイページを使えます" data-testid="mypage-login">
        <p className="mb-3">
          基本情報 科目B・AWS AI プラクティショナーで共通のアカウントです。試験ごとの正答率や苦手な分野、合格の目安までの距離をまとめて見られます。登録は無料です。
        </p>
        <LinkButton href="/login?next=%2Fmypage">ログイン・新規登録</LinkButton>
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
  if (!overview) return <p className="text-sub">学習の状況を読み込んでいます…</p>;
  return <OverviewView overview={overview} />;
}
