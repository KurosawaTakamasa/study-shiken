/*
  src/lib/use-auth-status.ts（ログイン状態を読むしくみ）の単体テスト。

  ■ 何を確かめるか
    ヘッダーをはじめ12の画面が、このしくみでログイン状態を読んでいます。壊れやすいのは「順番」の部分なので、
    次のことを確かめます。
    1. getCurrentUser が成功する → "authenticated"（ログイン中）
    2. getCurrentUser が失敗する → "unauthenticated"（ゲスト）
    3. getCurrentUser の失敗より先に "signedIn" の知らせが届いたら、あとから届いた失敗で上書きしない
    4. "signedOut" の知らせ → "unauthenticated"
    5. 部品が何個登録しても、getCurrentUser は1回しか呼ばない
    6. 値が変わらないときは、登録した部品に知らせない（むだな描き直しをしない）
    7. signOut が失敗しても、signOutUser は例外を投げない

  ■ モック（mock）とは
    本物の代わりに使う「にせもの」の関数です。本物の getCurrentUser は Cognito と通信するので、
    テストでは vi.mock で「成功する・失敗する」を自由に決められるにせものに差しかえます。
    Hub.listen も、登録された関数を取っておき、テストから知らせ（signedIn など）を流せるようにします。

  ■ vi.resetModules と、テストごとの import
    use-auth-status.ts は、状態をファイルの中の変数（モジュールに1つだけある値）に持っています。
    同じファイルを使い回すと、前のテストの状態が残ってしまうので、テストごとに vi.resetModules で
    読み込みをやり直し、await import(...) で新しく読み込みます。

  ■ React を使わずに確かめる理由
    useAuthStatus は useSyncExternalStore に subscribeAuthStatus と getAuthStatusSnapshot を渡しているだけなので、
    この2つを直接呼べば、画面を描かなくても同じ動きを確かめられます（このプロジェクトの Vitest は Node.js の上で動き、
    画面を描くための道具は入れていません）。
*/
import { beforeEach, describe, expect, it, vi } from "vitest";

/*
  vi.hoisted ＝ vi.mock より先に動かしたい値を作るための書き方です。
  vi.mock はファイルの先頭に自動で移される（巻き上げ＝hoist）ので、ふつうに上で作った変数は、
  そのときにはまだできていません。vi.hoisted の中で作ると、vi.mock の中から使えます。
*/
const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  signOut: vi.fn(),
  /** Hub.listen に登録された関数（テストから知らせを流すために取っておく） */
  hubCallbacks: [] as Array<(data: { payload: { event: string } }) => void>,
}));

vi.mock("aws-amplify/auth", () => ({
  getCurrentUser: mocks.getCurrentUser,
  signOut: mocks.signOut,
}));

vi.mock("aws-amplify/utils", () => ({
  Hub: {
    listen: (_channel: string, callback: (data: { payload: { event: string } }) => void) => {
      mocks.hubCallbacks.push(callback);
      return () => {};
    },
  },
}));

/**
 * Hub に知らせ（"signedIn" など）を流す。本物の Hub の代わりに、登録された関数を順に呼ぶ。
 *
 * @param event 知らせの名前
 */
function emitHub(event: string): void {
  for (const callback of mocks.hubCallbacks) callback({ payload: { event } });
}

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

beforeEach(() => {
  vi.resetModules();
  mocks.getCurrentUser.mockReset();
  mocks.signOut.mockReset();
  mocks.hubCallbacks.length = 0;
});

describe("useAuthStatus のしくみ", () => {
  it("最初は「確かめている途中」", async () => {
    mocks.getCurrentUser.mockReturnValue(new Promise(() => {})); // いつまでも終わらない
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    expect(auth.getAuthStatusSnapshot()).toBe("configuring");
  });

  it("getCurrentUser が成功すると、ログイン中になる", async () => {
    mocks.getCurrentUser.mockResolvedValue({ userId: "u1" });
    const auth = await loadModule();
    const listener = vi.fn();
    auth.subscribeAuthStatus(listener);
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("getCurrentUser が失敗すると、ゲストになる", async () => {
    mocks.getCurrentUser.mockRejectedValue(new Error("UserUnAuthenticatedException"));
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("unauthenticated");
  });

  it("getCurrentUser の失敗より先に signedIn が届いたら、ログイン中のまま", async () => {
    // 失敗を、テストの中で好きなときに起こせるようにする
    let rejectCurrentUser: (reason: unknown) => void = () => {};
    mocks.getCurrentUser.mockReturnValue(
      new Promise((_resolve, reject) => {
        rejectCurrentUser = reject;
      }),
    );
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});

    emitHub("signedIn"); // 先にログインの知らせ
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");

    rejectCurrentUser(new Error("古い結果")); // あとから最初の確認の失敗が届く
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");
  });

  it("signedOut が届くと、ゲストになる", async () => {
    mocks.getCurrentUser.mockResolvedValue({ userId: "u1" });
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    await flush();
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");

    emitHub("signedOut");
    expect(auth.getAuthStatusSnapshot()).toBe("unauthenticated");
  });

  it("関係のない知らせ（tokenRefresh など）では変わらない", async () => {
    mocks.getCurrentUser.mockResolvedValue({ userId: "u1" });
    const auth = await loadModule();
    auth.subscribeAuthStatus(() => {});
    await flush();

    emitHub("tokenRefresh");
    emitHub("tokenRefresh_failure");
    expect(auth.getAuthStatusSnapshot()).toBe("authenticated");
  });

  it("何個登録しても、getCurrentUser と Hub.listen は1回だけ", async () => {
    mocks.getCurrentUser.mockResolvedValue({ userId: "u1" });
    const auth = await loadModule();
    const listeners = [vi.fn(), vi.fn(), vi.fn()];
    for (const listener of listeners) auth.subscribeAuthStatus(listener);
    await flush();

    expect(mocks.getCurrentUser).toHaveBeenCalledTimes(1);
    expect(mocks.hubCallbacks).toHaveLength(1);
    // 値が変わったことは、登録したすべての部品に知らせる
    for (const listener of listeners) expect(listener).toHaveBeenCalledTimes(1);
  });

  it("値が変わらないときは、部品に知らせない", async () => {
    mocks.getCurrentUser.mockResolvedValue({ userId: "u1" });
    const auth = await loadModule();
    const listener = vi.fn();
    auth.subscribeAuthStatus(listener);
    await flush();
    expect(listener).toHaveBeenCalledTimes(1); // configuring → authenticated

    emitHub("signedIn"); // すでにログイン中なので、値は変わらない
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("登録を取り消した部品には、もう知らせない", async () => {
    mocks.getCurrentUser.mockResolvedValue({ userId: "u1" });
    const auth = await loadModule();
    const listener = vi.fn();
    const unsubscribe = auth.subscribeAuthStatus(listener);
    unsubscribe();
    await flush();
    expect(listener).not.toHaveBeenCalled();
  });
});

describe("signOutUser", () => {
  it("signOut を呼ぶ", async () => {
    mocks.signOut.mockResolvedValue(undefined);
    const auth = await loadModule();
    await auth.signOutUser();
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });

  it("signOut が失敗しても例外を投げない", async () => {
    mocks.signOut.mockRejectedValue(new Error("network error"));
    const auth = await loadModule();
    await expect(auth.signOutUser()).resolves.toBeUndefined();
  });
});
