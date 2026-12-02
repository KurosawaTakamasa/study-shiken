/*
  src/lib/use-auth-status.ts（ログイン状態を読むしくみ）の単体テスト。

  ■ 何を確かめるか
    ヘッダーをはじめ12の画面が、このしくみでログイン状態を読んでいます。
    中身は共通の部品（packages/ui/src/api/use-auth-status.ts）で、このアプリの use-auth-status.ts は再エクスポートだけです。
    ここでは「このアプリから読んだときに、新しいログインのしくみ（/api/auth/…）で正しく動くか」を、次の点で確かめます。
    壊れやすいのは「順番」の部分です。
    1. /api/auth/get-session が利用者を返す → "authenticated"（ログイン中）
    2. 利用者がいない（null）・通信に失敗する → "unauthenticated"（ゲスト）
    3. 最初の確認の結果より先に「ログインした」知らせが届いたら、あとから届いた古い結果で上書きしない
    4. ログアウトすると "unauthenticated"
    5. 部品が何個登録しても、最初の確認は1回だけ
    6. 値が変わらないときは、登録した部品に知らせない（むだな描き直しをしない）
    7. ログアウトの通信が失敗しても、signOutUser は例外を投げない

  ■ fetch の差しかえ（モック）
    本物の fetch はサーバーと通信するので、テストでは vi.stubGlobal で、決まった答えを返す「にせもの」（モック）に差しかえます。
    にせものの fetch は、呼ばれた道（URL）ごとに、テストで決めた答えを返します。

  ■ window の差しかえ
    このプロジェクトの Vitest は Node.js の上で動くので、window がありません。
    ログイン・ログアウトの知らせ（"study-shiken:auth" の出来事）は window に流れるので、
    出来事を流したり受け取ったりできるだけの EventTarget（出来事の送り先になるしくみ）を window として置きます。

  ■ vi.resetModules と、テストごとの import
    共通の部品は、状態をファイルの中の変数（モジュールに1つだけある値）に持っています。
    同じファイルを使い回すと、前のテストの状態が残ってしまうので、テストごとに vi.resetModules で
    読み込みをやり直し、await import(...) で新しく読み込みます。

  ■ React を使わずに確かめる理由
    useAuthStatus は useSyncExternalStore に subscribeAuthStatus と getAuthStatusSnapshot を渡しているだけなので、
    この2つを直接呼べば、画面を描かなくても同じ動きを確かめられます。
*/
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** にせものの fetch が返す答えを作る（JSON の本文と状態番号） */
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

/** ログイン中の人の get-session の答え */
const SIGNED_IN = { user: { id: "u1", email: "u1@example.com", role: "user" }, session: {} };

/**
 * にせものの fetch。道ごとの答えを、テストの中で決める。
 * getSession・signOut に、答え（Promise）を返す関数を入れておく。
 * 何回も呼ばれる答えは mockImplementation で毎回新しく作る（Response の本文は1回しか読めないため）。
 */
const routes = {
  getSession: vi.fn<() => Promise<Response>>(),
  signOut: vi.fn<() => Promise<Response>>(),
};
const fetchMock = vi.fn(async (input: string) => {
  if (input === "/api/auth/get-session") return routes.getSession();
  if (input === "/api/auth/sign-out") return routes.signOut();
  throw new Error(`思っていない呼び出し：${input}`);
});

/**
 * then の中の処理（Promise が終わったあとの処理）が動き終わるまで待つ。
 * setTimeout(…, 0) は、いま並んでいる Promise の処理がすべて終わってから動くので、これを待てば十分です。
 */
function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

/** use-auth-status.ts を新しく読み込む（前のテストの状態を持ち越さないため） */
async function loadModule() {
  return import("./use-auth-status");
}

/** 「ログインした」「ログアウトした」の知らせを流す（auth-client.ts がログイン・ログアウトのあとに流すものと同じ） */
function emitAuthEvent(): void {
  window.dispatchEvent(new Event("study-shiken:auth"));
}

beforeEach(() => {
  vi.resetModules();
  routes.getSession.mockReset();
  routes.signOut.mockReset();
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("window", new EventTarget());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useAuthStatus のしくみ", () => {
  it("最初は「確かめている途中」", async () => {
    routes.getSession.mockReturnValue(new Promise(() => {})); // いつまでも終わらない
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    expect(auth.getAuthStatusSnapshot()).toBe("configuring");
  });

  it("get-session が利用者を返すと、ログイン中になる", async () => {
    routes.getSession.mockImplementation(async () => json(SIGNED_IN));
    const auth = await loadModule();
    const listener = vi.fn();
    auth.subscribeAuthStatus(listener);
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");
    expect(auth.getCurrentSessionUser()).toEqual({ id: "u1", email: "u1@example.com", isAdmin: false });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("管理者なら isAdmin が true になる（画面の出し分けだけに使う）", async () => {
    routes.getSession.mockImplementation(async () => json({ user: { id: "a1", email: "a@example.com", role: "admin" } }));
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    await flush();
    expect(auth.getCurrentSessionUser()?.isAdmin).toBe(true);
  });

  it("get-session が null（ゲスト）だと、ゲストになる", async () => {
    routes.getSession.mockImplementation(async () => json(null));
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("unauthenticated");
    expect(auth.getCurrentSessionUser()).toBeNull();
  });

  it("通信に失敗すると、ゲストとして表示する", async () => {
    routes.getSession.mockRejectedValue(new TypeError("Failed to fetch"));
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("unauthenticated");
  });

  it("最初の確認より先にログインの知らせが届いたら、古い結果で上書きしない", async () => {
    // 1回目（最初の確認）は、テストの中で好きなときに「ゲスト」の答えを返せるようにする
    let answerFirst: (res: Response) => void = () => {};
    routes.getSession.mockReturnValueOnce(
      new Promise((resolve) => {
        answerFirst = resolve;
      }),
    );
    // 2回目（知らせを受けて確かめ直したとき）は、ログイン中
    routes.getSession.mockResolvedValueOnce(json(SIGNED_IN));
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});

    emitAuthEvent(); // 先にログインの知らせ（確かめ直す）
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");

    answerFirst(json(null)); // あとから最初の確認の結果（古い）が届く
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");
  });

  it("ログアウトすると、ゲストになる", async () => {
    routes.getSession.mockResolvedValueOnce(json(SIGNED_IN));
    routes.signOut.mockImplementation(async () => json({ success: true }));
    routes.getSession.mockResolvedValueOnce(json(null)); // ログアウトのあと確かめ直すと、ゲスト
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");

    await auth.signOutUser();
    await flush();
    expect(routes.signOut).toHaveBeenCalledTimes(1);
    expect(auth.getAuthStatusSnapshot()).toBe("unauthenticated");
  });

  it("何個登録しても、最初の確認は1回だけ", async () => {
    routes.getSession.mockImplementation(async () => json(SIGNED_IN));
    const auth = await loadModule();
    const listeners = [vi.fn(), vi.fn(), vi.fn()];
    for (const listener of listeners) auth.subscribeAuthStatus(listener);
    await flush();

    expect(routes.getSession).toHaveBeenCalledTimes(1);
    // 値が変わったことは、登録したすべての部品に知らせる
    for (const listener of listeners) expect(listener).toHaveBeenCalledTimes(1);
  });

  it("値が変わらないときは、部品に知らせない", async () => {
    routes.getSession.mockImplementation(async () => json(SIGNED_IN));
    const auth = await loadModule();
    const listener = vi.fn();
    auth.subscribeAuthStatus(listener);
    await flush();
    expect(listener).toHaveBeenCalledTimes(1); // configuring → authenticated

    emitAuthEvent(); // 確かめ直しても、ログイン中のまま
    await flush();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("登録を取り消した部品には、もう知らせない", async () => {
    routes.getSession.mockImplementation(async () => json(SIGNED_IN));
    const auth = await loadModule();
    const listener = vi.fn();
    const unsubscribe = auth.subscribeAuthStatus(listener);
    unsubscribe();
    await flush();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("signOutUser", () => {
  it("ログアウトの通信が失敗しても例外を投げない", async () => {
    routes.signOut.mockRejectedValue(new TypeError("Failed to fetch"));
    routes.getSession.mockImplementation(async () => json(null));
    const auth = await loadModule();
    await expect(auth.signOutUser()).resolves.toBeUndefined();
  });

  it("サーバーがエラーを返しても例外を投げない", async () => {
    routes.signOut.mockImplementation(async () => json({ code: "FAILED" }, 500));
    routes.getSession.mockImplementation(async () => json(null));
    const auth = await loadModule();
    await expect(auth.signOutUser()).resolves.toBeUndefined();
  });
});
