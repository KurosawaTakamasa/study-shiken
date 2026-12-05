/*
  情報処理安全確保支援士（SC）の試験の設定（spec.ts）・形式チェック（check.ts）・検証の照合（verify.ts）の単体テスト。
  決まりどおりの問題を3種類（科目A-2・科目B の1問1答・1問3答）用意し、1か所ずつ壊して、
  決まりどおりにエラーや警告が出ることを確かめます。
  最後に、置いてある本物の問題（apps/sc/content）がすべてエラーなしであることも確かめます。
*/
import { describe, expect, it } from "vitest";

import { checkQuestion, pastPdfName, tallyTable } from "./check";
import { loadQuestions } from "./content";
import { A2, B, checkSubjectSpec } from "./spec";
import { compareAnswers, expectedOf, reportMarkdown } from "./verify";

const TODAY = "2026-12-03";

/** 4つの選択肢の解説（テストの土台） */
const NOTES4 = [
  ["ア", "正しい。"],
  ["イ", "誤り。"],
  ["ウ", "誤り。"],
  ["エ", "誤り。"],
];

/** 決まりどおりの科目A-2 の自作の問題 */
function validA2() {
  const body: Record<string, unknown> = {
    id: "sc-a2-9001",
    exam: "sc",
    subject: "a2",
    domain: 1,
    topic: "テスト",
    level: "basic",
    status: "draft",
    question: "DNSSEC で得られる効果はどれか。",
    choices: ["応答の完全性", "通信の機密性", "DDoS の防止", "フィッシングの判定"],
  };
  const key: Record<string, unknown> = {
    id: "sc-a2-9001",
    answer: ["ア"],
    choiceNotes: NOTES4,
    explanation: "DNSSEC は署名で完全性を確かめる。",
    expl: [{ t: "p", text: "DNSSEC は署名で完全性を確かめる。" }],
    factCheck: { checkedOn: TODAY, sources: ["https://www.rfc-editor.org/rfc/rfc4033"] },
  };
  return { body, key };
}

/** 決まりどおりの過去問（令和7年度 秋期 午前Ⅱ 問3） */
function validPast() {
  const { body, key } = validA2();
  const rest = without(key, "factCheck");
  return {
    body: { ...body, id: "sc-r07a-03", source: { label: "令和7年度 秋期 情報処理安全確保支援士試験 午前Ⅱ 問3" } },
    key: { ...rest, id: "sc-r07a-03", pastCheck: { pdf: "2025r07a_sc_am2_qs.pdf", checkedOn: TODAY } },
  };
}

/** 決まりどおりの科目B の1問1答（選択肢6つ） */
function validSingle() {
  const labels = ["ア", "イ", "ウ", "エ", "オ", "カ"];
  return {
    body: {
      id: "sc-b-9001",
      exam: "sc",
      subject: "b",
      kind: "single",
      domain: 1,
      topic: "テスト",
      level: "advanced",
      status: "draft",
      passage: [
        { t: "p", text: "A 社は，Web サイトを運営している。" },
        { t: "code", lang: "javascript", text: "el.innerHTML = word;", caption: "図1 処理" },
      ],
      question: "図1 の脆弱性はどれか。",
      choices: ["一", "二", "三", "四", "五", "六"],
    } as Record<string, unknown>,
    key: {
      id: "sc-b-9001",
      answer: ["オ"],
      choiceNotes: labels.map((l) => [l, "理由。"]),
      explanation: "XSS である。",
      expl: [{ t: "code", lang: "javascript", text: "el.textContent = word;" }],
      factCheck: { checkedOn: TODAY, sources: ["https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html"] },
    } as Record<string, unknown>,
  };
}

/** 決まりどおりの科目B の1問3答 */
function validSet() {
  const part = { question: "どれか。", choices: ["一", "二", "三", "四"] };
  return {
    body: {
      id: "sc-b-9002",
      exam: "sc",
      subject: "b",
      kind: "set",
      domain: 6,
      topic: "テスト",
      level: "advanced",
      status: "draft",
      passage: [
        { t: "h", text: "〔現状〕" },
        { t: "table", caption: "表1 ルール", head: ["項番", "送信元", "動作"], rows: [["1", "any", "許可"]] },
      ],
      parts: [part, part, part].map((p, i) => ({ ...p, question: `設問${i + 1}はどれか。` })),
    } as Record<string, unknown>,
    key: {
      id: "sc-b-9002",
      parts: [
        { answer: ["イ"], choiceNotes: NOTES4 },
        { answer: ["エ"], choiceNotes: NOTES4 },
        { answer: ["ア"], choiceNotes: NOTES4 },
      ],
      explanation: "解説。",
      expl: [{ t: "p", text: "解説。" }],
      factCheck: { checkedOn: TODAY, sources: ["https://www.ipa.go.jp/security/vuln/websecurity/about.html"] },
    } as Record<string, unknown>,
  };
}

/** 項目を1つ除いた写しを作る（「その項目がないとき」を試すため） */
function without(obj: Record<string, unknown>, name: string): Record<string, unknown> {
  const copy = { ...obj };
  delete copy[name];
  return copy;
}

/** エラーの文の中に、その言葉を含むものがあるか */
const hasError = (errors: string[], word: string) => errors.some((e) => e.includes(word));

describe("試験の設定（spec.ts）", () => {
  it("科目A-2・科目B の分野の重みは合計 100 で、番号は 1 から続く", () => {
    expect(checkSubjectSpec(A2)).toEqual([]);
    expect(checkSubjectSpec(B)).toEqual([]);
  });

  it("重みの合計が 100 でなければ見つける", () => {
    const broken = { ...A2, domains: A2.domains.map((d) => (d.id === 1 ? { ...d, weight: 1 } : d)) };
    expect(checkSubjectSpec(broken)[0]).toContain("重みの合計");
  });
});

describe("形式チェック：決まりどおりの問題", () => {
  it.each([
    ["科目A-2 の自作", validA2()],
    ["科目A-2 の過去問", validPast()],
    ["科目B の1問1答", validSingle()],
    ["科目B の1問3答", validSet()],
  ])("%s はエラーも警告もない", (_name, q) => {
    expect(checkQuestion(q.body, q.key, TODAY)).toEqual({ errors: [], warnings: [] });
  });
});

describe("形式チェック：共通の決まり", () => {
  it("試験・科目が違えば、そこで止める（ほかの決まりが選べないため）", () => {
    const { body, key } = validA2();
    expect(checkQuestion({ ...body, exam: "clf" }, key, TODAY).errors).toHaveLength(1);
    expect(hasError(checkQuestion({ ...body, subject: "a1" }, key, TODAY).errors, "科目A-1 は後回し")).toBe(true);
  });

  it("body に知らない項目（正解のメモなど）があれば止める（正解をブラウザに送らないため）", () => {
    const { body, key } = validA2();
    expect(hasError(checkQuestion({ ...body, memo: "正解はア" }, key, TODAY).errors, "使えない項目")).toBe(true);
  });

  it("問題文・選択肢の「、」はエラー。コードの中の「、」はよい", () => {
    const { body, key } = validA2();
    expect(hasError(checkQuestion({ ...body, question: "次のうち、どれか。" }, key, TODAY).errors, "「、」")).toBe(true);
    const s = validSingle();
    const passage = [{ t: "code", lang: "javascript", text: "// 表示する、安全に" }];
    expect(checkQuestion({ ...s.body, passage }, s.key, TODAY).errors).toEqual([]);
  });

  it("自作の問題に factCheck がない・出典の URL が一次資料でなければ止める", () => {
    const { body, key } = validA2();
    expect(hasError(checkQuestion(body, { ...key, factCheck: undefined }, TODAY).errors, "factCheck")).toBe(true);
    const blog = { checkedOn: TODAY, sources: ["https://example.com/matome"] };
    expect(hasError(checkQuestion(body, { ...key, factCheck: blog }, TODAY).errors, "一次資料")).toBe(true);
  });

  it("事実の確認が半年より古ければ警告する", () => {
    const { body, key } = validA2();
    const old = { checkedOn: "2026-01-01", sources: ["https://www.rfc-editor.org/rfc/rfc4033"] };
    expect(checkQuestion(body, { ...key, factCheck: old }, TODAY).warnings[0]).toContain("確かめ直して");
  });
});

describe("形式チェック：科目A-2", () => {
  it("正解だけが目立って長ければ警告する", () => {
    const { body, key } = validA2();
    const choices = ["DNS の応答にデジタル署名を付けて，出どころと完全性を確かめられる", "通信の機密性", "DDoS の防止", "フィッシングの判定"];
    expect(checkQuestion({ ...body, choices }, key, TODAY).warnings[0]).toContain("目立って長い");
  });

  it("選択肢は4つ。正解は1つで、ア〜エの中", () => {
    const { body, key } = validA2();
    expect(hasError(checkQuestion({ ...body, choices: ["一", "二", "三"] }, key, TODAY).errors, "4 つ")).toBe(true);
    expect(hasError(checkQuestion(body, { ...key, answer: ["ア", "イ"] }, TODAY).errors, "1つに")).toBe(true);
    expect(hasError(checkQuestion(body, { ...key, answer: ["オ"] }, TODAY).errors, "範囲")).toBe(true);
  });

  it("すべての選択肢の解説がなければ止める", () => {
    const { body, key } = validA2();
    expect(hasError(checkQuestion(body, { ...key, choiceNotes: NOTES4.slice(0, 3) }, TODAY).errors, "エ の解説")).toBe(true);
  });

  it("ID の形が違えば止める", () => {
    const { body, key } = validA2();
    expect(hasError(checkQuestion({ ...body, id: "sc-0001" }, { ...key, id: "sc-0001" }, TODAY).errors, "id の形")).toBe(true);
  });
});

describe("形式チェック：過去問（IPA の利用条件）", () => {
  it("出典がなければ止める", () => {
    const { body, key } = validPast();
    expect(hasError(checkQuestion(without(body, "source"), key, TODAY).errors, "出典")).toBe(true);
  });

  it("出典の文の形・問番号が ID と合わなければ止める", () => {
    const { body, key } = validPast();
    expect(hasError(checkQuestion({ ...body, source: { label: "R7 秋 午前2 問3" } }, key, TODAY).errors, "の形にして")).toBe(true);
    const wrongNo = { label: "令和7年度 秋期 情報処理安全確保支援士試験 午前Ⅱ 問4" };
    expect(hasError(checkQuestion({ ...body, source: wrongNo }, key, TODAY).errors, "問番号")).toBe(true);
  });

  it("PDF と照らし合わせた記録がない・別の回の PDF を指していれば止める", () => {
    const { body, key } = validPast();
    expect(hasError(checkQuestion(body, { ...key, pastCheck: undefined }, TODAY).errors, "pastCheck")).toBe(true);
    const other = { pdf: "2024r06a_sc_am2_qs.pdf", checkedOn: TODAY };
    expect(hasError(checkQuestion(body, { ...key, pastCheck: other }, TODAY).errors, "2025r07a_sc_am2_qs.pdf")).toBe(true);
  });

  it("自作の問題に出典を付けると止める（画面で過去問と見分けがつかなくなるため）", () => {
    const { body, key } = validA2();
    expect(hasError(checkQuestion({ ...body, source: { label: "x" } }, key, TODAY).errors, "自作の問題に")).toBe(true);
  });

  it("年度・期の記号から PDF の名前を作る（平成31年度と令和元年度はどちらも2019年）", () => {
    expect(pastPdfName("r07a")).toBe("2025r07a_sc_am2_qs.pdf");
    expect(pastPdfName("h31h")).toBe("2019h31h_sc_am2_qs.pdf");
    expect(pastPdfName("r01a")).toBe("2019r01a_sc_am2_qs.pdf");
    expect(pastPdfName("r02o")).toBe("2020r02o_sc_am2_qs.pdf");
  });
});

describe("形式チェック：科目B", () => {
  it("1問1答の選択肢は4〜8つ", () => {
    const s = validSingle();
    const nine = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
    expect(hasError(checkQuestion({ ...s.body, choices: nine }, s.key, TODAY).errors, "4〜8")).toBe(true);
  });

  it("kind がなければ止める", () => {
    const s = validSingle();
    expect(hasError(checkQuestion(without(s.body, "kind"), s.key, TODAY).errors, "body.kind")).toBe(true);
  });

  it("1問3答は設問が3つ。key.parts の数もそろえる", () => {
    const s = validSet();
    const two = (s.body.parts as unknown[]).slice(0, 2);
    expect(hasError(checkQuestion({ ...s.body, parts: two }, s.key, TODAY).errors, "3つに")).toBe(true);
  });

  it("1問3答の設問ごとに、正解と全選択肢の解説を確かめる", () => {
    const s = validSet();
    const parts = [...(s.key.parts as object[])];
    parts[1] = { answer: ["ア"], choiceNotes: NOTES4.slice(0, 2) };
    expect(hasError(checkQuestion(s.body, { ...s.key, parts }, TODAY).errors, "設問2：choiceNotes に選択肢 ウ・エ")).toBe(true);
  });

  it("1問3答に answer を書いたら止める（設問ごとに parts へ書く）", () => {
    const s = validSet();
    expect(hasError(checkQuestion(s.body, { ...s.key, answer: ["ア"] }, TODAY).errors, "key.parts に設問ごと")).toBe(true);
  });

  it("事例の部品：表の列の数・知らない部品・JSON のコードを確かめる", () => {
    const s = validSet();
    const bad = [
      { t: "table", head: ["a", "b"], rows: [["1"]] },
      { t: "img", src: "x.png" },
      { t: "code", lang: "json", text: "{ 壊れた" },
    ];
    const errors = checkQuestion({ ...s.body, passage: bad }, s.key, TODAY).errors;
    expect(hasError(errors, "列の数")).toBe(true);
    expect(hasError(errors, "知らない部品")).toBe(true);
    expect(hasError(errors, "JSON として読めません")).toBe(true);
  });

  it("解説のコードは SC の言語（java など）で書ける。知らない言語は止める", () => {
    const s = validSingle();
    expect(checkQuestion(s.body, { ...s.key, expl: [{ t: "code", lang: "java", text: "ps.setInt(1, id);" }] }, TODAY).errors).toEqual([]);
    expect(hasError(checkQuestion(s.body, { ...s.key, expl: [{ t: "code", lang: "cobol", text: "x" }] }, TODAY).errors, "lang は")).toBe(true);
  });
});

describe("数の表", () => {
  it("自作と過去問を分けて数える", () => {
    const items = [
      { id: "sc-a2-0001", subject: "a2", domain: 1, level: "basic", status: "draft" },
      { id: "sc-r07a-01", subject: "a2", domain: 1, level: "basic", status: "reviewed" },
    ];
    expect(tallyTable(A2, items)[3]).toBe("| 1 暗号・認証・PKI | 22% | 1 | 0 | 1 | 1 |");
  });
});

describe("置いてある本物の問題（apps/sc/content）", () => {
  it("すべてエラーなし", () => {
    const all = loadQuestions();
    expect(all.length).toBeGreaterThan(0);
    for (const q of all) {
      expect(q.error, q.id).toBeUndefined();
      // 本物の問題は、確かめた日（checkedOn）が作った日になるので、決まった日（TODAY）ではなく、今日の日付で調べる
      // （TODAY のままだと、2026-12-03 より後に確かめた問題が「未来の日付」で止まる。2026-12-05 に直した）。
      // 日本の日付にするのは、夜9時より前（UTC では前の日）に動かしたときに、今日の問題が「未来」にならないようにするため
      const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tokyo" });
      expect(checkQuestion(q.body, q.key, today).errors, q.id).toEqual([]);
    }
  });
});

describe("検証の照合（verify.ts）", () => {
  const ok = (id: string, answer: string[]) => ({ id, answer, confidence: "high" as const, reasoning: "理由", concerns: [] });

  it("key から設問ごとの正解を取り出す", () => {
    expect(expectedOf({ answer: ["ウ"] })).toEqual(["ウ"]);
    expect(expectedOf({ parts: [{ answer: ["イ"] }, { answer: ["エ"] }, { answer: ["ア"] }] })).toEqual(["イ", "エ", "ア"]);
  });

  it("一致・指摘なし・自信が low でなければ合格", () => {
    const rows = compareAnswers(["sc-a2-0001"], [ok("sc-a2-0001", ["ウ"])], { "sc-a2-0001": ["ウ"] });
    expect(rows[0].pass).toBe(true);
  });

  it("1問3答は、違った設問の番号を報告する", () => {
    const rows = compareAnswers(["sc-b-0002"], [ok("sc-b-0002", ["イ", "ア", "ウ"])], { "sc-b-0002": ["イ", "エ", "ウ"] });
    expect(rows[0].pass).toBe(false);
    expect(rows[0].reasons[0]).toContain("設問2");
  });

  it("指摘がある・自信が low・答えがないものは要確認", () => {
    const keys = { a: ["ア"], b: ["ア"], c: ["ア"] };
    const rows = compareAnswers(["a", "b", "c"], [{ ...ok("a", ["ア"]), concerns: ["正解が2つ"] }, { ...ok("b", ["ア"]), confidence: "low" }], keys);
    expect(rows.map((r) => r.pass)).toEqual([false, false, false]);
    expect(reportMarkdown("sc-b00", rows)).toContain("要確認：3 問");
  });
});
