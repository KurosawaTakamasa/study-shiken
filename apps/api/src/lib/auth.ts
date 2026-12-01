/*
  ================================================================
  「だれが呼んだか」を確かめる（Cloudflare 移行の CF-2・CF-3）
  ================================================================
  今の Lambda の requireSub（apps/fe/amplify/functions/_lib/identity.ts）にあたる部分です。

  ■ しくみ
    1. どのリクエストでも、最初に identify（ミドルウェア ＝ 本来の処理の前に、共通の処理をはさむしくみ）が
       「呼んだ人」を割り出して覚えておきます（ログインしていなければ null）。
    2. ログインが必要な操作は、処理の中で userIdOf(c) を呼びます。ログインしていなければ、ここで 401 で断ります。
       本人の ID を知る方法は userIdOf だけなので、「ログインの確認を付け忘れて、だれの記録か分からないまま読む」
       ということが起きにくい形にしています。ゲストも使える操作は、userIdOf を呼ばなければよい。

    割り出す関数（UserResolver）は、API を作るとき（app.ts の createApp）に渡します。
      - 本番・dev（src/index.ts）… Better Auth（認証の道具）のログインの印（cookie）を確かめる関数（sessionResolver）
      - 結合テスト（tests/）… テスト用の見本の利用者を返す関数
    こうしておくと、テストでは本物のログインの手続きをしなくても、「A さんとして呼ぶ」「B さんとして呼ぶ」
    「ゲストとして呼ぶ」を切りかえて、本人の分しか読めないことなどを確かめられます。
    テスト用の関数は tests/ の中にだけあり、本番のプログラムには入りません（入口の src/index.ts から読まないため）。

  ■ セキュリティ
    利用者の ID は、ここで確かめたログインの印からだけ取り出します。画面から届いた userId などは使いません
    （使うと、他人の ID を名乗って、その人の記録を読み書きできてしまうため。CLAUDE.md のルール2）。
*/

import type { Context, MiddlewareHandler } from "hono";

import type { Auth } from "../auth";
import type { AppEnv, Bindings } from "../env";
import { ApiError } from "./errors";

/** ログインしている利用者 */
export type User = {
  /** 利用者の ID（今の Cognito の sub と同じ値） */
  id: string;
  /** 管理者（今の Cognito の admin グループ）かどうか */
  isAdmin: boolean;
};

/**
 * リクエストから、ログインしている利用者を割り出す関数の型。
 * ログインしていなければ（印がない・期限切れ・偽物）null を返す。
 */
export type UserResolver = (req: Request, env: Bindings) => Promise<User | null>;

/**
 * Better Auth のログインの印（cookie）から、呼んだ人を割り出す（本番・dev で使う。CF-3）。
 * 印が偽物・期限切れ・ログアウト済みなら、Better Auth が null を返す。
 *
 * @param authFor env から Better Auth を取り出す関数（app.ts）
 */
export function sessionResolver(authFor: (env: Bindings) => Auth): UserResolver {
  return async (req, env) => {
    const found = await authFor(env).api.getSession({ headers: req.headers });
    if (!found) return null;
    return { id: found.user.id, isAdmin: found.user.role === "admin" };
  };
}

/**
 * どのリクエストでも最初に通す処理。呼んだ人を割り出して c.set("user", …) で覚える。
 *
 * @param resolve 呼んだ人を割り出す関数
 */
export function identify(resolve: UserResolver): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    c.set("user", await resolve(c.req.raw, c.env));
    await next();
  };
}

/**
 * ログインが必要な操作の中で、呼んだ人の ID を取り出す。
 *
 * @param c Hono のリクエストの情報（Context）
 * @returns 利用者の ID（ログインの印から取り出したもの）
 * @throws ApiError(401) ログインしていない
 */
export function userIdOf(c: Context<AppEnv>): string {
  const user = c.get("user");
  if (!user) throw new ApiError(401, "ログインが必要です");
  return user.id;
}

/**
 * 管理者だけの操作（誤り報告の状態の変更など）の中で、管理者かどうかを確かめる。
 *
 * @returns 管理者の ID
 * @throws ApiError(401) ログインしていない／ApiError(403) 管理者でない
 */
export function requireAdmin(c: Context<AppEnv>): string {
  const id = userIdOf(c);
  if (!c.get("user")?.isAdmin) throw new ApiError(403, "この操作は管理者だけが使えます");
  return id;
}
