/*
  /sme/articles：診断士の試験対策記事の一覧。
  2026-12-26 に、記事を1本ずつのページ（[slug]/page.tsx）に分けた。
  前に使っていた住所（/sme/articles#week など）で来た人が困らないよう、一覧の該当する行に同じ id を付けている。
*/
import { PageHeader } from "@study-shiken/ui/Card";
import { Icon } from "@study-shiken/ui/icons";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { publicPage } from "@/lib/seo";
import { SME_ARTICLES } from "@/lib/sme-articles";
import { Tile } from "../Tile";

export const metadata = publicPage(
  "/sme/articles",
  "中小企業診断士の試験対策記事",
  "中小企業診断士第1次試験の試験対策記事の一覧です。試験の概要、科目合格と免除、合格率、20年分の出題傾向、勉強の始め方、過去問の使い方を読めます。",
);

/** 前の住所の # の後ろ（記事の名前 → 前の id） */
const OLD_ID: Record<string, string> = { "first-week": "week", kakomon: "past", ansoff: "strategy" };

export default function Articles() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-10">
      <Breadcrumbs
        items={[
          { name: "トップ", href: "/" },
          { name: "中小企業診断士", href: "/sme" },
          { name: "試験対策記事", href: "/sme/articles" },
        ]}
      />
      <div className="mt-6">
        <PageHeader
          eyebrow="中小企業診断士 第1次試験"
          title="中小企業診断士の試験対策記事"
          description="試験のしくみ、合格率や出題傾向のデータ、勉強の進め方をまとめています。はじめての方は、上から順に読むのがおすすめです。"
        />
      </div>
      <ul className="grid gap-4">
        {SME_ARTICLES.map((a) => (
          <li key={a.slug} id={OLD_ID[a.slug]} className="scroll-mt-24">
            <Tile href={"/sme/articles/" + a.slug} badge={<Icon name="article" size={20} />} title={a.heading} meta={a.kind} />
            <p className="mt-2 px-1 text-sm leading-6 text-sub">{a.description}</p>
          </li>
        ))}
      </ul>
      <div className="mt-10">
        <Tile href="/sme" badge={<Icon name="home" size={20} />} title="中小企業診断士のトップに戻る" meta="練習問題と模擬試験" />
      </div>
    </main>
  );
}
