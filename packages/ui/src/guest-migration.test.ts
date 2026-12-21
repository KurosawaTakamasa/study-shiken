/*
  guest-migration.ts（ゲストの記録の引き継ぎ。2026-12-21。docs/spec/23-path-migration.md の PM-4）のテスト。
  ブラウザの道具（枠・知らせ・localStorage・時計）は、まねのものを渡して確かめる。
*/
import { describe, expect, it } from "vitest";

import {
  legacyOriginFor,
  migratedFlagKey,
  MIGRATE_TIMEOUT_MS,
  readMigrateMessage,
  siteKeyOf,
  startGuestMigration,
  writeMissing,
  type MigrateEnv,
} from "./guest-migration";

/** まねの localStorage（Map で中身を持つ） */
function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

/** まねのブラウザ。枠を開いた回数・読み直した回数・今の受け取り手を覚える */
function fakeEnv(over: Partial<MigrateEnv> & { store?: ReturnType<typeof fakeStorage> } = {}) {
  const store = over.store ?? fakeStorage();
  const frameWindow = { name: "枠の中" };
  const state = {
    frames: [] as string[],
    removed: 0,
    reloads: 0,
    listener: null as null | ((e: { data: unknown; origin: string; source: unknown }) => void),
    timer: null as null | (() => void),
  };
  const env: MigrateEnv = {
    basePath: "/fe",
    origin: "https://study-shiken.com",
    storage: () => store,
    openFrame: (src) => {
      state.frames.push(src);
      return { contentWindow: frameWindow, remove: () => void (state.removed += 1) };
    },
    addMessageListener: (fn) => void (state.listener = fn),
    removeMessageListener: (fn) => void (state.listener === fn && (state.listener = null)),
    setTimer: (fn, ms) => {
      expect(ms).toBe(MIGRATE_TIMEOUT_MS);
      state.timer = fn;
      return 1;
    },
    clearTimer: () => void (state.timer = null),
    reload: () => void (state.reloads += 1),
    ...over,
  };
  /** 古い住所の枠から知らせが届いたことにする */
  const send = (data: unknown, origin = "https://fe.study-shiken.com", source: unknown = frameWindow) =>
    state.listener?.({ data, origin, source });
  return { env, store, state, send, frameWindow };
}

describe("動かすかどうか", () => {
  it("本番の study-shiken.com の /fe・/joho1・/bio だけ、古い住所を返す", () => {
    expect(legacyOriginFor("/fe", "https://study-shiken.com")).toBe("https://fe.study-shiken.com");
    expect(legacyOriginFor("/joho1", "https://study-shiken.com")).toBe("https://joho1.study-shiken.com");
    expect(legacyOriginFor("/bio", "https://study-shiken.com")).toBe("https://bio.study-shiken.com");
  });
  it("dev・手元・ほかの試験では動かさない", () => {
    expect(legacyOriginFor("/fe", "http://localhost:3000")).toBeNull();
    expect(legacyOriginFor("/fe", "https://study-shiken-fe-dev.example.workers.dev")).toBeNull();
    expect(legacyOriginFor("/clf", "https://study-shiken.com")).toBeNull();
    expect(legacyOriginFor("", "https://study-shiken.com")).toBeNull();
    // Object のもともとの名前（constructor など）を、サイトの名前と間違えない
    expect(siteKeyOf("/constructor")).toBeNull();
  });
  it("済みの印の鍵", () => {
    expect(migratedFlagKey("fe")).toBe("ss-migrated:fe");
  });
});

describe("readMigrateMessage（届いた知らせを確かめる）", () => {
  const origin = "https://fe.study-shiken.com";
  it("決まった形なら、そのサイトの鍵で値が文字のものだけを取り出す", () => {
    const data = { type: "ss-migrate", items: { "kamokub:exam-date": "2027-04-19", "ss-theme": "dark", "kamokub:x": 1, "joho1.a": "b" } };
    expect(readMigrateMessage(data, origin, origin, "kamokub:")).toEqual({ "kamokub:exam-date": "2027-04-19" });
  });
  it("送り主が違う（似た名前も）・形が違うときは null", () => {
    const ok = { type: "ss-migrate", items: {} };
    expect(readMigrateMessage(ok, "https://fe.study-shiken.com.evil.example", origin, "kamokub:")).toBeNull();
    expect(readMigrateMessage(ok, "https://study-shiken.com", origin, "kamokub:")).toBeNull();
    expect(readMigrateMessage(ok, "null", origin, "kamokub:")).toBeNull();
    for (const bad of [null, "ss-migrate", { type: "other", items: {} }, { type: "ss-migrate" }, { type: "ss-migrate", items: [] }]) {
      expect(readMigrateMessage(bad, origin, origin, "kamokub:")).toBeNull();
    }
  });
});

describe("writeMissing（まだない鍵だけ書く）", () => {
  it("新しい住所にもうある鍵は上書きしない", () => {
    const store = fakeStorage({ "kamokub:exam-date": "新しいほう" });
    const n = writeMissing(store, { "kamokub:exam-date": "古いほう", "kamokub:font-scale": "1.2" });
    expect(n).toBe(1);
    expect(store.map.get("kamokub:exam-date")).toBe("新しいほう");
    expect(store.map.get("kamokub:font-scale")).toBe("1.2");
  });
  it("書けない鍵は数えず、ほかの鍵は続けて書く", () => {
    const store = fakeStorage();
    const failing = {
      getItem: store.getItem,
      setItem: (k: string, v: string) => {
        if (k === "kamokub:big") throw new Error("いっぱい");
        store.setItem(k, v);
      },
    };
    expect(writeMissing(failing, { "kamokub:big": "x", "kamokub:small": "y" })).toBe(1);
    expect(store.map.get("kamokub:small")).toBe("y");
  });
});

describe("startGuestMigration（全体の流れ）", () => {
  it("古い住所の /__migrate を枠で開き、届いた記録を書いて、印を付けて1回読み直す", () => {
    const { env, store, state, send } = fakeEnv({ store: fakeStorage({ "kamokub:exam-date": "新しいほう" }) });
    startGuestMigration(env);
    expect(state.frames).toEqual(["https://fe.study-shiken.com/__migrate"]);
    send({ type: "ss-migrate", items: { "kamokub:exam-date": "古いほう", "kamokub:last-result:fe-a-01": "{}" } });
    expect(store.map.get("kamokub:exam-date")).toBe("新しいほう");
    expect(store.map.get("kamokub:last-result:fe-a-01")).toBe("{}");
    expect(store.map.has("ss-migrated:fe")).toBe(true);
    expect(state.reloads).toBe(1);
    // 後片付け：枠を外し、受け取りをやめ、時計を止める
    expect(state.removed).toBe(1);
    expect(state.listener).toBeNull();
    expect(state.timer).toBeNull();
  });

  it("古い住所に記録がなければ、印だけ付けて読み直さない", () => {
    const { env, store, state, send } = fakeEnv();
    startGuestMigration(env);
    send({ type: "ss-migrate", items: {} });
    expect(store.map.has("ss-migrated:fe")).toBe(true);
    expect(state.reloads).toBe(0);
  });

  it("書いた鍵がすべてもう新しい住所にあれば、読み直さない", () => {
    const { env, state, send } = fakeEnv({ store: fakeStorage({ "kamokub:exam-date": "新" }) });
    startGuestMigration(env);
    send({ type: "ss-migrate", items: { "kamokub:exam-date": "古" } });
    expect(state.reloads).toBe(0);
  });

  it("済みの印があれば、枠を開かない", () => {
    const { env, state } = fakeEnv({ store: fakeStorage({ "ss-migrated:fe": "2026-12-21" }) });
    startGuestMigration(env);
    expect(state.frames).toEqual([]);
  });

  it("dev・手元（study-shiken.com でない）では、枠を開かない", () => {
    const { env, state } = fakeEnv({ origin: "http://localhost:3000" });
    startGuestMigration(env);
    expect(state.frames).toEqual([]);
  });

  it("localStorage が使えないブラウザでは、何もしない", () => {
    const { env, state } = fakeEnv({
      storage: () => {
        throw new Error("使えない");
      },
    });
    startGuestMigration(env);
    expect(state.frames).toEqual([]);
  });

  it("ほかの送り主・ほかの枠・形の違う知らせは無視して、待ち続ける", () => {
    const { env, store, state, send } = fakeEnv();
    startGuestMigration(env);
    send({ type: "ss-migrate", items: { "kamokub:a": "x" } }, "https://evil.example");
    send({ type: "ss-migrate", items: { "kamokub:a": "x" } }, "https://fe.study-shiken.com", { name: "ほかの枠" });
    send({ type: "other" });
    expect(store.map.size).toBe(0);
    expect(state.listener).not.toBeNull();
    expect(state.removed).toBe(0);
  });

  it("返事がないまま時間が過ぎたら、あきらめて印は付けない（次に開いたときにまた試す）", () => {
    const { env, store, state, send } = fakeEnv();
    startGuestMigration(env);
    state.timer?.();
    expect(state.removed).toBe(1);
    expect(state.listener).toBeNull();
    // あきらめたあとに届いても、何もしない
    send({ type: "ss-migrate", items: { "kamokub:a": "x" } });
    expect(store.map.size).toBe(0);
  });

  it("印が付けられないときは、記録を書かず、読み直さない（読み直しのくり返しを防ぐ）", () => {
    const store = fakeStorage();
    const { env, state, send } = fakeEnv({
      storage: () => ({
        getItem: store.getItem,
        setItem: () => {
          throw new Error("いっぱい");
        },
      }),
    });
    startGuestMigration(env);
    send({ type: "ss-migrate", items: { "kamokub:a": "x" } });
    expect(state.reloads).toBe(0);
  });

  it("情報Ⅰ・生物は、それぞれの鍵の頭だけを写す", () => {
    const joho1 = fakeEnv({ basePath: "/joho1" });
    startGuestMigration(joho1.env);
    expect(joho1.state.frames).toEqual(["https://joho1.study-shiken.com/__migrate"]);
    joho1.send({ type: "ss-migrate", items: { "joho1.guest-records.v1": "[]", "kamokub:x": "y" } }, "https://joho1.study-shiken.com");
    expect([...joho1.store.map.keys()].sort()).toEqual(["joho1.guest-records.v1", "ss-migrated:joho1"]);

    const bio = fakeEnv({ basePath: "/bio" });
    startGuestMigration(bio.env);
    bio.send({ type: "ss-migrate", items: { "study-shiken-bio-history-v1": "[]" } }, "https://bio.study-shiken.com");
    expect(bio.store.map.get("study-shiken-bio-history-v1")).toBe("[]");
    expect(bio.state.reloads).toBe(1);
  });
});
