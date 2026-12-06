/*
  ================================================================
  /record：この端末に残っている記録（受けた回と得点）
  ================================================================
  記録はブラウザの localStorage にだけあり、サーバーにはありません（src/lib/use-guest-records.ts）。
  中身はブラウザ側の部品 GuestRecordList（回の記録）と SingleRecordSection（1問ずつの記録。2026-11-30）が読みます。
  いちばん下の BackupSection は、記録をファイルに保存し、ファイルから入れ直す欄です（G-1。2026-12-06）。
  1問ずつの記録の欄には、出してよい問題の一覧（ID・分野・題。正解は入らない）を、このページ（サーバー）が作って渡します
  （「◯問中 ◯問を解いた」の総数と、間違えた問題の題・分野を出すため）。
  利用者ごとに中身が違うページなので、公開したあとも検索には載せません（noindex）。sitemap.xml にも入れません。
*/

import type { Metadata } from "next";

import { LinkList, TitleBar } from "@study-shiken/ui/MobileParts";

import { BackupSection } from "@/components/BackupSection";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { GuestRecordList, LOCAL_NOTE } from "@/components/GuestRecordList";
import { SingleRecordSection } from "@/components/single/SingleRecordSection";
import { PageHeader } from "@/components/ui/Card";
import { PORTAL_ORIGIN, PRIVACY_URL, TERMS_URL } from "@/lib/brand";
import { loadSingleCatalog } from "@/lib/questions.server";

/*
  説明（description）も、このページ用の文にします。書かないと layout.tsx のサイトの説明がそのまま入り、
  トップページと同じ説明のページになるためです（検索には出さないページでも、SNS で共有されたときに出る）。
  正規の URL（canonical）は付けません。検索に出さない（noindex）ページなので、要らないためです。
*/
export const metadata: Metadata = {
  title: "この端末の記録",
  description: "この端末のブラウザに残っている、共通テスト「情報Ⅰ」の模擬試験・論点の練習の得点と、1問ずつ解いた記録です。",
  robots: { index: false, follow: false },
};

/** 記録のページ */
export default function RecordPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 mob:pt-0">
      {/*
        スマホ・タブレットの見た目のときだけ、上に残るすりガラスの題の帯（左に「＜」でトップへ。packages/ui/src/MobileParts.tsx の TitleBar）。
        帯の題は見た目だけ（読み上げでは下の h1 を読む）。パンくずは、帯の「＜」と役割が重なるので、スマホの見た目では隠す。
      */}
      <TitleBar title="記録" backHref="/" backLabel="トップへ戻る" />
      <div className="mob:hidden">
        <Breadcrumbs items={[{ name: "トップ", href: "/" }, { name: "記録", href: "/record" }]} />
      </div>
      <PageHeader title="この端末の記録" description="1問ずつ解いた記録と、これまでに解いた回の得点です。" />
      {/* 「端末の中だけ」の説明は、ここに1回だけ書く（下の2つの欄には書かない。2026-11-30） */}
      <p className="mb-6 text-sm text-sub" data-testid="local-note">
        {LOCAL_NOTE}
      </p>
      <section aria-labelledby="single-record-title" className="mb-10">
        <h2 id="single-record-title" className="section-title mb-2">
          1問ずつの記録
        </h2>
        <SingleRecordSection catalog={loadSingleCatalog()} />
      </section>
      <section aria-labelledby="set-record-title">
        <h2 id="set-record-title" className="section-title mb-2">
          模擬試験・論点の練習の記録
        </h2>
        <p className="mb-2 text-sm text-sub">これまでに解いた回と得点です（新しい順）。</p>
        <GuestRecordList allowClear showNote={false} />
      </section>
      {/*
        記録の引っ越し・バックアップ（G-1。docs/spec/17-growth.md）。記録の一覧を見たあとに使うものなので、下のほうに置く。
        id="backup" があるので、ホームの「あなたの欄」から /record#backup でここへ来られる。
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
              { href: "/practice", label: "論点の練習の一覧", icon: "practice" },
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
