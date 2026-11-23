/*
  ================================================================
  シェアのカード（ShareCard）をサーバー側で読む（M12。docs/spec/03-features.md 7章）
  ================================================================
  シェアのページ（/share/[shareId]）と、その画像（/share/[shareId]/image）が使います。
  サーバー側でだけ使います（"server-only"）。

  ■ サーバー側で Amplify Data を呼ぶ（@aws-amplify/adapter-nextjs）
    これまでの画面は、ブラウザから Amplify Data を呼んでいました（src/lib/api.ts）。
    シェアのページは、X などが URL を読みに来たときに、ページの <head> に画像の URL などが
    最初から入っている必要があるので（OGP）、サーバーでカードを読んでからページを作ります。

    サーバーで呼ぶには、Next.js 用のアダプター（adapter-nextjs）を使います。
      createServerRunner … サーバーで Amplify を動かすための「実行の場」を作る関数（runWithAmplifyServerContext）を返す
      generateServerClientUsingReqRes … サーバー用の API の道具（client）を作る
    runWithAmplifyServerContext に nextServerContext: null を渡すと、Cookie（ログイン情報）を読まず、
    「ゲスト用の一時的な権限」（identityPool の未ログインの役割）で呼びます。
    カードはだれでも読めるもの（認可ルールで guest に read を許している）なので、ゲストとして読めば十分で、
    見ている人のログイン情報は使いません（使うと、人ごとに違う処理になり、取り違えのおそれも出るため）。

  ■ 一覧は読めない
    ShareCard の認可ルールは get（ID を指定して1件）だけで、list（一覧）はありません（amplify/data/resource.ts）。
    ID を知っている人だけがカードを開けます。
*/
import "server-only";

import { createServerRunner } from "@aws-amplify/adapter-nextjs";
import { generateServerClientUsingReqRes } from "@aws-amplify/adapter-nextjs/api";
import { connection } from "next/server";
import { cache } from "react";

import type { Schema } from "../../amplify/data/resource";
import outputs from "../../amplify_outputs.json";
import { isShareId, parseShareCard, type ShareCardContent } from "../../shared/share-card";

// どちらも、このファイルが最初に読み込まれたときに1回だけ作る（リクエストごとに作り直さない）
const { runWithAmplifyServerContext } = createServerRunner({ config: outputs });
const client = generateServerClientUsingReqRes<Schema>({ config: outputs });

/**
 * カードを1件読む。ない・形が違う ID・中身が壊れているときは null。
 *
 * React の cache ＝ 1回のリクエストの中で、同じ引数の呼び出しを1回にまとめるしくみ。
 * ページ本体と generateMetadata（<head> の中身を作る関数）の両方がカードを読むので、
 * DB への問い合わせが2回にならないようにしています。リクエストをまたいで覚えることはしません
 * （カードは上書きされることがあるため、毎回新しい値を読む）。
 *
 * @param shareId URL から来たカードの ID（だれでも書き換えられる値として扱う）
 */
export const getShareCard = cache(async (shareId: string): Promise<ShareCardContent | null> => {
  /*
    connection() ＝「ここから先は、見に来た人がいるときに動かす」という印（Next.js の Cache Components）。
    Amplify は問い合わせのたびに毎回違う値（randomUUID など）を作るので、印がないと、
    Next.js がビルドのときに前もって作ろうとして「毎回変わる値がある」とエラーにするため。
    カードは上書きされることもあるので、もともと見に来たときに読むものです。
  */
  await connection();
  // 形の違う ID は、DB に問い合わせる前に断る（むだな問い合わせを減らすため）
  if (!isShareId(shareId)) return null;
  const res = await runWithAmplifyServerContext({
    nextServerContext: null,
    operation: (contextSpec) =>
      client.models.ShareCard.get(
        contextSpec,
        { id: shareId },
        {
          authMode: "identityPool",
          // 表示に使う項目だけ読む（ttl・作った日時などは要らない）
          selectionSet: ["mode", "score", "correctCount", "total", "streak", "daysToExam"],
        },
      ),
  });
  if (res.errors && res.errors.length > 0) {
    // 読めないときはエラーにする（404 と区別して、失敗に気づけるように。中身は人の情報を含まない）
    throw new Error(`カードを読めませんでした：${res.errors[0].message}`);
  }
  return res.data ? parseShareCard(res.data) : null;
});
