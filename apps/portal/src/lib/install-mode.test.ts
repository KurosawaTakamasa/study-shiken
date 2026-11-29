/*
  「ホーム画面に追加」のボタンの出し方（packages/ui/src/InstallAppButton.tsx の installMode）の単体テスト（2026-11-29）。
  packages/ui にはテストの設定がないので、入口のアプリのテストとして置いています。
*/
import { describe, expect, it } from "vitest";

import { installMode } from "@study-shiken/ui/InstallAppButton";

const IPHONE_SAFARI =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1";
const MAC_SAFARI = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const ANDROID_CHROME = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";

describe("installMode", () => {
  it("ホーム画面から開いているときは出さない", () => {
    expect(installMode({ standalone: true, hasPrompt: true, userAgent: ANDROID_CHROME, touchMac: false })).toBe("none");
  });
  it("ブラウザから知らせが来ていれば、インストールの画面を開く", () => {
    expect(installMode({ standalone: false, hasPrompt: true, userAgent: ANDROID_CHROME, touchMac: false })).toBe("prompt");
  });
  it("iPhone・iPad の Safari には手順を出す（iPad は Mac と名乗るので、画面に触れるかで見分ける）", () => {
    expect(installMode({ standalone: false, hasPrompt: false, userAgent: IPHONE_SAFARI, touchMac: false })).toBe("ios");
    expect(installMode({ standalone: false, hasPrompt: false, userAgent: MAC_SAFARI, touchMac: true })).toBe("ios");
  });
  it("知らせが来ないその他のブラウザ（iPhone の Chrome・PC の Safari）には出さない", () => {
    expect(installMode({ standalone: false, hasPrompt: false, userAgent: IPHONE_CHROME, touchMac: false })).toBe("none");
    expect(installMode({ standalone: false, hasPrompt: false, userAgent: MAC_SAFARI, touchMac: false })).toBe("none");
  });
});
