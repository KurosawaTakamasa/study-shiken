/*
  ================================================================
  API の Worker の入口（Cloudflare 移行の CF-2）
  ================================================================
  wrangler.jsonc の main で指定しているファイルです。Cloudflare は、リクエストが来るたびに、
  ここで export default したものの fetch(リクエスト, env) を呼びます。Hono のアプリは、そのまま fetch を持っています。

  ログインの確かめ方は、今は noLogin（だれもログインしていない扱い。ログインが必要な操作はすべて断る）です。
  CF-3 で、Better Auth のログインの印（cookie）を確かめる関数に替えます。
*/

import { createApp } from "./app";
import { noLogin } from "./lib/auth";

export default createApp(noLogin);
