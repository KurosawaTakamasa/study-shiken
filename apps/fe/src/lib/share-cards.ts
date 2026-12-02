/*
  ================================================================
  シェアのカード（ShareCard）をサーバー側で読む（M12。docs/spec/03-features.md 7章）
  ================================================================
  シェアのページ（/share/[shareId]）と、その画像（/share/[shareId]/image）が使います。
  サーバー側でだけ使います（"server-only"）。

  ■ サーバー側で API を呼ぶ（Cloudflare 移行の CF-6）
    ほかの画面は、ブラウザから API を呼んでいます（src/lib/api.ts）。
    シェアのページは、X などが URL を読みに来たときに、ページの <head> に画像の URL などが
    最初から入っている必要があるので（OGP）、サーバーでカードを読んでからページを作ります。

    サーバーからは、共通の部品 callApiFromServer（packages/ui/src/api/server.ts）で、API の getShareCard を呼びます。
    callApiFromServer は、見ている人のログインの印（cookie）を送らず、ゲストとして呼びます。
    カードはだれでも読めるもので、ゲストとして読めば十分です（ログインの印を使うと、人ごとに違う処理になり、
    取り違えのおそれも出るため）。
    以前は Amplify のサーバー用の道具（runWithAmplifyServerContext と ShareCard.get）で読んでいました。

  ■ 一覧は読めない
    API には、ID を指定して1件読む getShareCard だけがあり、一覧を返す操作はありません。
    ID を知っている人だけがカードを開けます。期限（ttl）を過ぎたカードは、API が「ない」（null）として返します。
*/
import "server-only";

import { callApiFromServer } from "@study-shiken/ui/api/server";
import { connection } from "next/server";
import { cache } from "react";

import { isShareId, parseShareCard, type ShareCardContent } from "../../shared/share-card";

/**
 * カードを1件読む。ない・形が違う ID・中身が壊れているときは null。
 *
 * React の cache ＝ 1回のリクエストの中で、同じ引数の呼び出しを1回にまとめるしくみ。
 * ページ本体と generateMetadata（<head> の中身を作る関数）の両方がカードを読むので、
 * API への問い合わせが2回にならないようにしています。リクエストをまたいで覚えることはしません
 * （カードは上書きされることがあるため、毎回新しい値を読む）。
 *
 * @param shareId URL から来たカードの ID（だれでも書き換えられる値として扱う）
 */
export const getShareCard = cache(async (shareId: string): Promise<ShareCardContent | null> => {
  /*
    connection() ＝「ここから先は、見に来た人がいるときに動かす」という印（Next.js の Cache Components）。
    印がないと、Next.js がビルドのときに前もってページを作ろうとして、そのときに API を呼んでしまいます。
    カードはあとから作られ、上書きされることもあるので、見に来たときに読むものです。
  */
  await connection();
  // 形の違う ID は、API に問い合わせる前に断る（むだな問い合わせを減らすため。API の側でも同じく確かめる）
  if (!isShareId(shareId)) return null;
  /*
    API が読めなかったとき（つながらないなど）は、callApiFromServer が例外を投げます。
    それはそのまま投げて、404（ない）と区別し、失敗に気づけるようにします（中身は人の情報を含まない）。
  */
  const data = await callApiFromServer<unknown>("getShareCard", { id: shareId });
  // 届いた中身の形を、もう一度ここで確かめる（壊れた値で画面が落ちないように）
  return data ? parseShareCard(data) : null;
});
