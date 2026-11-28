/*
  shared/account-deletion.ts の単体テスト。
  退会の Lambda が「25件ずつに分けるか」を正しく判断できることと、手順名・画面のメッセージ・索引の名前の決まりを確かめます。
*/
import { describe, expect, it } from "vitest";

import {
  chunk,
  DELETE_ACCOUNT_FAILED_MESSAGE,
  DELETED_USER_ID,
  toKebabCase,
  USER_ID_INDEX,
} from "./account-deletion";

describe("chunk", () => {
  it("決まった件数ずつに分け、最後は余りになる", () => {
    const items = Array.from({ length: 53 }, (_, i) => i);
    const parts = chunk(items, 25);
    expect(parts.map((p) => p.length)).toEqual([25, 25, 3]);
    expect(parts.flat()).toEqual(items);
  });

  it("空の配列なら空の配列を返す", () => {
    expect(chunk([], 25)).toEqual([]);
  });

  it("ちょうど割り切れるときは、空の小分けを作らない", () => {
    expect(chunk([1, 2, 3, 4], 2)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it("size が1未満・整数でないときはエラー", () => {
    expect(() => chunk([1], 0)).toThrow();
    expect(() => chunk([1], 1.5)).toThrow();
  });
});

describe("DELETED_USER_ID", () => {
  it("Cognito の sub（UUID の形）と重ならない値である", () => {
    const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    expect(uuid.test(DELETED_USER_ID)).toBe(false);
  });
});

describe("toKebabCase", () => {
  it("モデルの名前を、小文字のケバブケースにする", () => {
    expect(toKebabCase("ExamSession")).toBe("exam-session");
    expect(toKebabCase("AnswerHistory")).toBe("answer-history");
    expect(toKebabCase("PassPurchase")).toBe("pass-purchase");
    expect(toKebabCase("UserStats")).toBe("user-stats");
  });

  it("1語の名前は小文字にするだけ", () => {
    expect(toKebabCase("Attempt")).toBe("attempt");
    expect(toKebabCase("Entitlement")).toBe("entitlement");
  });
});

describe("DELETE_ACCOUNT_FAILED_MESSAGE", () => {
  it("内部の手順名（英字の step）を含まない", () => {
    expect(DELETE_ACCOUNT_FAILED_MESSAGE).not.toMatch(/[A-Za-z]/);
  });

  it("依頼の形（お試しください）にせず、もう一度押せば残りが消えることを伝える", () => {
    expect(DELETE_ACCOUNT_FAILED_MESSAGE).not.toContain("ください");
    expect(DELETE_ACCOUNT_FAILED_MESSAGE).toContain("もう一度");
  });
});

describe("USER_ID_INDEX", () => {
  it("どの索引も userId で引く名前（…ByUserId…）で、モデルの名前（先頭は小文字）から始まる", () => {
    for (const [model, index] of Object.entries(USER_ID_INDEX)) {
      // 例：ExamSession → "examSessionsByUserId"。複数形の付け方（s・ies）までは確かめない
      const head = model[0].toLowerCase() + model.slice(1, -1);
      expect(index.startsWith(head)).toBe(true);
      expect(index).toContain("ByUserId");
    }
  });
});
