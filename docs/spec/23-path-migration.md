# 23. 各試験のサイトを study-shiken.com/fe/ のような住所に移す計画

- 作った日：2026-12-20
- 開発者の依頼（2026-12-20）：「study-shiken.com/fe/ このようになる作り替えを進めて下さい」
- きっかけ：Search Console（2026-12-20）で、入口（study-shiken.com）のトップだけが検索に載り、各試験のサイトのトップは10個とも「クロール済み - インデックス未登録」。検索の表示（3か月）は入口と fe だけで、ほかは0（`docs/research/seo-gsc-2026-12-13.md` 12章）
- 棚卸し：2026-12-20 にリポジトリ全体を調べた結果を、この文書の 3章にまとめた
- **決定（2026-12-20、開発者「Q1〜Q5 はおすすめで進めて」）：8章の Q1〜Q5 は、すべておすすめの案に決まった。** 住所の名前は今のサブドメインと同じ、古い住所は 301 でずっと転送、fe・情報Ⅰ・生物のゲストの記録は自動で引き継ぐ、CLF で試してから順に、画面の色などの設定は全部の試験で共有。PM-1 から始める。

## 0. 先に結論（3行）

1. 各試験のサイトを、サブドメイン（`fe.study-shiken.com`）から入口の下の住所（`study-shiken.com/fe/`）に移す。作りは **Next.js の `basePath`（住所の頭に `/fe` を付ける設定）＋ Cloudflare の Workers Routes（`study-shiken.com/fe*` を fe の Worker に回す）**。Worker は今のまま試験ごとに分けておく（1つにまとめない）。
2. 古い住所は **301（引っ越しの印）で新しい住所に転送**し、ずっと残す。検索の評価とシェア済みのリンクを引き継ぐため。
3. いきなり全部は移さない。**共通の部品を直す → CLF で試す → 残りの試験 → fe・情報Ⅰ・生物（ゲストの記録が多い3つ）** の順に進める。

## 1. なぜ住所を変えるのか

- Google はサブドメインを、入口とは別の新しいサイトに近いものとして扱う。各サイトは公開から日が浅く、外からのリンクも少ないので、評価がたまらない。
- 入口（study-shiken.com）はすでに検索に載っている。同じ住所の下に置けば、入口の評価と、試験どうしのリンクの力が、1つのサイトの中で生きる。
- 利用者にとっても、1つのサイトに見える（ログイン・画面の色などの設定が1か所で済む）。

## 2. しくみ

| 部分 | 今 | 移したあと |
| --- | --- | --- |
| 住所 | `https://fe.study-shiken.com/q/sns-0001` | `https://study-shiken.com/fe/q/sns-0001` |
| Next.js | basePath なし | `basePath: "/fe"`（ページ・`/_next/` の部品・画像がすべて `/fe` の下になる） |
| Cloudflare | Custom Domain（`fe.study-shiken.com` をまるごと fe の Worker に） | Workers Routes `study-shiken.com/fe` と `study-shiken.com/fe/*` を fe の Worker に。入口は今の Custom Domain のまま |
| 古い住所 | — | 小さな転送用の Worker（`study-shiken-redirect`）が、全部の古いサブドメインを受け、同じ道の新しい住所へ 301 |
| API | 各サイトの `/api/*` から、Service Binding で API の Worker へ | 各サイトの `/fe/api/*` から、同じく Service Binding で |

Cloudflare の決まり（公式の文書で 2026-12-20 に確認）：同じホスト名に Custom Domain と Route があると、**Route が先**に使われる（公式の例：`api.example.com` が Custom Domain、`api.example.com/auth` が Route なら、`/auth` は Route の Worker）。`*` は「0文字以上の何でも」なので、`study-shiken.com/fe*` だと `/feature` も拾ってしまう。そこで **`/fe` と `/fe/*` の2つ**を書く。

## 3. 直すところ（2026-12-20 の棚卸し）

### 3-1. 共通の部品（packages）— 先に直す

| 直すもの | ファイル | 中身 |
| --- | --- | --- |
| API の呼び出し | `packages/ui/src/api/client.ts:46`・`auth-client.ts:76` | `fetch("/api/...")` に basePath を付ける（今のままだと入口の `/api` に行く） |
| API の中継 | `packages/ui/src/api/proxy.ts:44-51` | `/fe/api/v1/...` も受けられるように、basePath を外してから道を読む |
| オフライン用の仕組み（service worker） | `packages/ui/src/ServiceWorkerRegister.tsx:59`、各アプリの `public/sw.js` | `/fe/sw.js` を `scope: "/fe/"` で登録。`/offline`・`/_next/static/` に basePath。**キャッシュの名前 `study-shiken-v1` を試験ごとに分ける**（今は同じ名前で、ほかの試験のキャッシュを消し合う） |
| アプリとして入れる設定（manifest） | `packages/ui/src/pwa.ts` | `id`・`start_url`・`scope`・アイコンに basePath |
| 試験をまたぐリンク | `SmartLink`・`SiteFooter`・`BottomTabBar` | ほかの試験へのリンクは `next/link` ではなく、ふつうの `<a>` にする（別の Worker なので、ページを読み直す必要がある） |
| ブラウザの保存 | `packages/ui/src/display-prefs.ts:98` の `ss-home-member` | 住所が1つになると、全部の試験で同じ値になる。試験の ID を付けて分ける。`ss-view`・`ss-theme`・`ss-cbt-color:v1` は共有でよい（Q5） |
| 住所の元 | 各アプリの `brand.ts`・`site.ts`、`packages/cert-ui/src/site.ts`、`packages/roadmap/src/nodes.ts` | `https://study-shiken.com/fe` の形に。`metadataBase`・sitemap・canonical はここから作られる |

### 3-2. 各アプリ

- `next.config.ts` に `basePath`。`wrangler.jsonc` の `routes` を Custom Domain から Routes に（dev は今のまま `routes: []`。dev の住所は `…workers.dev/fe/…` になる）。
- `proxy.ts` の「ない道」の書き換え（`/__unknown-page`）に basePath。
- fe のシェア：`ShareResult.tsx`・`share/[shareId]/page.tsx` の `/share/...` を basePath つきに。
- OG 画像の文字（`ASSETS.fetch("https://assets.local/og-fonts/...")`）：OpenNext が `public` を `/fe/` の下に置くかを、試すとき（PM-2）に確かめる。
- 記事の中の、ほかの試験への絶対の住所（`aib-vs-aif`・`gk-vs-aif`・`kamoku-b-security`）。
- E2E：`goto("/...")` が全部で 400 か所ほど。`baseURL` に basePath を入れ、`goto("...")`（頭の `/` なし）にそろえる。

### 3-3. 入口（portal）

- `robots.txt` は住所の一番上のものしか読まれない。入口の robots に、全部の試験の `/<試験>/sitemap.xml` を並べる。各アプリの `robots.ts` は不要になる。
- 入口の service worker（`scope: "/"`）が `/fe/*` のページまで受け持たないよう、入口の分だけを扱うようにする。
- ログインのあとの戻り先（`apps/portal/src/lib/safe-next.ts:40`）が今はサブドメインしか許していない。`/joho1/...` などを許し、別の Worker なのでページを読み直して移る。

### 3-4. API と CI

- `apps/api/cloudflare.config.ts` の `FE_ORIGIN`…`PYJ_ORIGIN` を `https://study-shiken.com/<試験>` に（「続きから」のリンク、管理者へのメール、X の毎日の投稿の画像）。`TRUSTED_ORIGINS` はすでに `https://study-shiken.com` を含むのでそのまま。`COOKIE_DOMAIN`（`.study-shiken.com`）は、古い住所が転送だけになるまで残す。
- `scripts/seo-notify.mjs`・`apps/fe/scripts/indexnow.ts` の住所。IndexNow の鍵のファイルの場所も。
- Search Console：新しい sitemap を送る。プロパティは `sc-domain:study-shiken.com` のままでよい（サブドメインも道も入る）。

### 3-5. 古い住所の後始末

- 転送用の Worker：古いサブドメインの全部の道を 301。ただし次の2つだけは自分で返す。
  - `/sw.js`：**自分を消す service worker**（古い住所に入ったままの仕組みが、転送をじゃましないように）
  - `/__migrate`：ゲストの記録の引き継ぎ用の小さなページ（Q3）
- X の投稿・シェア済みのカード・`/legal` などの古いリンクは、この 301 で生きる。

## 4. ゲストの記録（Q3）

住所が変わると、ブラウザの保存場所（localStorage）が別になる。ログインしている人の記録はサーバーにあるので消えないが、**ゲストの記録は新しい住所から見えなくなる**。

| サイト | ゲストの記録 |
| --- | --- |
| fe | 解答中の回・前回の結果・受験日・擬似言語の保存（`kamokub:*`） |
| 情報Ⅰ | 記録・単語・1問（`joho1.*`） |
| 生物 | 記録・単語・1問（`study-shiken-bio-*`） |
| ほかの7つ | 試験ごとの記録はない（表示の設定だけ） |

おすすめの引き継ぎ方：新しい住所のページを初めて開いたとき、見えない枠（iframe）で古い住所の `/__migrate` を開き、古い保存の中身を `postMessage`（別の住所のページどうしで、決まった相手にだけデータを渡すしくみ）で受け取って、新しい保存場所に書く。どちらも study-shiken.com の仲間の住所なので、ブラウザは同じサイトとして扱う。1回だけ動き、半年ほどで外す。

## 5. マイルストーン

| ID | 中身 | 本番に出すか |
| --- | --- | --- |
| PM-0 | この計画と決定（8章） | — |
| PM-1 | 共通の部品（3-1）を、basePath があってもなくても動くように直す。今のサイトの見た目・動きは変えない | 出す（変化なし） |
| PM-2 | **CLF で試す**：basePath・Routes・入口の robots・転送用の Worker・テスト。dev で確かめてから本番。本番で、新しい住所が開く・古い住所が 301・ログイン・模擬試験・OG 画像・オフラインを確かめる | 出す |
| PM-3 | 残りの試験（AIB・SAA・支援士・G検定・Python 実践・AWS AI） | 出す |
| PM-4 | fe・情報Ⅰ・生物（ゲストの記録の引き継ぎつき） | 出す |
| PM-5 | 後始末：API の住所、道の図、SEO の通知、Search Console の sitemap、お知らせ、記録の文書 | 出す |
| PM-6 | 半年後：引き継ぎのページを外す。`COOKIE_DOMAIN` を外すかを決める | 出す |

## 6. 開発者の手作業

- なし（Cloudflare の Routes は wrangler の設定で作れる。Search Console は Claude がブラウザで送る）。
- 本番に出すたびに、いつもどおり一言の承認。

## 7. 気をつけること（リスク）

| リスク | 手当て |
| --- | --- |
| 移した直後は、検索の順位が一時的に下がることがある | 301 を必ず付ける。今は検索の流入がほとんどない（3か月でクリック 9）ので、今のうちに移すのがいちばん安い |
| OpenNext が basePath で正しく動かない部分がある | CLF で先に試す。だめなところは、その場で直すか OpenNext の課題を調べる |
| 古い service worker が転送をじゃまする | 転送用の Worker で、自分を消す sw.js を返す |
| 1つの住所で保存の名前がぶつかる | 3-1 で分ける。ぶつかる名前は `ss-home-member` とキャッシュの名前 |
| E2E の直しが多い（400 か所） | アプリごとに、移すときに一緒に直す |

## 8. 要確認事項（開発者に決めてほしいこと）

| # | 決めること | おすすめ | ほかの案 |
| --- | --- | --- | --- |
| Q1 | 住所の名前 | **今のサブドメインと同じ**（`/fe`・`/aif`・`/aib`・`/clf`・`/saa`・`/sc`・`/joho1`・`/bio`・`/gkentei`・`/python-jissen`） | 短い ID にそろえる（G検定は `/gk`、Python 実践は `/pyj`） |
| Q2 | 古い住所 | **301 で転送し、ずっと残す** | 1年で止める |
| Q3 | ゲストの記録 | **fe・情報Ⅰ・生物は自動で引き継ぐ**（4章） | 引き継がない（お知らせで案内するだけ） |
| Q4 | 進める順番 | **CLF で試してから、残りを順に**（5章） | 全部を一度に |
| Q5 | 画面の色・表示の設定 | **全部の試験で共有する**（1つのサイトとして同じ設定） | 試験ごとに分ける |
