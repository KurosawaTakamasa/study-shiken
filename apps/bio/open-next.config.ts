/*
  OpenNext（Next.js を Cloudflare Workers で動かす変換の道具）の設定（高校生物 演習。入口〈apps/portal〉・AWS AI と同じ形）。
  incrementalCache … "use cache" やページの作り置きの結果をしまう場所。R2（Cloudflare のファイルの保存場所）を使う。
    何も指定しないと、Cache Components を使うページの処理が止まったまま返ってこなかった（2026-12-02 の試作。
    OpenNext の GitHub の課題 #1518 にも同じ報告がある）。
  withRegionalCache … R2 の前に、データセンターごとの Cache API（Cloudflare の各拠点にある、Worker から使える一時置き場）を置く
    （2026-12-02 の SEO の確認で、トップページの応答の速さを見直して足した。https://opennext.js.org/cloudflare/caching）。
    同じ拠点に来た2回目からは、遠くの R2 まで読みに行かずに済みます。mode: "long-lived" ＝ ビルドのときに作ったページは、
    最長30分、拠点の置き場から返す（裏で R2 の中身と見比べて更新する）。
    ■ 利用者ごとのデータが別の人に見えないか（CLAUDE.md の Next.js の注意）
      ここに置かれるのは、R2 に置いているものと同じ「作り置き」だけです。作り置きになるのは、ビルドのときに作ったページの外枠と、
      "use cache" を付けた「だれが見ても同じデータ」だけで、ログイン情報や利用者ごとのデータ（cookies() を読む部分。<Suspense> の中）は、
      作り置きにならず、見に来たときに毎回作ります。置き場の場所が増えるだけで、何を置くかは変わらないので、新しい危険は増えません。
    ■ 古いものが残らないか
      置き場の鍵にはビルドごとの番号（BUILD_ID）が入るので、新しい版を出すと、前の版の作り置きは使われなくなります。
      このアプリでは revalidateTag・revalidatePath（作り置きを途中で消すしくみ）を使っていないので、tag cache・cache purge は要りません。
    ■ enableCacheInterception（Next.js を通さずに作り置きを返す近道）は使わない
      OpenNext の説明に「PPR（Cache Components）を使うときは false にする」とあるためです。
  queue … 古くなった作り置きを、裏で作り直すためのしくみ。ここでは Worker の中のメモリで行う（入口と同じ）。
*/
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import { withRegionalCache } from "@opennextjs/cloudflare/overrides/incremental-cache/regional-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: "long-lived" }),
  queue: memoryQueue,
});
