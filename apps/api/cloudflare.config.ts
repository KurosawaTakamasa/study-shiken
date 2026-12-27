/*
  ================================================================
  API の Worker（study-shiken-api）の設定（Cloudflare 移行の CF-2・CF-3。2026-12-02 に cf の形へ）
  ================================================================
  Cloudflare の新しいコマンド cf（cf dev・cf deploy・cf d1 migrations apply など）が読む設定です。
  開発者の指示（2026-12-02）で、コマンドは wrangler ではなく cf を使います。
  以前の wrangler.jsonc から cf migrate で作り、説明を足しました（wrangler.jsonc は消しました）。

    entrypoint      … Worker の入口のプログラム（src/index.ts）
    nodejs_compat   … Node.js の標準の機能（node:crypto など）を Workers の中で使えるようにする指定。
                      今の Lambda から持ってくる処理（apps/fe/shared・packages/*-core）がそのまま動くように付けます
    workersDev: false … インターネットから直接呼べる URL（*.workers.dev）を作らない指定。
                      この API は、画面の Worker から Service Binding（Worker どうしを、インターネットを
                      通さずに直接つなぐしくみ）でだけ呼ばれます。外に口がなければ、知らない人が
                      API を直接たたいて回数の制限などをすり抜ける、ということもできません。
    env             … プログラムから env.〜 で使うもの（意味は src/env.ts）
      bindings.text   … 秘密ではない設定の値。手元と本番の値は、下の mode で切りかえる
      bindings.secret … 秘密の値（ログインの印の鍵・SES の鍵・シェアの鍵・管理者のメールアドレス）。ここには値を書かず、「要る」とだけ宣言する。
                        本番の値は開発者が cf workers secrets update で入れる（CF-7）。
                        手元では、Git に入れないファイル .dev.vars に書く（見本は dev.vars.example）
      bindings.d1     … D1（Cloudflare の SQLite のデータベース）。表の作り方は migrations/ の SQL で、
                        cf d1 migrations apply が順に流す（migrations/ はこのコマンドのもとからの置き場所）。
                        手元では npm run db:migrate:local で表を作る。
                        dev 用の D1 は CF-8 で作った（DEV_D1_ID）。本番用は切り替えの前に作る（id は秘密ではない）

  Cognito から移すための値（COGNITO_USER_POOL_ID・COGNITO_CLIENT_ID・LEGACY_MIGRATION_UNTIL）は env の中に説明があります。
  移す期間の終わりの日は、下の LEGACY_MIGRATION_UNTIL（切り替えの日＋90日）。
*/

import { bindings, defineConfig, triggers } from "cf/config";

/** 手元の D1 の仮の ID（package.json の db:migrate:local と同じ値） */
const LOCAL_D1_ID = "00000000-0000-4000-8000-000000000001";
/** dev の D1（study-shiken-dev。2026-12-02 に CF-8 で作った。ID は秘密ではない） */
const DEV_D1_ID = "b25c5337-08a5-4fa6-9d4e-6a41751425f2";
/** 本番の D1（study-shiken。2026-12-02 に CF-10 の準備で作った。ID は秘密ではない） */
const PRODUCTION_D1_ID = "03a1a2d5-8f5b-495f-bb0f-541f3b11203f";

/**
 * dev の画面のサイトの URL の終わりの部分（<Worker の名前>.<この部分>）。Cloudflare のアカウントの workers.dev の名前
 * （例："<アカウントの名前>.workers.dev"）。秘密ではないが、アカウントの名前に個人の名前が入るので、リポジトリには書かず、
 * dev に出すときに環境変数 DEV_WORKERS_DEV で渡す（各アプリの package.json の deploy:dev と同じ値。計画書の18章）
 */
const DEV_WORKERS_DEV = process.env.DEV_WORKERS_DEV ?? "";

/** 3つの置き場所（手元・dev・本番）ごとの、画面のサイトの URL */
type Sites = {
  portal: string;
  fe: string;
  aif: string;
  joho1: string;
  bio: string;
  clf: string;
  saa: string;
  aib: string;
  sc: string;
  gk: string;
  pyj: string;
  dva: string;
};

const LOCAL_SITES: Sites = {
  portal: "http://localhost:3002",
  fe: "http://localhost:3000/fe", // 2026-12-21 に住所の頭 /fe の下へ（docs/spec/23-path-migration.md の PM-4）
  aif: "http://localhost:3001/aif",
  joho1: "http://localhost:3003/joho1",
  bio: "http://localhost:3004/bio",
  // AWS 認定の画面（手元のポートは、各アプリの package.json の dev の番号に合わせる）
  clf: "http://localhost:3005/clf", // 住所の頭（basePath）/clf の下で動く（PM-2）
  saa: "http://localhost:3006/saa",
  aib: "http://localhost:3007/aib", // AI Business Strategist（2026-12-03。docs/spec/16-aws-aib.md）
  sc: "http://localhost:3008/sc", // 情報処理安全確保支援士 科目A-2（2026-12-05。docs/spec/15-sc.md）
  gk: "http://localhost:3009/gkentei", // G検定（2026-12-13 の GK-4。docs/spec/21-g-kentei.md）
  pyj: "http://localhost:3010/python-jissen", // Python 3 実践試験（2026-12-15 の PY-4。docs/spec/22-python-jissen.md）
  dva: "http://localhost:3011/dva", // AWS デベロッパー アソシエイト（2026-12-21。docs/spec/25-aws-dva.md）
};
const DEV_SITES: Sites = {
  portal: `https://study-shiken-portal-dev.${DEV_WORKERS_DEV}`,
  fe: `https://study-shiken-fe-dev.${DEV_WORKERS_DEV}/fe`,
  aif: `https://study-shiken-aif-dev.${DEV_WORKERS_DEV}/aif`,
  joho1: `https://study-shiken-joho1-dev.${DEV_WORKERS_DEV}/joho1`,
  bio: `https://study-shiken-bio-dev.${DEV_WORKERS_DEV}/bio`,
  clf: `https://study-shiken-clf-dev.${DEV_WORKERS_DEV}/clf`,
  saa: `https://study-shiken-saa-dev.${DEV_WORKERS_DEV}/saa`,
  aib: `https://study-shiken-aib-dev.${DEV_WORKERS_DEV}/aib`,
  sc: `https://study-shiken-sc-dev.${DEV_WORKERS_DEV}/sc`,
  gk: `https://study-shiken-gk-dev.${DEV_WORKERS_DEV}/gkentei`,
  pyj: `https://study-shiken-pyj-dev.${DEV_WORKERS_DEV}/python-jissen`,
  dva: `https://study-shiken-dva-dev.${DEV_WORKERS_DEV}/dva`,
};
const PRODUCTION_SITES: Sites = {
  portal: "https://study-shiken.com",
  fe: "https://study-shiken.com/fe", // 2026-12-21 に fe.study-shiken.com から移した（docs/spec/23-path-migration.md の PM-4）
  aif: "https://study-shiken.com/aif",
  joho1: "https://study-shiken.com/joho1", // 2026-12-21 に joho1.study-shiken.com から移した（PM-4）
  bio: "https://study-shiken.com/bio", // 2026-12-21 に bio.study-shiken.com から移した（PM-4）
  clf: "https://study-shiken.com/clf", // 2026-12-20 に clf.study-shiken.com から移した（docs/spec/23-path-migration.md の PM-2）
  saa: "https://study-shiken.com/saa",
  aib: "https://study-shiken.com/aib",
  sc: "https://study-shiken.com/sc",
  /*
    G検定（2026-12-13 の GK-4）。住所は「gkentei」（試験の ID の gk ではない。21-g-kentei.md 1章の決定 Q1）。
    この住所を Worker に割り当てるのは開発者の手作業（GK-6 の公開のとき）。それまでは、この URL を開いても何も出ない
  */
  gk: "https://study-shiken.com/gkentei",
  /*
    Python 3 実践試験（2026-12-15 の PY-4）。住所は「python-jissen」（試験の ID の pyj ではない。22-python-jissen.md の冒頭の決定 Q1）。
    この住所を Worker に割り当てるのは開発者の手作業（PY-6 の公開のとき）。それまでは、この URL を開いても何も出ない
  */
  pyj: "https://study-shiken.com/python-jissen",
  /*
    AWS デベロッパー アソシエイト（2026-12-21。docs/spec/25-aws-dva.md）。住所は試験の ID と同じ「dva」。
    はじめから study-shiken.com の下の住所で作る（サブドメインの時代がないので、転送用の Worker〈apps/redirect〉には足さない）。
    この住所を Worker に割り当てるのは、公開のときの最初の本番の deploy（wrangler.jsonc の routes）。それまでは、この URL を開いても何も出ない
  */
  dva: "https://study-shiken.com/dva",
};

/*
  mode（モード）で、手元・dev・本番の値を切りかえる。
    cf dev                 … "development"（手元）。URL は localhost、cookie は共有しない、メールは送らずにログに出す
    cf deploy --mode dev   … "dev"（確かめ用。CF-8）。Worker の名前は study-shiken-api-dev、D1 は study-shiken-dev。
                              URL は *.workers.dev。workers.dev のサイトどうしは cookie を共有できないので、共有しない
    cf deploy              … "production"（本番）。切り替え（CF-10）まで使わない
  dev のメールは、SES の鍵を入れる（開発者の手作業。計画書の17章）までは、送らずにログに出す（cf の Worker のログで確認コードを見る）。
  鍵を入れたら DEV_MAIL_MODE を "ses" にする。
*/
const DEV_MAIL_MODE: "ses" | "log" = "ses"; // 2026-12-02 に開発者が本番と同じ SES の鍵を dev にも入れた（scripts/migrate/put-ses-key.sh）

/**
 * 今の Cognito から移す期間の終わりの日（この日まで。計画書の D5：切り替えの日＋90日）。
 * 2026-12-02 に切り替えを始めたので、その90日後にした。切り替えの日がずれたら、ここを直して出し直す
 */
const LEGACY_MIGRATION_UNTIL = "2027-03-02";

/** 今の本番の Cognito（Amplify の main のブランチ）。CF-9 で確かめた。秘密ではない */
const PRODUCTION_COGNITO = { userPoolId: "ap-northeast-1_c5rBn0GwW", clientId: "2pn8odpt1tkbsp0kcmdjcihedj" };

export default defineConfig(({ mode }) => {
  const target = mode === "development" ? "local" : mode === "dev" ? "dev" : "production";
  // dev に出すのに workers.dev の名前がないと、URL が壊れたまま出てしまうので止める
  if (target === "dev" && !DEV_WORKERS_DEV) throw new Error("環境変数 DEV_WORKERS_DEV（dev の workers.dev の名前）を付けて動かしてください");
  const sites = target === "local" ? LOCAL_SITES : target === "dev" ? DEV_SITES : PRODUCTION_SITES;
  return {
    worker: {
      name: target === "dev" ? "study-shiken-api-dev" : "study-shiken-api",
      compatibilityDate: "2026-11-01",
      compatibilityFlags: ["nodejs_compat"],
      entrypoint: "src/index.ts",
      workersDev: false,
      observability: { enabled: true },
      /*
        定期実行（Cron Trigger）。時刻は UTC で書く（日本の時刻の9時間前）。何をするかは src/scheduled/index.ts
          "30 22 * * *" … 日本の 7:30。X に「今日の1問」を投稿する（SNS_POST_ENABLED が true のときだけ）
          "0 12 * * *"  … 日本の 21:00。X に、ほかの試験の1問を投稿する（夜の枠。曜日の割りふりはプログラムの中。2026-12-06 の S-2）
          "0 3 * * *"   … 日本の 12:00。X に、昼の枠の1問を投稿する（水曜の DVA だけ。2026-12-27 に追加）
          "0 18 * * *"  … 日本の 3:00。期限を過ぎたシェアのカードを消す
          "0 19 * * SUN" … 日本の月曜 4:00。D1 の中身を R2 に控える
      */
      triggers: [
        triggers.scheduled({ schedule: "30 22 * * *" }),
        // 日本の 21:00。月 支援士・火 CLF・水 AWS AI・木 SAA・金 AIB・土 G検定・日 Python 実践試験（src/scheduled/index.ts）
        triggers.scheduled({ schedule: "0 12 * * *" }),
        // 日本の 12:00。水曜の DVA だけ
        triggers.scheduled({ schedule: "0 3 * * *" }),
        triggers.scheduled({ schedule: "0 18 * * *" }),
        // 日曜の UTC 19:00 ＝ 日本の月曜 4:00。D1 の中身を R2 に控える（src/scheduled/backup.ts）
        triggers.scheduled({ schedule: "0 19 * * SUN" }),
      ],
      env: {
        AUTH_BASE_URL: bindings.text(target === "local" ? "http://localhost:8787" : target === "dev" ? sites.portal : "https://study-shiken.com"),
        // サイトの URL に住所の頭（/clf など）が付いているものがあるので、オリジン（https://〜 のホストまで）に直し、重なりを除く
        TRUSTED_ORIGINS: bindings.text([...new Set(Object.values(sites).map((s) => new URL(s).origin))].join(",")),
        COOKIE_DOMAIN: bindings.text(target === "production" ? ".study-shiken.com" : ""),
        MAIL_MODE: bindings.text(target === "local" ? "log" : target === "dev" ? DEV_MAIL_MODE : "ses"),
        BETTER_AUTH_SECRET: bindings.secret(),
        SES_ACCESS_KEY_ID: bindings.secret(),
        SES_SECRET_ACCESS_KEY: bindings.secret(),
        SHARE_TOKEN_SECRET: bindings.secret(),
        ADMIN_NOTICE_EMAIL: bindings.secret(),
        FE_ORIGIN: bindings.text(sites.fe),
        AIF_ORIGIN: bindings.text(sites.aif),
        CLF_ORIGIN: bindings.text(sites.clf),
        SAA_ORIGIN: bindings.text(sites.saa),
        AIB_ORIGIN: bindings.text(sites.aib),
        SC_ORIGIN: bindings.text(sites.sc),
        GK_ORIGIN: bindings.text(sites.gk),
        PYJ_ORIGIN: bindings.text(sites.pyj),
        DVA_ORIGIN: bindings.text(sites.dva),
        /*
          X への自動の投稿（src/scheduled/sns-daily-post.ts）。切り替え（CF-10）までは今の AWS の Lambda が毎朝投稿しているので、
          ここも投稿すると同じ問題が2回投稿される。切り替えの日に、AWS の投稿を止めてから本番だけ "true" にする（dev はずっと "false"）
        */
        // 2026-12-02 の切り替えで、AWS のスケジュールを無効にしてから、本番だけ "true" にした（dev はずっと "false"）
        SNS_POST_ENABLED: bindings.text(target === "production" ? "true" : "false"),
        /*
          今の Cognito から、初めてのログインで利用者を移す（src/auth/legacy-migration.ts）。値は秘密ではない
          （今もブラウザに配っている amplify_outputs.json に入っている値）。Cognito にはパスワードの確かめ（SRP）を
          頼むだけで、Cognito の設定も利用者も変えない。
            dev   … 本番の Cognito（main）を使う。CF-9 で本番の記録を dev の D1 に移したので、開発者が自分の本番の
                    メールアドレスとパスワードで dev にログインして、自分の記録が出るかを確かめるため
            本番  … 同じ。移す期間（LEGACY_MIGRATION_UNTIL）は「切り替えの日＋90日」（計画書の D5）
        */
        COGNITO_USER_POOL_ID: bindings.text(target === "local" ? "" : PRODUCTION_COGNITO.userPoolId),
        COGNITO_CLIENT_ID: bindings.text(target === "local" ? "" : PRODUCTION_COGNITO.clientId),
        LEGACY_MIGRATION_UNTIL: bindings.text(target === "local" ? "" : LEGACY_MIGRATION_UNTIL),
        X_API_KEY: bindings.secret(),
        X_API_SECRET: bindings.secret(),
        X_ACCESS_TOKEN: bindings.secret(),
        X_ACCESS_TOKEN_SECRET: bindings.secret(),
        // 週1回の D1 の控えの置き場所（2026-12-02 に作った。本番 study-shiken-backup・dev study-shiken-backup-dev）
        BACKUP: bindings.r2({ name: target === "dev" ? "study-shiken-backup-dev" : "study-shiken-backup" }),
        // 自分のアイコンの画像の置き場所（2026-12-14 に作った。公開しない。src/routes/avatar.ts）
        AVATARS: bindings.r2({ name: target === "dev" ? "study-shiken-avatar-dev" : "study-shiken-avatar" }),
        DB: bindings.d1({
          name: target === "dev" ? "study-shiken-dev" : "study-shiken",
          id: target === "local" ? LOCAL_D1_ID : target === "dev" ? DEV_D1_ID : PRODUCTION_D1_ID,
        }),
      },
    },
  };
});
