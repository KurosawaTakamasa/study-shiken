/*
  自分のアイコンの画像（getMyAvatar・updateAvatar・deleteAvatar）の結合テスト（2026-12-14）。
  本人の分だけを読み書きすること・形式や大きさや中身の合わない画像を断ることを確かめます。
*/

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { AVATAR_MAX_BYTES, encodeBase64 } from "../../fe/shared/avatar";
import { setupApi } from "./helpers";

let api: Awaited<ReturnType<typeof setupApi>>;
beforeAll(async () => {
  api = await setupApi();
});
afterAll(async () => {
  await api.dispose();
});

/** PNG の目印で始まる、小さな中身（本物の画像でなくても、目印と大きさの確かめには足りる） */
const PNG = encodeBase64(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]));
/** JPEG の目印で始まる中身 */
const JPEG = encodeBase64(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 5, 6, 7]));

type AvatarRes = { avatar: { mime: string; data: string; updatedAt: string } | null };

describe("自分のアイコンの画像", () => {
  it("ゲストは読めない・保存できない（401）", async () => {
    expect((await api.call("getMyAvatar", {})).status).toBe(401);
    expect((await api.call("updateAvatar", { mime: "image/png", data: PNG })).status).toBe(401);
  });

  it("まだ選んでいなければ null", async () => {
    expect((await api.call<AvatarRes>("getMyAvatar", {}, "av-user")).json).toEqual({ avatar: null });
  });

  it("保存すると、同じ中身が返り、読み直せる", async () => {
    const r = await api.call<AvatarRes>("updateAvatar", { mime: "image/png", data: PNG }, "av-user");
    expect(r.status).toBe(200);
    expect(r.json.avatar).toMatchObject({ mime: "image/png", data: PNG });
    const again = await api.call<AvatarRes>("getMyAvatar", {}, "av-user");
    expect(again.json.avatar).toMatchObject({ mime: "image/png", data: PNG });
  });

  it("置きかえると、新しい画像になる", async () => {
    await api.call("updateAvatar", { mime: "image/jpeg", data: JPEG }, "av-user");
    expect((await api.call<AvatarRes>("getMyAvatar", {}, "av-user")).json.avatar).toMatchObject({ mime: "image/jpeg", data: JPEG });
  });

  it.each([
    ["受け付けない形式", { mime: "image/gif", data: PNG }],
    ["形式と中身が合わない（PNG を JPEG と名乗る）", { mime: "image/jpeg", data: PNG }],
    ["画像のふりをした HTML", { mime: "image/png", data: btoa("<html><script>alert(1)</script></html>") }],
    ["base64 でない", { mime: "image/png", data: "これは画像ではない" }],
    ["大きすぎる", { mime: "image/png", data: encodeBase64(new Uint8Array(AVATAR_MAX_BYTES + 1).fill(0x89)) }],
  ])("合わない画像（%s）は断り、今の画像は変わらない", async (_name, body) => {
    const r = await api.call("updateAvatar", body, "av-user");
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect((await api.call<AvatarRes>("getMyAvatar", {}, "av-user")).json.avatar).toMatchObject({ mime: "image/jpeg", data: JPEG });
  });

  it("本文に userId を入れても無視され、他人の画像は見えない・変わらない", async () => {
    await api.call("updateAvatar", { mime: "image/png", data: PNG, userId: "av-other" }, "av-user");
    expect((await api.call<AvatarRes>("getMyAvatar", { userId: "av-user" }, "av-other")).json).toEqual({ avatar: null });
  });

  it("消すと null に戻る", async () => {
    expect((await api.call<AvatarRes>("deleteAvatar", {}, "av-user")).json).toEqual({ avatar: null });
    expect((await api.call<AvatarRes>("getMyAvatar", {}, "av-user")).json).toEqual({ avatar: null });
  });

  it("画像は R2 の avatar/<本人の ID> に置かれ、D1 の表には入らない（2026-12-14 から R2）", async () => {
    await api.call("updateAvatar", { mime: "image/png", data: PNG }, "av-r2");
    const obj = await api.env.AVATARS.get("avatar/av-r2");
    expect(obj?.httpMetadata?.contentType).toBe("image/png");
    const row = await api.db.prepare("SELECT COUNT(*) AS n FROM UserAvatar").first<{ n: number }>();
    expect(row?.n).toBe(0);
  });

  it("退会すると、R2 の画像も消える", async () => {
    await api.call("updateAvatar", { mime: "image/png", data: PNG }, "av-leave");
    expect(await api.env.AVATARS.head("avatar/av-leave")).not.toBeNull();
    expect((await api.call("deleteAccount", {}, "av-leave")).status).toBe(200);
    expect(await api.env.AVATARS.head("avatar/av-leave")).toBeNull();
  });
});
