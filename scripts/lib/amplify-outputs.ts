/*
  ================================================================
  amplify_outputs.json（バックエンドの接続情報）を読む
  ================================================================
  `npx ampx sandbox` を起動すると、プロジェクトの一番上に amplify_outputs.json ができます。
  ここには、テーブル名（amplify/backend.ts の addOutput で出力したもの）や、
  ログインのしくみ（Cognito のユーザープール）の ID が入っています。
  環境ごとに中身が違うので、Git には入れません（.gitignore）。
*/

import fs from "node:fs";
import path from "node:path";

import { z } from "zod";

/** スクリプトが使う項目だけの形のルール */
const outputsSchema = z.object({
  auth: z.object({ user_pool_id: z.string(), aws_region: z.string() }).loose(),
  custom: z
    .object({
      backendType: z.string(),
      branchName: z.string().optional(), // M3 のあとに追加した項目なので、古いファイルにはない
      tables: z.object({
        Question: z.string(),
        QuestionKey: z.string(),
        ExamSet: z.string(),
        Entitlement: z.string(),
        ExamSession: z.string().optional(),
        AnswerHistory: z.string().optional(),
        PassPurchase: z.string().optional(),
        ProcessedStripeEvent: z.string().optional(),
      }),
    })
    .loose(),
});

export type AmplifyOutputs = z.infer<typeof outputsSchema>;

/**
 * amplify_outputs.json を読む。
 *
 * @param file ファイルの場所。省略したらプロジェクトの一番上の amplify_outputs.json
 * @throws ファイルがない・形が違うときはエラー（sandbox を起動していない、など）
 */
export function readAmplifyOutputs(file = path.join(process.cwd(), "amplify_outputs.json")): AmplifyOutputs {
  if (!fs.existsSync(file)) {
    throw new Error(`${file} がありません。先に \`npx ampx sandbox\` を起動してください。`);
  }
  return outputsSchema.parse(JSON.parse(fs.readFileSync(file, "utf8")));
}
