/*
  shared/sns.ts（SNS の1日1問の自動配信）の単体テスト。
  X の API や DB の代わりに「呼ばれたことを覚えるだけの偽物」を渡して、本当には投稿せずに、
  投稿の流れ（承認していないものは投稿しない、同じ問題を2回投稿しない、失敗したらやり直せる）を確かめます。
  あわせて、問題の一覧（shared/sns-bodies.ts・src/lib/sns-keys.ts）に足し忘れがないことも確かめます。
*/

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  buildXPostText,
  checkSnsQueue,
  deliveredSnsItems,
  isSnsExplanationPublic,
  isSnsPageIndexable,
  pickLatestDelivered,
  pickRelatedSnsQuestions,
  snsPageLastModified,
  runDailyPost,
  snsPostLogId,
  snsQueueSchema,
  snsVerifyProblems,
  xPostLength,
  xTextLength,
  X_TEXT_MAX,
  type DailyPostDeps,
  type SnsQueueItem,
} from "./sns";
import { SNS_BODIES, snsStatusOf } from "./sns-bodies";
import type { QuestionStatus } from "./types/question";

/** テスト用の配信の予定1件分（一部の項目だけ変えて使えるようにする） */
function item(overrides: Partial<SnsQueueItem> = {}): SnsQueueItem {
  return {
    date: "2026-11-20",
    questionId: "sns-0001",
    xText: "今日の1問",
    altText: "問題の画像",
    approved: true,
    ...overrides,
  };
}

/** どの問題も reviewed（確認済み）として答える関数 */
const allReviewed = (): QuestionStatus => "reviewed";

describe("xTextLength（X の数え方での長さ）", () => {
  it("半角の英数字と記号は、1文字で 1", () => {
    expect(xTextLength("abc 123 #x")).toBe(10);
  });

  it("日本語は、1文字で 2", () => {
    expect(xTextLength("今日の1問")).toBe(9); // 今・日・の・問 が 2 ずつ、1 が 1
  });

  it("絵文字は、1つで 2（2つ分の符号でできているが、1文字として数える）", () => {
    expect(xTextLength("🤔")).toBe(2);
  });

  it("投稿の長さは、本文に、改行（1）と URL（23）を足したもの", () => {
    expect(xPostLength(item({ xText: "abc" }))).toBe(3 + 1 + 23);
  });
});

describe("buildXPostText（投稿する本文）", () => {
  it("本文のあとに改行して、問題ページの URL（どこから来たかの記録つき）を付ける", () => {
    expect(buildXPostText(item(), "https://example.com")).toBe(
      "今日の1問\nhttps://example.com/q/sns-0001?utm_source=x&utm_medium=social&utm_campaign=daily_q",
    );
  });
});

describe("snsQueueSchema（配信の予定の形）", () => {
  it("正しい形は通る", () => {
    expect(snsQueueSchema.safeParse([item()]).success).toBe(true);
  });

  it("問題プールの問題（alg-0001）は、予定に書けない（有料の問題を無料で公開しないため）", () => {
    expect(snsQueueSchema.safeParse([item({ questionId: "alg-0001" })]).success).toBe(false);
  });

  it("approved がない・知らない項目があるものは通らない", () => {
    // approved を取り除いた予定を作る（Record<string, unknown> ＝「名前 → 何かの値」の入れ物として扱い、項目を消す）
    const withoutApproved: Record<string, unknown> = { ...item() };
    delete withoutApproved.approved;
    expect(snsQueueSchema.safeParse([withoutApproved]).success).toBe(false);
    expect(snsQueueSchema.safeParse([{ ...item(), memo: "x" }]).success).toBe(false);
  });
});

describe("isSnsExplanationPublic（問題ページに解説を最初から載せてよいか）", () => {
  const queue = [item({ date: "2026-11-20", questionId: "sns-0001" }), item({ date: "2026-11-21", questionId: "sns-0002", approved: false })];

  it("配信の当日は載せない（まず自分で解いてもらう）。翌日からは載せる", () => {
    expect(isSnsExplanationPublic(queue, "sns-0001", "2026-11-19")).toBe(false);
    expect(isSnsExplanationPublic(queue, "sns-0001", "2026-11-20")).toBe(false);
    expect(isSnsExplanationPublic(queue, "sns-0001", "2026-11-21")).toBe(true);
    expect(isSnsExplanationPublic(queue, "sns-0001", "2027-01-01")).toBe(true);
  });

  it("承認されていない（投稿しない）予定や、予定にない問題は載せない", () => {
    expect(isSnsExplanationPublic(queue, "sns-0002", "2026-12-31")).toBe(false);
    expect(isSnsExplanationPublic(queue, "sns-0999", "2026-12-31")).toBe(false);
  });
});

describe("isSnsPageIndexable（問題ページを検索に出してよいか。2026-11-21）", () => {
  const queue = [item({ date: "2026-11-20", questionId: "sns-0001" }), item({ date: "2026-11-21", questionId: "sns-0002", approved: false })];

  it("解説が載る日（配信の翌日）から検索に出す。配信の当日まではまだ出さない", () => {
    expect(isSnsPageIndexable(queue, "sns-0001", "2026-11-19")).toBe(false);
    expect(isSnsPageIndexable(queue, "sns-0001", "2026-11-20")).toBe(false);
    expect(isSnsPageIndexable(queue, "sns-0001", "2026-11-21")).toBe(true);
  });

  it("承認されていない予定や、予定にない問題は検索に出さない", () => {
    expect(isSnsPageIndexable(queue, "sns-0002", "2026-12-31")).toBe(false);
    expect(isSnsPageIndexable(queue, "sns-0999", "2026-12-31")).toBe(false);
  });
});

describe("snsPageLastModified（sitemap に書く、問題ページを最後に変えた日）", () => {
  const queue = [
    item({ date: "2026-11-25", questionId: "sns-0001" }),
    item({ date: "2026-11-20", questionId: "sns-0001" }), // 同じ問題の2回目の予定（早いほうで決める）
    item({ date: "2026-11-21", questionId: "sns-0002", approved: false }),
  ];

  it("配信の当日は配信の日、翌日からは解説が入った日（配信の翌日）", () => {
    expect(snsPageLastModified(queue, "sns-0001", "2026-11-20")).toBe("2026-11-20");
    expect(snsPageLastModified(queue, "sns-0001", "2026-11-21")).toBe("2026-11-21");
    expect(snsPageLastModified(queue, "sns-0001", "2027-01-01")).toBe("2026-11-21");
  });

  it("まだ配信していない・承認されていない・予定にない問題は、日付を決めない", () => {
    expect(snsPageLastModified(queue, "sns-0001", "2026-11-19")).toBeUndefined();
    expect(snsPageLastModified(queue, "sns-0002", "2026-12-31")).toBeUndefined();
    expect(snsPageLastModified(queue, "sns-0999", "2026-12-31")).toBeUndefined();
  });

  it("月をまたぐときも、翌日を正しく数える", () => {
    expect(snsPageLastModified([item({ date: "2026-11-30" })], "sns-0001", "2026-12-05")).toBe("2026-12-01");
  });
});

describe("deliveredSnsItems（一覧ページに並べる、配信した問題）", () => {
  const queue = [
    item({ date: "2026-11-20", questionId: "sns-0001" }),
    item({ date: "2026-11-21", questionId: "sns-0002" }),
    item({ date: "2026-11-22", questionId: "sns-0003" }),
    item({ date: "2026-11-19", questionId: "sns-0004", approved: false }),
    item({ date: "2026-11-23", questionId: "sns-0001" }), // 同じ問題の2回目
  ];

  it("今日までに配信した、承認済みの問題だけを、新しい順に返す（今日の分も入る）", () => {
    expect(deliveredSnsItems(queue, "2026-11-21").map((q) => q.questionId)).toEqual(["sns-0002", "sns-0001"]);
  });

  it("同じ問題が2回あっても1回だけ、早いほうの日で返す", () => {
    const result = deliveredSnsItems(queue, "2026-11-30");
    expect(result.map((q) => q.questionId)).toEqual(["sns-0003", "sns-0002", "sns-0001"]);
    expect(result.find((q) => q.questionId === "sns-0001")?.date).toBe("2026-11-20");
  });

  it("まだ1問も配信していない日は空", () => {
    expect(deliveredSnsItems(queue, "2026-11-01")).toEqual([]);
  });
});

describe("pickRelatedSnsQuestions（問題ページの「前・次・同じ分野の問題」）", () => {
  // 配信の新しい順（deliveredSnsItems と同じ並び）
  const delivered = [
    { id: "sns-0005", subCategory: "array" },
    { id: "sns-0004", subCategory: "search" },
    { id: "sns-0003", subCategory: "array" },
    { id: "sns-0002", subCategory: "array" },
    { id: "sns-0001", subCategory: "array" },
  ];

  it("前は1つ前に配信した問題、次は1つあとに配信した問題。同じ分野からは、今の問題と前・次を除く", () => {
    const result = pickRelatedSnsQuestions(delivered, "sns-0003", "array", 3);
    expect(result.prev?.id).toBe("sns-0002");
    expect(result.next?.id).toBe("sns-0004");
    expect(result.sameField.map((q) => q.id)).toEqual(["sns-0005", "sns-0001"]);
  });

  it("いちばん新しい問題には次がなく、いちばん古い問題には前がない", () => {
    expect(pickRelatedSnsQuestions(delivered, "sns-0005", "array", 3).next).toBeUndefined();
    expect(pickRelatedSnsQuestions(delivered, "sns-0001", "array", 3).prev).toBeUndefined();
  });

  it("同じ分野の問題は、指定した数まで", () => {
    expect(pickRelatedSnsQuestions(delivered, "sns-0004", "array", 2).sameField.map((q) => q.id)).toEqual([
      "sns-0002",
      "sns-0001",
    ]);
  });

  it("今の問題がまだ配信していないときは、前・次を出さず、同じ分野の問題だけを返す", () => {
    const result = pickRelatedSnsQuestions(delivered, "sns-0009", "array", 3);
    expect(result.prev).toBeUndefined();
    expect(result.next).toBeUndefined();
    expect(result.sameField.map((q) => q.id)).toEqual(["sns-0005", "sns-0003", "sns-0002"]);
  });
});

describe("pickLatestDelivered（記事の最後に並べる「今日の1問」）", () => {
  // 配信の新しい順（deliveredSnsItems と同じ並び）
  const delivered = [
    { id: "sns-0005", subCategory: "array" },
    { id: "sns-0004", subCategory: "search" },
    { id: "sns-0003", subCategory: "array" },
    { id: "sns-0002", subCategory: "sort" },
    { id: "sns-0001", subCategory: "array" },
  ];

  it("分野を指定したときは、その分野の問題だけを、新しい順に count 問まで返す", () => {
    expect(pickLatestDelivered(delivered, 2, ["array"]).map((q) => q.id)).toEqual(["sns-0005", "sns-0003"]);
    expect(pickLatestDelivered(delivered, 3, ["search", "sort"]).map((q) => q.id)).toEqual(["sns-0004", "sns-0002"]);
  });

  it("分野を指定しないときは、分野を問わず、新しい順に count 問まで返す", () => {
    expect(pickLatestDelivered(delivered, 3).map((q) => q.id)).toEqual(["sns-0005", "sns-0004", "sns-0003"]);
  });

  it("合う問題がないときは、空の配列を返す（記事の部品は何も出さない）", () => {
    expect(pickLatestDelivered(delivered, 3, ["hash"])).toEqual([]);
    expect(pickLatestDelivered([], 3)).toEqual([]);
  });
});

describe("checkSnsQueue（配信の予定の確認）", () => {
  it("誤りがなければ、空の配列を返す", () => {
    expect(checkSnsQueue([item(), item({ date: "2026-11-21", questionId: "sns-0002" })], allReviewed)).toEqual([]);
  });

  it("同じ日の予定が2件あると誤り", () => {
    const errors = checkSnsQueue([item(), item({ questionId: "sns-0002" })], allReviewed);
    expect(errors.join("\n")).toContain("同じ日の予定が2件");
  });

  it("同じ問題が2回入っていると誤り", () => {
    const errors = checkSnsQueue([item(), item({ date: "2026-11-21" })], allReviewed);
    expect(errors.join("\n")).toContain("同じ問題が2回");
  });

  it("問題のファイルがないと誤り", () => {
    expect(checkSnsQueue([item()], () => undefined).join("\n")).toContain("がありません");
  });

  it("確認していない問題（draft）を approved: true にすると誤り", () => {
    expect(checkSnsQueue([item()], () => "draft").join("\n")).toContain("status が draft");
  });

  it("確認していない問題でも、approved: false なら誤りではない（下書きとして置いておける）", () => {
    expect(checkSnsQueue([item({ approved: false })], () => "draft")).toEqual([]);
  });

  it("本文が長すぎると誤り", () => {
    // 「あ」は 2 と数えるので、129 文字で 258。これに改行と URL の 24 を足すと 282 で、上限の 280 を超える
    const errors = checkSnsQueue([item({ xText: "あ".repeat(129) })], allReviewed);
    expect(errors.join("\n")).toContain("長すぎます");
    expect(checkSnsQueue([item({ xText: "あ".repeat(128) })], allReviewed)).toEqual([]);
    expect(X_TEXT_MAX).toBe(280);
  });

  it("実在しない日付は誤り", () => {
    expect(checkSnsQueue([item({ date: "2026-02-30" })], allReviewed).join("\n")).toContain("日付が正しくありません");
  });
});

/**
 * 偽物の部品をそろえる。
 * calls に、呼ばれた順に名前を書き足していくので、「何が、どの順で呼ばれたか」をあとで確かめられます。
 * logs は投稿の記録（SnsPostLog）の代わりで、ID を入れておく入れ物です。
 */
function fakeDeps(overrides: Partial<DailyPostDeps> = {}) {
  const calls: string[] = [];
  const logs = new Set<string>();
  const posted: { text: string; mediaId: string }[] = [];
  const deps: DailyPostDeps = {
    today: "2026-11-20",
    queue: [item()],
    origin: "https://example.com",
    statusOf: allReviewed,
    claim: async (logId) => {
      calls.push("claim");
      if (logs.has(logId)) return false;
      logs.add(logId);
      return true;
    },
    release: async (logId) => {
      calls.push("release");
      logs.delete(logId);
    },
    markPosted: async () => {
      calls.push("markPosted");
    },
    fetchImage: async () => {
      calls.push("fetchImage");
      return new Uint8Array([1, 2, 3]);
    },
    x: {
      uploadImage: async () => {
        calls.push("uploadImage");
        return "media-1";
      },
      setAltText: async () => {
        calls.push("setAltText");
      },
      createPost: async (text, mediaId) => {
        calls.push("createPost");
        posted.push({ text, mediaId });
        return "post-1";
      },
    },
    ...overrides,
  };
  return { deps, calls, logs, posted };
}

describe("runDailyPost（今日の1問を投稿する）", () => {
  it("承認済みの今日の予定があれば、記録 → 画像 → 代替テキスト → 投稿 → 記録の更新 の順に進む", async () => {
    const { deps, calls, posted } = fakeDeps();
    const result = await runDailyPost(deps);
    expect(result).toEqual({ outcome: "posted", questionId: "sns-0001", postId: "post-1" });
    expect(calls).toEqual(["claim", "fetchImage", "uploadImage", "setAltText", "createPost", "markPosted"]);
    expect(posted).toEqual([{ text: buildXPostText(item(), "https://example.com"), mediaId: "media-1" }]);
  });

  it("今日の予定がなければ、何もしない", async () => {
    const { deps, calls } = fakeDeps({ today: "2026-11-21" });
    expect(await runDailyPost(deps)).toEqual({ outcome: "no-item" });
    expect(calls).toEqual([]);
  });

  it("approved: false の予定は、投稿しない", async () => {
    const { deps, calls } = fakeDeps({ queue: [item({ approved: false })] });
    expect(await runDailyPost(deps)).toEqual({ outcome: "not-approved", questionId: "sns-0001" });
    expect(calls).toEqual([]);
  });

  it("問題が確認済み（reviewed）でなければ、approved: true でも投稿しない", async () => {
    const { deps, calls } = fakeDeps({ statusOf: () => "verified" });
    expect(await runDailyPost(deps)).toEqual({ outcome: "not-reviewed", questionId: "sns-0001" });
    expect(calls).toEqual([]);
  });

  it("同じ日にもう一度動かしても、2回目は投稿しない", async () => {
    const { deps, posted } = fakeDeps();
    await runDailyPost(deps);
    expect(await runDailyPost(deps)).toEqual({ outcome: "already", questionId: "sns-0001" });
    expect(posted).toHaveLength(1);
  });

  it("投稿する前に失敗したら、記録を消してエラーを投げる（次に動かすと、やり直せる）", async () => {
    const { deps, calls, logs, posted } = fakeDeps();
    deps.x.uploadImage = async () => {
      throw new Error("X の API が失敗した");
    };
    await expect(runDailyPost(deps)).rejects.toThrow("X の API が失敗した");
    expect(calls).toEqual(["claim", "fetchImage", "release"]);
    expect(logs.has(snsPostLogId("sns-0001"))).toBe(false);
    expect(posted).toHaveLength(0);
  });

  it("投稿のあとの記録の更新で失敗しても、記録は消さない（消すと、次に動かしたとき2回目を投稿してしまう）", async () => {
    const { deps, calls, logs } = fakeDeps();
    deps.markPosted = async () => {
      throw new Error("DB が失敗した");
    };
    await expect(runDailyPost(deps)).rejects.toThrow("DB が失敗した");
    expect(calls).not.toContain("release");
    expect(logs.has(snsPostLogId("sns-0001"))).toBe(true);
  });
});

describe("snsVerifyProblems（検証役の結果）", () => {
  // 4択のアルゴリズムの問題（正解はイ）
  const body = { ...SNS_BODIES[0], id: "sns-0001", optionCount: 4 };
  /** 検証役の結果を作る（matched が、当てはまると判定した選択肢） */
  const result = (matched: string[], notes = "") => ({
    questionId: "sns-0001",
    language: "python",
    computed: "11",
    answer: matched.length === 1 ? matched[0] : null,
    options: ["ア", "イ", "ウ", "エ"].map((choice) => ({ choice, text: "", matches: matched.includes(choice) })),
    notes,
  });

  it("正解の選択肢だけが当てはまると判定していれば合格", () => {
    expect(snsVerifyProblems(body, "イ", { python: result(["イ"]) })).toEqual([]);
  });

  it("結果がなければ不合格", () => {
    expect(snsVerifyProblems(body, "イ", {}).join("\n")).toContain("python の結果");
  });

  it("違う選択肢を答えていれば不合格", () => {
    expect(snsVerifyProblems(body, "イ", { python: result(["ウ"]) }).join("\n")).toContain("正解（イ）と合いません");
  });

  it("当てはまる選択肢が2つあれば不合格（答えが1つに決まらない問題）", () => {
    expect(snsVerifyProblems(body, "イ", { python: result(["イ", "エ"]) })).not.toEqual([]);
  });

  it("一部の選択肢しか判定していなければ不合格", () => {
    const partial = { ...result(["イ"]), options: result(["イ"]).options.slice(0, 2) };
    expect(snsVerifyProblems(body, "イ", { python: partial }).join("\n")).toContain("選択肢の数");
  });

  it("検証役が不備を指摘していれば不合格", () => {
    expect(snsVerifyProblems(body, "イ", { python: result(["イ"], "問題文があいまい") }).join("\n")).toContain("不備を指摘");
  });

  it("セキュリティの問題は、検証役 review の結果を見る", () => {
    const security = { ...body, category: "security" as const };
    expect(snsVerifyProblems(security, "イ", { python: result(["イ"]) }).join("\n")).toContain("review の結果");
    expect(snsVerifyProblems(security, "イ", { review: { ...result(["イ"]), language: "review" } })).toEqual([]);
  });
});

describe("配信専用の問題の一覧（足し忘れがないこと）", () => {
  // __dirname はこのファイルがあるフォルダー（shared）。1つ上がリポジトリの一番上
  const snsDir = join(__dirname, "..", "content", "sns");
  const namesIn = (dir: string) =>
    readdirSync(join(snsDir, dir))
      .filter((name) => name.endsWith(".json"))
      .map((name) => name.slice(0, -".json".length))
      .sort();

  /** フォルダの中の問題を、ID 順に読んで配列にする（npm run sns:build と同じ並び） */
  const readAll = (dir: string) => namesIn(dir).map((name) => JSON.parse(readFileSync(join(snsDir, dir, `${name}.json`), "utf8")));
  const generated = (file: string) => JSON.parse(readFileSync(join(snsDir, file), "utf8"));

  it("まとめたファイル（bodies.generated.json）が、content/sns/body の中身と同じ（npm run sns:build の実行し忘れがない）", () => {
    expect(generated("bodies.generated.json")).toEqual(readAll("body"));
    expect(SNS_BODIES.map((body) => body.id)).toEqual(namesIn("body"));
  });

  it("まとめたファイル（keys.generated.json）が、content/sns/key の中身と同じ", () => {
    expect(generated("keys.generated.json")).toEqual(readAll("key"));
  });

  it("本文をまとめたファイルに、正解・解説が混ざっていない", () => {
    // 本文のファイルはブラウザに送ってよいもの。正解の項目（answer・choiceNotes・expl）が入っていたら事故
    const text = readFileSync(join(snsDir, "bodies.generated.json"), "utf8");
    for (const word of ['"answer"', '"choiceNotes"', '"expl"', '"aim"']) expect(text).not.toContain(word);
  });

  it("配信の予定（queue.json）は、決まった形で、問題も実在する", () => {
    const queue = snsQueueSchema.parse(JSON.parse(readFileSync(join(snsDir, "queue.json"), "utf8")));
    expect(checkSnsQueue(queue, snsStatusOf)).toEqual([]);
  });
});
