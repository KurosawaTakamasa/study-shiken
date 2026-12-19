/*
  ================================================================
  Service Worker（PWA。2026-11-29）
  ================================================================
  Service Worker ＝ ブラウザがページとは別に動かしておく小さなプログラム。
  ページが出すリクエストの間に入り、「キャッシュ（手元に取っておいたもの）から返す」「つながらないときは案内を返す」ができます。
  登録は packages/ui/src/ServiceWorkerRegister.tsx（本番のビルドのときだけ）。

  ※ このファイルは、3つのアプリ（apps/portal・apps/fe・apps/aif）の public/sw.js にまったく同じものを置いています。
    直すときは3つとも同じに直してください（apps/portal/src/app/manifest.test.ts で、同じかどうかを確かめています）。
    public/ のファイルはビルドで変換されないので、ふつうの JavaScript（TypeScript ではない）で書いています。

  ■ キャッシュするもの（これだけ）
    1. オフラインのときの案内のページ（/offline）と、その表示に使う CSS・JavaScript
       … インストールのとき（最初に登録されたとき）に取っておく。
    2. ビルドで作られる静的なファイル（/_next/static/ の下。CSS・JavaScript・フォントなど）
       … ファイル名に中身から作った文字（ハッシュ）が入っていて、中身が変われば名前も変わる。
         同じ名前なら中身は永久に同じなので、キャッシュにあればそれを返す（キャッシュ優先）。
    3. public/ の画像・フォント（/pwa-icon-192.png など、拡張子が画像・フォントのもの）
       … 名前を変えずに中身を差し替えることがあるので、キャッシュをすぐ返しつつ、裏で新しいものを取りに行って入れ替える
         （stale-while-revalidate ＝「古くてもまず返し、裏で新しくする」）。

  ■ キャッシュしないもの（理由つき）
    - HTML のページ（ページを開く・移動するリクエスト）
      … ログインしているか、利用者ごとの記録（マイページ・結果など）、解説を見てよいか、が中に入るページがあります。
        キャッシュから返すと、ログアウトしたのに前の人の画面が出る・古い問題や記録が出る、といったことが起こるので、
        いつもネットワークから取ります（ネットワーク優先）。つながらなかったときだけ、/offline の案内を返します。
    - ページの中の移動で使うデータ（RSC。?_rsc= が付くリクエスト）
      … HTML のページと同じく、利用者ごとの中身が入るため。手を出さず、ブラウザにふつうに任せます。
    - 他のドメインへのリクエスト（AppSync・Cognito・Lambda の URL など、AWS のサーバー）
      … ログインの情報や採点の結果のやり取りです。正解・解説は採点のあとに、見てよい人にだけ返す決まり
        （CLAUDE.md のセキュリティのルール1）なので、手元に取っておかないようにします。
    - GET 以外（POST など）とサーバーアクション（Next.js のサーバーの関数の呼び出し。POST で送られる）
      … データを書き込む・送る処理なので、キャッシュの対象にしません（そもそもブラウザのキャッシュも POST は取っておかない）。
    - プッシュ通知は作っていません。

  ■ 版（バージョン）と古いキャッシュの片付け
    キャッシュの名前に版（CACHE_VERSION）を入れています。キャッシュのしかたを変えたときは、版を上げてください。
    新しい版の Service Worker が動き始めたとき（activate）に、前の版のキャッシュを消します。
    /_next/static/ のファイルは、デプロイのたびに新しい名前のものが増えていくので、
    たまっていくのが気になったら版を上げると、まとめて消えます。

  ■ 更新のタイミング
    ブラウザは、ページを開いたときなどに sw.js を取りに来て、1バイトでも違えば新しい版として入れ替えます
    （sw.js は next.config.ts で Cache-Control: no-cache にしているので、古いものがブラウザに残りません）。
    skipWaiting() と clients.claim() で、新しい版をすぐに使い始めます（開いているタブを閉じるまで待たない）。
    この Service Worker はページ（HTML）をキャッシュしないので、すぐに入れ替えても、古い画面と新しい画面が混ざる心配はありません。
*/

/*
  ■ 住所の頭（basePath）への対応（2026-12-20。docs/spec/23-path-migration.md）
    試験のサイトを study-shiken.com/clf/ のような住所に移すと、1つの住所（study-shiken.com）の下に、
    入口と各試験の Service Worker が並びます。そこで、自分の受け持ちの範囲（scope。登録のときに決めた "/" や "/clf/"）から
    住所の頭（BASE_PATH。"" や "/clf"）を読み、案内のページ・静的なファイルの道と、キャッシュの名前に使います。
    キャッシュ（Cache Storage）は1つの住所で共有なので、名前に試験の区別（SCOPE_KEY）を入れないと、
    ほかの試験のキャッシュを「古い版」とみなして消し合ってしまうためです。
*/
/** 住所の頭（"" か "/clf" の形）。登録の範囲 "/clf/" から、最後の "/" を外したもの */
const BASE_PATH = new URL(self.registration.scope).pathname.replace(/\/$/, "");
/** キャッシュの名前に入れる、受け持ちの区別（頭がなければ "root"、あれば "clf" など） */
const SCOPE_KEY = BASE_PATH ? BASE_PATH.slice(1).replace(/\//g, "-") : "root";
/** キャッシュの版。キャッシュのしかたを変えたら上げる（上の「版と古いキャッシュの片付け」） */
const CACHE_VERSION = "v2";
/** キャッシュの名前の頭（ほかの用途・ほかの試験のキャッシュと区別して、自分のものだけを片付けるため） */
const CACHE_PREFIX = `study-shiken-${SCOPE_KEY}-`;
/** このファイルが使うキャッシュの名前 */
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;
/** 住所の頭を入れる前の名前（v1 まで。頭のない住所だけにある。片付けの対象） */
const LEGACY_CACHE_NAME = "study-shiken-v1";
/** オフラインのときの案内のページ（packages/ui/src/pwa.ts の OFFLINE_PATH に、住所の頭を付けたもの） */
const OFFLINE_URL = `${BASE_PATH}/offline`;
/** ビルドで作られる静的なファイルの道の頭 */
const STATIC_PREFIX = `${BASE_PATH}/_next/static/`;
/** public/ の画像・フォントとみなす拡張子 */
const PUBLIC_ASSET_PATTERN = /\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf)$/i;

/*
  install ＝ この Service Worker が初めて（または新しい版が）ブラウザに入ったときに1回だけ起こる出来事。
  ここで /offline のページと、その表示に使う /_next/static/ のファイルを取っておきます。
  event.waitUntil ＝ 「この処理が終わるまで、インストールを完了にしない」という指定。
*/
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // cache: "reload" ＝ ブラウザの HTTP キャッシュを使わず、必ずサーバーから最新を取る
      const response = await fetch(OFFLINE_URL, { cache: "reload" });
      if (response.ok) {
        await cache.put(OFFLINE_URL, response.clone());
        /*
          案内のページの HTML から、/_next/static/ のファイル（CSS・JavaScript）の URL を拾って、いっしょに取っておく。
          取っておかないと、オフラインのときに案内の文字だけが出て、見た目（CSS）が崩れるためです。
          1つ取れなくてもインストールは止めない（案内の HTML だけでも、ないよりよい）。
        */
        const html = await response.text();
        // 住所の頭があるサイトでは、HTML の中の道は "/clf/_next/static/…" の形（頭の部分も拾う）
        const assets = [...new Set(html.match(/(?:\/[A-Za-z0-9-]+)?\/_next\/static\/[^"'\s)\\]+/g) ?? [])].filter((u) =>
          u.startsWith(STATIC_PREFIX),
        );
        await Promise.all(assets.map((url) => cache.add(url).catch(() => {})));
      }
      // 待っている古い版があっても、すぐに新しい版に切り替える（ファイル先頭の「更新のタイミング」）
      await self.skipWaiting();
    })(),
  );
});

/*
  activate ＝ 新しい版が動き始めるときに起こる出来事。ここで前の版のキャッシュを消します。
  clients.claim() ＝ もう開いているページも、すぐにこの Service Worker の受け持ちにする。
*/
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) =>
              (name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME) ||
              // 頭のない住所（入口など）では、v1 までの名前のキャッシュも片付ける
              (SCOPE_KEY === "root" && name === LEGACY_CACHE_NAME),
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

/*
  fetch ＝ ページがリクエストを出すたびに起こる出来事。
  event.respondWith(…) を呼んだときだけ、この Service Worker が返事をします。
  呼ばずに return すると、ブラウザがふつうに（Service Worker がないときと同じように）処理します。
  キャッシュしないもの（ファイル先頭の一覧）は、何もせずに return して、ブラウザに任せます。
*/
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // GET 以外（POST・サーバーアクションなど）は手を出さない
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // 他のドメイン（AppSync・Cognito・Lambda など）へのリクエストは手を出さない
  if (url.origin !== self.location.origin) return;

  // HTML のページを開く・移動する：ネットワーク優先。つながらなかったときだけ /offline の案内を返す
  if (request.mode === "navigate") {
    event.respondWith(networkFirstWithOfflineFallback(request));
    return;
  }

  // ページの中の移動のデータ（RSC）は手を出さない（利用者ごとの中身が入るため）
  if (url.searchParams.has("_rsc") || request.headers.get("RSC") === "1") return;

  // ビルドで作られる静的なファイル：キャッシュ優先
  if (url.pathname.startsWith(STATIC_PREFIX)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // public/ の画像・フォント：キャッシュをすぐ返し、裏で新しくする（自分の住所の頭の下のものだけ）
  if (PUBLIC_ASSET_PATTERN.test(url.pathname) && url.pathname.startsWith(`${BASE_PATH}/`)) {
    event.respondWith(staleWhileRevalidate(event, request));
  }
  // それ以外（manifest・sitemap・API の Route Handler など）は手を出さない
});

/**
 * HTML のページ：まずネットワークから取る。取れなかった（オフラインなど）ときだけ、/offline の案内を返す。
 * サーバーがエラー（500 など）を返したときは、そのままエラーのページを見せる（つながってはいるため）。
 * @param {Request} request ページのリクエスト
 * @returns {Promise<Response>} ページの応答、または /offline の案内
 */
async function networkFirstWithOfflineFallback(request) {
  try {
    return await fetch(request);
  } catch {
    const offline = await caches.match(OFFLINE_URL);
    // 案内も取っておけていなかったとき（インストールの途中など）は、ブラウザのふつうのエラーにまかせる
    return offline ?? Response.error();
  }
}

/**
 * キャッシュ優先：キャッシュにあればそれを返し、なければネットワークから取って、取っておく。
 * /_next/static/ のファイルは、名前が同じなら中身も同じなので、この方法で安全です。
 * @param {Request} request 静的なファイルのリクエスト
 * @returns {Promise<Response>} キャッシュまたはネットワークの応答
 */
async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  // 正しく取れたもの（200 番台・同じドメイン）だけを取っておく。エラーの応答を取っておくと、直ったあとも出続けるため
  if (response.ok && response.type === "basic") await cache.put(request, response.clone());
  return response;
}

/**
 * stale-while-revalidate：キャッシュにあればすぐに返し、裏でネットワークから取り直してキャッシュを入れ替える。
 * キャッシュになければ、ネットワークの応答を待って返す。
 * @param {FetchEvent} event fetch の出来事（裏の処理が終わるまで Service Worker を止めないために使う）
 * @param {Request} request 画像・フォントのリクエスト
 * @returns {Promise<Response>} キャッシュまたはネットワークの応答
 */
async function staleWhileRevalidate(event, request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const refresh = fetch(request).then(async (response) => {
    if (response.ok && response.type === "basic") await cache.put(request, response.clone());
    return response;
  });
  if (cached) {
    // 裏の取り直しが終わるまで待ってもらう。オフラインで失敗しても、キャッシュを返しているので無視する
    event.waitUntil(refresh.catch(() => {}));
    return cached;
  }
  return refresh;
}
