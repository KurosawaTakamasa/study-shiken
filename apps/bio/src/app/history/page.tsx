/*
  ================================================================
  /history：この端末の記録
  ================================================================
  解いた結果は、サーバーではなく、この端末（ブラウザ）の localStorage にだけ残しています（src/lib/history.ts）。
  中身は利用者ごとに違うので、検索には載せません（noindex）。一覧の部品はブラウザで動く HistoryView（回の記録）と、
  SingleRecordSection（1問ずつの記録。2026-11-30）、いちばん下の BackupSection（記録をファイルに保存し、入れ直す欄。G-1。2026-12-06）です。1問ずつの記録の欄には、出してよい問題の一覧（ID・分野・テーマ。正解は入らない）を、
  このページ（サーバー）が作って渡します（「◯問中 ◯問を解いた」の総数と、間違えた問題のテーマ・分野を出すため）。
*/

import type { Metadata } from "next";

import { LinkList, TitleBar } from "@study-shiken/ui/MobileParts";

import { BackupSection } from "@/components/BackupSection";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HistoryView } from "@/components/HistoryView";
import { SingleRecordSection } from "@/components/single/SingleRecordSection";
import { PageHeader } from "@/components/ui/Card";
import { PORTAL_ORIGIN, PRIVACY_URL, TERMS_URL } from "@/lib/brand";
import { loadSingleCatalog } from "@/lib/questions.server";
import { noindexMetadata } from "@/lib/seo";

/*
  人ごと（この端末ごと）の記録のページなので、検索には載せない（noindex。src/lib/seo.ts の noindexMetadata）。
  サーバーで作る HTML には記録がなく、だれが開いても中身のない同じページに見えるためです。
*/
export const metadata: Metadata = noindexMetadata({
  title: "この端末の記録",
  description: "高校生物 演習で解いた模擬試験・章別の練習の結果と、1問ずつ解いた記録を、この端末（ブラウザ）の中にだけ保存して見られるページです。",
});

/** この端末の記録のページ */
export default function HistoryPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 mob:pt-0">
      {/*
        スマホ・タブレットの見た目のときだけ、上に残るすりガラスの題の帯（左に「＜」でトップへ。packages/ui/src/MobileParts.tsx の TitleBar）。
        帯の題は見た目だけ（読み上げでは下の h1 を読む）。パンくずは、帯の「＜」と役割が重なるので、スマホの見た目では隠す。
      */}
      <TitleBar title="記録" backHref="/" backLabel="トップへ戻る" />
      <div className="mob:hidden">
        <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "記録", href: "/history" }]} />
      </div>
      <PageHeader
        title="この端末の記録"
        description="解いた結果は、この端末（ブラウザ）の中にだけ保存しています。サーバーには送っていないので、ほかの端末やブラウザからは見えません。ブラウザのサイトのデータを消すと、記録も消えます。"
      />
      <section aria-labelledby="single-record-title" className="mb-10">
        <h2 id="single-record-title" className="section-title mb-2">
          1問ずつの記録
        </h2>
        <SingleRecordSection catalog={loadSingleCatalog()} />
      </section>
      <section aria-labelledby="set-record-title">
        <h2 id="set-record-title" className="section-title mb-2">
          模擬試験・章別の練習の記録
        </h2>
        <HistoryView />
      </section>
      {/*
        記録の引っ越し・バックアップ（G-1。docs/spec/17-growth.md）。記録の一覧を見たあとに使うものなので、下のほうに置く。
        id="backup" があるので、ホームの「あなたの欄」から /history#backup でここへ来られる。
      */}
      <div className="mt-10">
        <BackupSection />
      </div>
      {/*
        スマホ・タブレットの見た目のときだけ出す、文字と「＞」の行の一覧（note のマイページの下の一覧の形。LinkList）。
        このサイトはログインがないので、この記録のページを「マイページ」の代わりにして、よく使うページへの入口をまとめる。
        今あるページへのリンクだけ（新しい機能は作らない）。PC の見た目では、ヘッダーとフッターに同じリンクがあるので出さない。
      */}
      <div className="mt-10 hidden mob:block">
        <LinkList
          label="ほかのページ"
          groups={[
            [
              { href: "/mock", label: "模擬試験の一覧", icon: "exam" },
              { href: "/practice", label: "章別の練習の一覧", icon: "practice" },
              { href: "/single", label: "1問ずつ解く", icon: "single" },
              { href: "/words", label: "用語を覚える", icon: "words" },
            ],
            [
              { href: "/articles", label: "解説記事", icon: "article" },
              { href: PORTAL_ORIGIN, label: "スタディしけんのトップ（ほかの試験）", icon: "grid" },
              { href: TERMS_URL, label: "利用規約", icon: "doc" },
              { href: PRIVACY_URL, label: "プライバシーポリシー", icon: "doc" },
            ],
          ]}
        />
      </div>
    </main>
  );
}
