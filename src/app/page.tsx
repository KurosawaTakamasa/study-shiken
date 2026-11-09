/*
  ================================================================
  トップページ（/）
  ================================================================
  今は仮のページです。受験日のカウントダウン（M9）と、3つの出題モード（M3）への入口を置き、
  M5 で本番のトップページを作ります。
  このページ自体はサーバーで作りますが、カウントダウンはログイン状態・今日の日付・localStorage を読むので、
  ブラウザで動く部品（ExamCountdown。"use client"）にしています。
  開発中だけ、問題のプレビュー画面へのリンクを表示します。
*/

import Link from "next/link";

import { ExamCountdown } from "@/components/mypage/ExamCountdown";

export default function Home() {
  // 本番かどうか（/preview は本番では 404 なので、リンクも出さない）
  const isDev = process.env.NODE_ENV !== "production";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-16">
      <h1 className="mb-2 text-2xl font-bold text-navy">科目B演習（仮称）</h1>
      <p className="mb-6 text-sub">基本情報技術者試験 科目B の演習アプリです。本番の CBT に近い画面で問題を解けます。</p>
      {/* 受験日のカウントダウン（03-features.md 4-3）。トップページでは1行の形（compact）で出す */}
      <ExamCountdown variant="compact" />
      {/* 3つの出題モードへの入口（03-features.md 3章）。トップページの本番のデザインは M5 で作る */}
      <ul className="mb-8 grid gap-3 sm:grid-cols-3">
        {[
          { href: "/mock", title: "模擬試験", text: "本番と同じ20問・100分" },
          { href: "/practice", title: "練習", text: "5問だけの短い練習" },
          { href: "/single", title: "1問ずつ", text: "分野・難易度を選んで1問ずつ（有料会員）" },
        ].map((m) => (
          <li key={m.href}>
            <Link
              href={m.href}
              className="block h-full rounded-md border border-line bg-paper px-4 py-3 hover:border-navy"
            >
              <span className="block font-bold text-navy">{m.title}</span>
              <span className="text-sm text-sub">{m.text}</span>
            </Link>
          </li>
        ))}
      </ul>
      {isDev && (
        // Link ＝ Next.js のリンク部品。画面全体を読み込み直さずに移動できる
        <Link href="/preview" className="text-navy underline">
          問題プレビュー（開発用）
        </Link>
      )}
    </main>
  );
}
