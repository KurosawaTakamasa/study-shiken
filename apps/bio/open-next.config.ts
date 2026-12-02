/*
  OpenNext（Next.js を Cloudflare Workers で動かす変換の道具）の設定（高校生物 演習。入口〈apps/portal〉・AWS AI と同じ形）。
  incrementalCache … "use cache" やページの作り置きの結果をしまう場所。R2（Cloudflare のファイルの保存場所）を使う。
    何も指定しないと、Cache Components を使うページの処理が止まったまま返ってこなかった（2026-12-02 の試作。
    OpenNext の GitHub の課題 #1518 にも同じ報告がある）。
  queue … 古くなった作り置きを、裏で作り直すためのしくみ。ここでは Worker の中のメモリで行う（入口と同じ）。
*/
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import r2IncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

export default defineCloudflareConfig({
  incrementalCache: r2IncrementalCache,
  queue: memoryQueue,
});
