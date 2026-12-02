/*
  ================================================================
  問題の分類の一覧を作り直す（npm run content:build-summaries）
  ================================================================
  content/questions/body/ の問題本文から、分野・細かい分野・難易度だけを取り出して、
  content/sets/question-summaries.generated.json に書き出します（くわしくは scripts/lib/question-summaries.ts）。

  ■ いつ実行するか
    問題を足したとき・問題の分野や難易度を直したとき。
    npm run content:build-sets（セットを組む）を実行したときは、そちらでも一緒に作り直すので、要りません。
    実行し忘れると、scripts/lib/question-summaries.test.ts（問題本文とファイルを比べるテスト）が失敗して気づけます。
  「〜.generated.json」は、このスクリプトが作るファイルです。手では書き換えません。
*/

import path from "node:path";

import { questionBodySchema } from "../shared/types/question-schema";

import { BODY_DIR, QUESTION_SUMMARIES_FILE, listJsonNames, readJson } from "./lib/content-files";
import { writeQuestionSummaries } from "./lib/question-summaries";

// 問題本文を読み、形を確かめる（正解・解説のファイルは読まない）
const bodies = listJsonNames(BODY_DIR).map((n) => questionBodySchema.parse(readJson(path.join(BODY_DIR, `${n}.json`))));
const count = writeQuestionSummaries(bodies);
console.log(`問題 ${count} 問の分類を、${path.relative(process.cwd(), QUESTION_SUMMARIES_FILE)} に書き出しました。`);
