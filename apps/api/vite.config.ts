/*
  API の Worker を組み立てる（ひとつのファイルにまとめる）ための Vite の設定（2026-12-02 に cf の形へ）。
  cf dev・cf build・cf deploy は、この Cloudflare の Vite の拡張（@cloudflare/vite-plugin）で Worker を組み立てます。
  Worker の名前・入口・D1 などの設定は、拡張が cloudflare.config.ts から読みます（ここには書かない）。
  wrangler で組み立てる方式もありますが、cf（1.0.0-rc.7）はこのリポジトリのように道具を一番上の node_modules に
  まとめて入れる形（npm workspaces）では wrangler を見つけられないため、Vite の方式にしています。
*/
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

/*
  手元の開発（cf dev）の待ち受けのポートは 8787 に決める（Vite の既定の 5173 ではなく）。
  画面のアプリ（next dev）は API_ORIGIN の既定の http://localhost:8787 へ取り次ぐので（packages/ui/src/api/proxy.ts）、番号を固定する。
  strictPort ＝ 8787 が使われていたら、ほかの番号に逃げずに止まる（気づかずに別の番号で動くのを防ぐ）
*/
export default defineConfig({ plugins: [cloudflare()], server: { port: 8787, strictPort: true } });
