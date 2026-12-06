/*
  ================================================================
  X の「今日の1問」（夜 21:00 の枠）の配信の問題（本文と予定）を取り込む（S-2。docs/spec/18-sns-multi-exam.md）
  ================================================================
  答えのページ（src/app/q/[questionId]/）・その画像・Proxy（src/proxy.ts）から使います。
  ここで取り込むのは本文（bodies.generated.json）と配信の予定（queue.json）だけで、正解・解説は入れません
  （正解・解説は src/lib/sns-keys.server.ts。Proxy やブラウザに届く部品に、正解が入らないようにするため）。

  ■ ファイルを fs で読まずに、import で取り込む理由
    このサイトのサーバーが動く Cloudflare Workers には、ディスクがありません。JSON を import で読み込むと、
    ビルドのときにプログラムの中へ取り込まれるので、どこで動いても同じように読めます。
  ■ 問題を足したら
    content/sns/body・key に問題が入ったら、npm run content:build-sns（cert-core の scripts/build-sns.ts）で生成ファイルを作り直します。
*/

import type { SnsBody } from "@study-shiken/cert-core/sns";
import { createSnsContent } from "@study-shiken/cert-ui/sns";

import bodiesJson from "../../content/sns/bodies.generated.json";
import queueJson from "../../content/sns/queue.json";

/**
 * このサイトの配信の問題。生成ファイルの形は、作るスクリプトが cert-core の SnsBody の形にそろえている。
 * 問題がまだない間は空の配列（[]）で、TypeScript がその形を推し量れないので、unknown を通して SnsBody[] として扱う。
 */
export const SNS = createSnsContent("clf", bodiesJson as unknown as SnsBody[], queueJson);
