/*
  論点の記事（科目ごとのファイル keizai.tsx など）の形。
  科目ごとに1ファイルに分けるのは、題名・説明・本文を1か所で直せるようにし、1つのファイルが長くなりすぎないようにするため。
*/
import type { ReactNode } from "react";
import type { SmeArticle } from "@/lib/sme-articles";

/** 記事の本文と、そのまわりに出すもの */
export type Body = {
  content: ReactNode;
  /** 目次。[見出しの id, 見出し] */
  toc?: [id: string, title: string][];
  /** 出典。[資料の名前, URL] */
  sources?: [label: string, url: string][];
  /** よくある質問（画面と構造化データの両方に使う） */
  faq?: { q: string; a: string }[];
};

/** 論点の記事1本。一覧の情報と本文をまとめて持つ */
export type TopicArticle = SmeArticle & { subject: string; date: string; body: Body };
