"use client";
/*
  ================================================================
  PortalMyPage：入口のマイページの「ログインの確認とデータの読み込み」（2026-11-29 docs/spec/10-multi-exam.md 9-11）
  ================================================================
  ログイン状態（src/lib/use-auth-status.ts）で出し分けます。
    確かめている途中 … 「読み込んでいます…」
    ゲスト           … ログインの案内
    ログイン中       … API の操作 getPortalOverview から本人の状況を読み、OverviewView で表示する
                       （今日のまとめ・試験ごとの状況の一覧。2026-12-05 に組み直した。OverviewView.tsx の説明）。
                       その下に「アカウントの設定」（/mypage/account）へのリンク

  "use client" にしているのは、ログイン状態を読み、本人の記録をブラウザから API に問い合わせるためです。
  利用者ごとのデータなので、サーバーで HTML を作るときには読みません（CLAUDE.md の Next.js 16 の注意：
  ある人のデータが、キャッシュを通して別の人に見えてしまわないように）。
  だれの記録を返すかは API がログインの印（cookie）で決めるので、この画面から他人の記録を読むことはできません。
*/

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { StudyDiarySection } from "@study-shiken/ui/diary/StudyDiarySection";
import { Icon } from "@study-shiken/ui/icons";
import { LINK_ROW, LinkList } from "@study-shiken/ui/MobileParts";

import { jstDate } from "../../../../fe/shared/date";
import type { PortalOverview } from "../../../../fe/shared/portal-overview";

import { LinkButton } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Card";
import { LEGAL_LINKS } from "@/lib/brand";
import { examShortLabel, isRecordedExam } from "@/lib/mypage-format";
import { fetchPortalOverview } from "@/lib/portal-backend";
import { signOutUser, useAuthStatus } from "@/lib/use-auth-status";

import { AvatarSection } from "./AvatarSection";
import { ExamDatesSection } from "./ExamDatesSection";
import { OverviewView } from "./OverviewView";

/**
 * 学習日記の「試験ごとの内わけ」に出す、試験の短い名前（例 "fe" → 基本情報）。
 * 入口の一覧にない ID（これから増える試験など）は、ID のまま出す（空にして行が分からなくならないように）。
 * 部品の外に置くのは、描くたびに新しい関数を作らないためです。
 *
 * @param exam 試験の ID
 * @returns 画面に出す短い名前
 */
function diaryExamLabel(exam: string): string {
  return isRecordedExam(exam) ? examShortLabel(exam) : exam;
}

/**
 * マイページの中身（ログインの確認・データの読み込み・表示の出し分け）。
 *
 * @returns 状態に合わせた表示
 */
export function PortalMyPage() {
  const status = useAuthStatus();
  /*
    読んだデータと、読んだときの日時（now）を組にして持つ。
    now は「今日」「3日前」を数えるのに使う（OverviewView）。画面を描くたびに Date.now() を呼ぶと、
    描くたびに値が変わる「純粋でない」描き方になる（React の決まりでは、描く処理は同じ入力なら同じ結果にする）ので、
    データを受け取った時点の日時を、データといっしょに覚えておく。
  */
  const [loaded, setLoaded] = useState<{ overview: PortalOverview; now: Date } | null>(null);
  const [error, setError] = useState("");

  // ログインしていると分かったら、本人の状況を読む
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない（離れたあとに状態を変えないため）
    fetchPortalOverview()
      .then((o) => !cancelled && setLoaded({ overview: o, now: new Date() }))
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
          基本情報・支援士・AWS 認定の各サイトで共通のアカウントです。試験ごとの正答率や苦手な分野、合格の目安までの距離をまとめて見られます。登録は無料です。
        </p>
        <LinkButton href="/login?next=%2Fmypage">ログイン・新規登録</LinkButton>
      </Notice>
    );
  }
  /*
    ログイン中は、学習の状況の下に「アカウントの設定」へのリンクを置く。
    学習の状況が読めなかったときもパスワードなどは変えられるように、データの有無にかかわらず出す。
  */
  let body;
  if (error) {
    body = (
      <Notice kind="error" title="読み込めませんでした">
        <p>{error}</p>
      </Notice>
    );
  } else if (!loaded) {
    body = <p className="text-sub">学習の状況を読み込んでいます…</p>;
  } else {
    body = (
      <>
        {/* 自分のアイコンの画像（2026-12-14。AvatarSection.tsx） */}
        <AvatarSection />
        <OverviewView overview={loaded.overview} now={loaded.now} />
        {/* 試験ごとの受験日（2026-12-14。ExamDatesSection.tsx） */}
        <ExamDatesSection initial={loaded.overview.examDates ?? []} today={jstDate(loaded.now)} />
        {/*
          学習日記（2026-12-14。すべての試験のサイトと同じ日記。部品は packages/ui/src/diary/StudyDiarySection.tsx）。
          入口では試験をしぼらず（exam を渡さない）、解いた数の合計と、試験ごとの内わけを出す。
          内わけの試験の名前は、入口の短い表示名（mypage-format.ts の examShortLabel）を使う。
        */}
        <StudyDiarySection examLabel={diaryExamLabel} />
      </>
    );
  }
  return (
    <div className="space-y-8">
      {body}
      {/* PC の見た目：小さな見出しとリンク。スマホ・タブレットの見た目では、かわりに下の行の一覧（MobileLinks）を出す */}
      <div className="mob:hidden">
        <AccountLink />
      </div>
      <MobileLinks />
    </div>
  );
}

/**
 * スマホ・タブレットの見た目のときの、行の一覧（note のマイページの下の「文字と ＞ の行」の形。2026-12-06）。
 * 今メニューやフッターにある行き先だけを並べる（新しいページは作らない）。学習の状況が読めなかったときも出す
 * （パスワードの変更やログアウトは、いつでもできるように）。
 */
function MobileLinks() {
  const router = useRouter();
  return (
    <div className="hidden mob:block">
      <LinkList
        label="設定とサイトの案内"
        groups={[
          [
            { href: "/mypage/account", label: "アカウントの設定", icon: "gear" },
            { href: "/mypage/account#display", label: "表示の設定", icon: "display" },
          ],
          [
            { href: "/#home-news", label: "お知らせ", icon: "bell" },
            { href: "/about", label: "運営者について", icon: "info" },
            ...LEGAL_LINKS.map((l) => ({ href: l.href, label: l.label, icon: "doc" as const })),
          ],
          [
            {
              label: "ログアウト",
              // ログアウトは移動ではなく操作なので、リンクではなくボタンにする（見た目は行と同じ LINK_ROW）
              action: (
                <button
                  type="button"
                  className={`${LINK_ROW} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel`}
                  onClick={async () => {
                    await signOutUser();
                    // ログアウトしたら、トップへ戻る（ヘッダーのログアウトと同じ。HeaderAuth.tsx）
                    router.push("/");
                  }}
                >
                  <Icon name="logout" size={22} className="text-sub" />
                  <span className="flex-1">ログアウト</span>
                </button>
              ),
            },
          ],
        ]}
      />
    </div>
  );
}

/**
 * 「アカウントの設定」（/mypage/account）へのリンク。パスワードと登録メールアドレスの変更の画面です。
 *
 * @returns 小さな見出しと説明とリンク
 */
function AccountLink() {
  return (
    <section aria-labelledby="mypage-account" className="border-t border-line pt-6 text-sm">
      <h2 id="mypage-account" className="mb-1 font-bold text-sub">
        アカウントの設定
      </h2>
      <p className="mb-1 text-sub">パスワードと登録メールアドレスを変えられます（基本情報・支援士・AWS 認定の各サイトと共通）。</p>
      <Link
        href="/mypage/account"
        className="inline-flex min-h-11 items-center text-navy underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel"
      >
        アカウントの設定へ
      </Link>
    </section>
  );
}
