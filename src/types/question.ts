/*
  画面側（src/ の中）から問題の型を使うための入口です。
  型の本体は shared/types/question.ts にあります（画面・Lambda・スクリプトで同じ型を使うため）。
  ここでは、それをそのまま「再エクスポート」（読み込んだものを、もう一度外へ公開すること）しているだけです。
  画面のコードでは import { QuestionBody } from "@/types/question" と書けます。
*/
export * from "../../shared/types/question";
