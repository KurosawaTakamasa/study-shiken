-- ================================================================
-- ログインのしくみ（Better Auth）の表（Cloudflare 移行の CF-3。src/auth/index.ts）
-- ================================================================
-- 今の Cognito の代わりの表です。中身は Better Auth が読み書きします（この API のほかの処理は、user を読むだけ）。
-- SQL は、Better Auth 自身に作らせたもの（npx tsx scripts/print-auth-schema.ts）を写し、説明と索引を足しました。
--
--   user         … 利用者。id は今の Cognito の sub と同じ値（移した人）か、新しい UUID（新しく登録した人）。
--                  記録の表（Attempt など）の userId は、この id。role は "admin" か "user"（今の Cognito の admin のグループ）
--   session      … ログインの印（cookie）の中身と期限。退会で user を消すと、いっしょに消える（on delete cascade）
--   account      … ログインの方法。メールアドレスとパスワードなら providerId = 'credential' で、
--                  password にパスワードのハッシュ（元に戻せない形）が入る。元のパスワードはどこにもない
--   verification … 確認コードの記録（コードそのものではなくハッシュ。期限つき）
--   rateLimit    … 回数の制限のための数（送り元ごと・入口ごと）
-- 日時の項目（date）は、Better Auth が ISO 8601 の文字列で入れます。

create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null, "role" text);

create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);

create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);

create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);

create table "rateLimit" ("id" text not null primary key, "key" text not null unique, "count" integer not null, "lastRequest" bigint not null);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");

-- ここから、この API で足したもの：
-- 1人に同じ方法のログインは1つだけ（Cognito から移すときに、同時のログインでパスワードの記録が2つできないように。legacy-migration.ts）
create unique index "account_provider_account_unique" on "account" ("providerId", "accountId");
