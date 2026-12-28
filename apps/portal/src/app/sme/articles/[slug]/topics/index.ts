/*
  論点の記事を、試験の科目の順に1つの配列にまとめる。
  記事を足すときは、科目のファイルの配列に足すだけで、一覧・sitemap.xml・科目のページに出る。
*/
import { CHUSHO } from "./chusho";
import { HOUMU } from "./houmu";
import { JOHO } from "./joho";
import { KEIEI } from "./keiei";
import { KEIZAI } from "./keizai";
import type { TopicArticle } from "./types";
import { UNEI } from "./unei";
import { ZAIMU } from "./zaimu";

export const TOPIC_ARTICLES: readonly TopicArticle[] = [...KEIZAI, ...ZAIMU, ...KEIEI, ...UNEI, ...HOUMU, ...JOHO, ...CHUSHO];
