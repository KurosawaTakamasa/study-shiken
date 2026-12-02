/*
  ================================================================
  ログインのしくみ（Better Auth）の設定（Cloudflare 移行の CF-3）
  ================================================================
  今の Cognito の代わりに、Better Auth（Workers と D1 で動く、認証の道具）を API の Worker に組み込みます。
  パスワードは Better Auth が「ハッシュ」（元に戻せない形。scrypt という、わざと計算に時間がかかる方式）にして
  D1 の account の表に入れます。元のパスワードはどこにも残しません。

  ■ できること（今の Cognito と同じ）
    - メールアドレスとパスワードで登録 → メールで届く6けたの確認コードを入力して、メールアドレスを確かめる
    - ログイン・ログアウト
    - パスワードを忘れたときの再設定（確認コードで）
    - パスワードの変更・メールアドレスの変更（新しいアドレスに届く確認コードで）
    - 管理者（role が "admin"。今の Cognito の admin のグループ）
    - 今の Cognito の利用者は、初めてログインしたときに移す（legacy-migration.ts）
    退会は、記録の表もまとめて消すので、Better Auth の機能ではなく、この API の操作（routes/account.ts）で行います。

  ■ ログインの印（cookie）
    ログインすると、Better Auth が「セッションの印」を cookie に入れます。
    本番では cookie の範囲を .study-shiken.com にして、入口・基本情報・AWS AI などのサブドメインの間で
    同じログインを使います（今と同じ考え方。COOKIE_DOMAIN）。印は HttpOnly（画面の JavaScript から読めない）・
    Secure（HTTPS だけで送る）・SameSite=Lax（ほかのサイトからの書き込みの要求には付かない）で作られます。

  ■ 安全のための設定
    - 回数の制限（rateLimit）：同じ送り元からのログイン・確認コードの送信などを、短い時間に何回もできないようにする
      （パスワードの総当たりや、メールを大量に送らせるいたずらを防ぐ）。記録は D1 の rateLimit の表に置く
      （Worker は1つの入れ物にメモリを持ち続けないので、メモリでは数えられないため）。
      送り元の IP は、Cloudflare が必ず書きかえる見出し cf-connecting-ip から読む（利用者が偽の値を送っても上書きされる）
    - trustedOrigins：ログインなどの書き込みの要求を受け付ける、画面のサイトの一覧。それ以外のサイトから
      送られた要求は断る（ほかのサイトから勝手にログアウトさせる、などを防ぐ）
    - 使わない入口は止める（disabledPaths）：確認コードだけでのログイン・リンクでのメールアドレスの変更・Better Auth の退会
*/

import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { emailOTP } from "better-auth/plugins/email-otp";

import type { Bindings } from "../env";
import type { LegacyVerifier } from "../lib/cognito-srp";
import { type Mailer, otpMail } from "../lib/mail";
import { migrateFromCognito } from "./legacy-migration";
import { checkPasswordPolicy } from "./password-policy";

/** ログインのしくみが外から受け取る部品（本番とテストで差しかえる） */
export type AuthDeps = {
  /** メールを送る関数を env から作る */
  mailer: (env: Bindings) => Mailer;
  /** 今の Cognito でパスワードを確かめる関数を env から作る（移す期間が終わったら null） */
  legacy: (env: Bindings) => LegacyVerifier | null;
  /** 応答を返したあとも処理を続けさせる関数（Workers の waitUntil）。メールの送信を待たずに応答するため。テストでは省略して待つ */
  waitUntil?: (promise: Promise<unknown>) => void;
};

/** パスワードを受け取る入口と、本文の中のパスワードの項目の名前（決まりを確かめるため） */
const PASSWORD_FIELDS: Record<string, string> = {
  "/sign-up/email": "password",
  "/email-otp/reset-password": "password",
  "/change-password": "newPassword",
  "/reset-password": "newPassword",
};

/**
 * Better Auth を組み立てる。
 *
 * @param env Worker の環境（D1・秘密の値・設定）
 * @param deps メールの送り方・Cognito の確かめ方
 */
export function createAuth(env: Bindings, deps: AuthDeps) {
  const mailer = deps.mailer(env);
  const legacy = deps.legacy(env);
  const send = (p: Promise<void>) => {
    // メールの送信は待たずに応答する（送るのに時間がかかると、「その人がいるか」が応答の時間から分かってしまうため）
    if (deps.waitUntil) deps.waitUntil(p.catch((e) => console.error("メールの送信に失敗しました", (e as Error).message)));
    else return p;
  };

  return betterAuth({
    // D1 をそのまま渡すと、Better Auth が D1 用の読み書きの部品（Kysely の D1 の方言）を使う
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.AUTH_BASE_URL,
    // API の Worker の中での入口の場所（/auth/sign-in/email など）。画面の Worker が /api/auth/* をここへ取り次ぐ（CF-6）
    basePath: "/auth",
    trustedOrigins: env.TRUSTED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean),

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true, // メールアドレスを確かめるまでログインできない（今の Cognito と同じ）
      minPasswordLength: 8,
      maxPasswordLength: 128,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true, // パスワードを再設定したら、ほかの端末のログインを切る
    },
    emailVerification: {
      autoSignInAfterVerification: true, // 確認コードを入れたら、そのままログインした状態にする
    },
    user: {
      // 管理者かどうか。input: false ＝ 登録や更新の本文から書きかえられない（自分で admin になれないように）
      additionalFields: { role: { type: "string", required: false, defaultValue: "user", input: false } },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30, // 30日（今の Cognito の更新の印と同じ）
      updateAge: 60 * 60 * 24, //     1日に1回、期限を延ばす
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        /*
          ログインは、同じ送り元から1分に60回まで（2026-12-02 に開発者が 10 → 60 に決めた）。
          学校では教室の全員が同じ回線（同じ IP）から一斉にログインするので、10回では11人めから入れなくなるため。
          総当たりの防ぎとしては弱くなるが、パスワードの決まり（8文字以上・英大小・数字・記号）があるので、1分に60回では当てられない
        */
        "/sign-in/email": { window: 60, max: SIGN_IN_PER_MINUTE },
        // 新規登録も、授業で全員が一斉に登録できるように1分に30回まで（2026-12-02 に開発者が 5 → 30 に決めた）
        "/sign-up/email": { window: 60, max: 30 },
        "/email-otp/send-verification-otp": { window: 60, max: 3 },
        "/email-otp/request-password-reset": { window: 60, max: 3 },
        "/email-otp/request-email-change": { window: 60, max: 3 },
        /*
          ログイン状態の確かめ（画面を開くたびに呼ぶ。読むだけ）は、回数の制限から外す。
          学校のように1つの IP の後ろに大勢いると、1分に60回では足りず、ログイン中の人がゲストに見えてしまうため
        */
        "/get-session": false,
      },
    },
    disabledPaths: ["/sign-in/email-otp", "/change-email", "/delete-user"],
    // 使い方の統計を Better Auth の会社に送る機能。もとから切れているが、利用者の情報を外に出さないことをはっきりさせるため明示する
    telemetry: { enabled: false },
    advanced: {
      cookiePrefix: "study-shiken",
      /*
        ほかのサイトからの書き込みの要求を断る確認（trustedOrigins と見比べる）を、必ず働かせる。
        Better Auth は、テストの実行中（NODE_ENV=test）だとこの確認を自動で飛ばすので、
        テストでも本番と同じに確かめられるよう、false（飛ばさない）を明示しています
      */
      disableOriginCheck: false,
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
      /*
        利用者などの ID の作り方。新しく作るときは UUID（今の Cognito の sub と同じ形）。
        "uuid" という指定もありますが、それだと ID を指定して作るとき（Cognito から移す人の sub）に、
        形を細かく確かめて、合わなければ別の ID にすり替えようとします。sub を必ずそのまま使うために、関数で渡しています
      */
      database: { generateId: () => crypto.randomUUID() },
      ...(env.COOKIE_DOMAIN ? { crossSubDomainCookies: { enabled: true, domain: env.COOKIE_DOMAIN } } : {}),
      ...(deps.waitUntil ? { backgroundTasks: { handler: deps.waitUntil } } : {}),
    },

    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600, // 10分
        allowedAttempts: 5, // 5回まちがえたら、そのコードは使えなくなる（総当たりを防ぐ）
        storeOTP: "hashed", // D1 にはコードそのものではなく、ハッシュを入れる
        overrideDefaultEmailVerification: true, // メールアドレスの確認を、リンクではなく確認コードで行う
        sendVerificationOnSignUp: true,
        disableSignUp: true, // 確認コードの送信で、ついでに利用者が作られることのないように
        changeEmail: { enabled: true },
        sendVerificationOTP: async ({ email, otp, type }) => send(mailer(otpMail(email, otp, type))),
      }),
    ],

    hooks: {
      /*
        どの入口でも、Better Auth の処理の前に呼ばれる処理（フック）。
          - パスワードを受け取る入口では、パスワードの決まり（今の Cognito と同じ）を確かめる
          - ログインでは、まだ移っていない利用者を、今の Cognito で確かめてから移す
      */
      before: createAuthMiddleware(async (ctx) => {
        const field = PASSWORD_FIELDS[ctx.path];
        if (field) {
          const problem = checkPasswordPolicy(ctx.body?.[field]);
          if (problem) throw new APIError("BAD_REQUEST", { message: problem });
        }
        if (ctx.path === "/sign-in/email" && legacy && isWithinMigrationPeriod(env)) {
          await migrateFromCognito(ctx, legacy);
        }
      }),
    },
  });
}

/** createAuth が返すものの型 */
export type Auth = ReturnType<typeof createAuth>;

/** 同じ送り元からの、1分あたりのログインの回数の上限（テストでも使う） */
export const SIGN_IN_PER_MINUTE = 60;

/** 今の Cognito から移す期間の中か（計画書の D5：90日。LEGACY_MIGRATION_UNTIL の日まで） */
function isWithinMigrationPeriod(env: Bindings, now: Date = new Date()): boolean {
  if (!env.LEGACY_MIGRATION_UNTIL) return false;
  return now.toISOString().slice(0, 10) <= env.LEGACY_MIGRATION_UNTIL;
}
