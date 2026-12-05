/*
  SC の問題のファイルを、回を組む形に直す関数（sc-format.ts）の単体テスト。
  科目A-2 だけを使うこと・記号 ア〜エ のまま読むこと・body の知らない項目を写さないことを確かめます。
*/
import { describe, expect, it } from "vitest";

import { fromScFiles, scBodyToQuestion, scKeyToQuestion } from "./sc-format";

/** SC の科目A-2 の body（apps/sc/content の形） */
const a2Body = {
  id: "sc-a2-0001",
  exam: "sc",
  subject: "a2",
  domain: 1,
  topic: "TLS 1.3",
  level: "basic",
  status: "reviewed",
  question: "適切なものはどれか。",
  blocks: [{ t: "table", head: ["項目", "値"], rows: [["a", "b"]] }],
  choices: ["ア", "イ", "ウ", "エ"],
};

/** SC の key */
const a2Key = {
  id: "sc-a2-0001",
  answer: ["ウ"],
  explanation: "解説",
  expl: [{ t: "p", text: "解説" }],
  choiceNotes: [["ウ", "正しい"]],
  factCheck: { checkedOn: "2026-12-03", sources: ["https://www.rfc-editor.org/rfc/rfc8446"] },
  topicIds: ["A1-01"],
};

describe("SC の問題を回を組む形に直す", () => {
  it("科目A-2 の body：answerCount は 1、表はそのまま、知らない項目は写さない", () => {
    const q = scBodyToQuestion({ ...a2Body, answerMemo: "ウ" });
    expect(q).toEqual({
      id: "sc-a2-0001",
      exam: "sc",
      domain: 1,
      topic: "TLS 1.3",
      level: "basic",
      status: "reviewed",
      question: "適切なものはどれか。",
      blocks: a2Body.blocks,
      choices: ["ア", "イ", "ウ", "エ"],
      answerCount: 1,
    });
    expect(JSON.stringify(q)).not.toContain("answerMemo");
  });

  it("過去問の出典（source）は、あれば写す", () => {
    const source = { label: "令和7年度 秋期 情報処理安全確保支援士試験 午前Ⅱ 問1" };
    expect(scBodyToQuestion({ ...a2Body, id: "sc-r07a-01", source })?.source).toEqual(source);
  });

  it("科目B（subject が b）は読み飛ばす", () => {
    expect(scBodyToQuestion({ id: "sc-b-0001", exam: "sc", subject: "b", kind: "single" })).toBeNull();
  });

  it("key：正解は ウ のまま。作業の記録（factCheck・topicIds）は写さない", () => {
    const k = scKeyToQuestion(a2Key);
    expect(k).toEqual({ id: "sc-a2-0001", answer: ["ウ"], explanation: "解説", expl: a2Key.expl, choiceNotes: [["ウ", "正しい"]] });
  });

  it("まとめて直すとき、科目B の key は残さない", () => {
    const r = fromScFiles([a2Body, { id: "sc-b-0001", subject: "b" }], [a2Key, { id: "sc-b-0001", parts: [] }]);
    expect(r.bodies.map((b) => b.id)).toEqual(["sc-a2-0001"]);
    expect(r.keys.map((k) => k.id)).toEqual(["sc-a2-0001"]);
  });
});
