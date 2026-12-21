/*
  形式チェック（check.ts）・サービスの名前の一覧（services.ts）・検証の照合（verify.ts）の単体テスト。
  正しい問題を1つ用意し、1か所ずつ壊して、決まりどおりにエラーや警告が出ることを確かめます。
  最後に、置いてある本物の問題（apps/clf・apps/saa の content）がすべてエラーなしであることも確かめます。
  2026-12-21 から、解説の図（figure）の形と、画像のファイルがあるかの確かめ（missingFigureFiles）も、いちばん下で確かめます。
*/
import { describe, expect, it } from "vitest";

import { CLF, SAA } from "@study-shiken/cert-core/exam-spec";

import { boldProblems, checkQuestion, tallyTable } from "./check";
import { figureFilePath, loadQuestions, missingFigureFiles } from "./content";
import { findGkSyllabusItem, GK_SYLLABUS } from "./gk-syllabus";
import { findPyjSyllabusItem, PYJ_SYLLABUS } from "./pyj-syllabus";
import { findLifecycle, findOutOfScope } from "./services";
import { compareAnswers, reportMarkdown } from "./verify";

const TODAY = "2026-12-01";

/** 決まりどおりの CLF の問題（テストの土台） */
function validClf() {
  const body = {
    id: "clf-9001",
    exam: "clf",
    domain: 3,
    topic: "テスト",
    level: "basic",
    status: "draft",
    question: "ある会社は，API の操作の記録を残したい。最も適したサービスはどれか。",
    choices: ["AWS CloudTrail", "Amazon CloudWatch", "AWS Config", "AWS Trusted Advisor"],
    answerCount: 1,
  };
  const key = {
    id: "clf-9001",
    answer: ["A"],
    explanation: "CloudTrail は API の操作を記録する。",
    expl: [{ t: "p", text: "CloudTrail は API の操作を記録する。" }],
    choiceNotes: [
      ["A", "正しい。"],
      ["B", "メトリクスとログ。"],
      ["C", "設定の変化。"],
      ["D", "ベストプラクティスの確認。"],
    ],
    factCheck: { checkedOn: "2026-12-01", sources: ["https://docs.aws.amazon.com/awscloudtrail/latest/userguide/cloudtrail-user-guide.html"] },
  };
  return { body, key };
}

/** 決まりどおりの SAA の複数選択の問題 */
function validSaaMulti() {
  const { body, key } = validClf();
  return {
    body: {
      ...body,
      id: "saa-9001",
      exam: "saa",
      level: "advanced",
      question: "ある会社は，Web アプリケーションを高可用にしたい。運用の手間を最小にする組み合わせはどれか。（2つ選択）",
      choices: ["選択肢の一", "選択肢の二", "選択肢の三", "選択肢の四", "選択肢の五"],
      answerCount: 2,
    },
    key: { ...key, id: "saa-9001", answer: ["A", "C"], choiceNotes: ["A", "B", "C", "D", "E"].map((l) => [l, "理由。"]) },
  };
}

describe("checkQuestion：正しい問題", () => {
  it("CLF の択一も SAA の複数選択も、エラーも警告もない", () => {
    const a = validClf();
    expect(checkQuestion(a.body, a.key, TODAY)).toEqual({ errors: [], warnings: [] });
    const b = validSaaMulti();
    expect(checkQuestion(b.body, b.key, TODAY)).toEqual({ errors: [], warnings: [] });
  });
});

describe("checkQuestion：形", () => {
  it("試験・ID・分野・難易度・状態の誤りを見つける", () => {
    const { body, key } = validClf();
    expect(checkQuestion({ ...body, exam: "aif" }, key, TODAY).errors[0]).toMatch(/body.exam/);
    const r = checkQuestion({ ...body, id: "saa-0001", domain: 5, level: "hard", status: "done" }, { ...key, id: "saa-0001" }, TODAY);
    expect(r.errors.join("\n")).toMatch(/body.id の形/);
    expect(r.errors.join("\n")).toMatch(/body.domain は 1〜4/);
    expect(r.errors.join("\n")).toMatch(/body.level/);
    expect(r.errors.join("\n")).toMatch(/body.status/);
  });

  it("body に知らない項目があると止める（正解のメモがブラウザに送られないように）", () => {
    const { body, key } = validClf();
    expect(checkQuestion({ ...body, memo: "正解は A" }, key, TODAY).errors.join()).toMatch(/使えない項目/);
  });

  it("選択肢の数・複数選択の書き方・正解の数を確かめる", () => {
    const { body, key } = validClf();
    expect(checkQuestion({ ...body, choices: body.choices.slice(0, 3) }, key, TODAY).errors.join()).toMatch(/選択肢は 4 つ/);
    const m = validSaaMulti();
    expect(checkQuestion({ ...m.body, question: "どれか。" }, m.key, TODAY).errors.join()).toMatch(/（2つ選択）/);
    expect(checkQuestion(m.body, { ...m.key, answer: ["A"] }, TODAY).errors.join()).toMatch(/key.answer の数/);
    expect(checkQuestion({ ...body, answerCount: 3 }, key, TODAY).errors.join()).toMatch(/answerCount は 1 か 2/);
    expect(checkQuestion(body, { ...key, answer: ["E"] }, TODAY).errors.join()).toMatch(/範囲（A・B・C・D）の外/);
    expect(checkQuestion({ ...m.body, question: "当てはまるものをすべて選べ。（2つ選択）" }, m.key, TODAY).errors.join()).toMatch(/すべて選ぶ/);
  });

  it("すべての選択肢の解説（choiceNotes）と expl を求める", () => {
    const { body, key } = validClf();
    expect(checkQuestion(body, { ...key, choiceNotes: key.choiceNotes.slice(0, 3) }, TODAY).errors.join()).toMatch(/選択肢 D の解説/);
    expect(checkQuestion(body, { ...key, expl: undefined }, TODAY).errors.join()).toMatch(/key.expl/);
    expect(checkQuestion(body, { ...key, expl: [{ t: "code", lang: "json", text: "{ 壊れた" }] }, TODAY).errors.join()).toMatch(/JSON として読めません/);
  });

  it("問題文のコードのかたまりを確かめる（JSON として読めるか・行の数の目安）", () => {
    const { body, key } = validClf();
    expect(checkQuestion({ ...body, code: { lang: "json", text: "{ 壊れた" } }, key, TODAY).errors.join()).toMatch(/JSON として読めません/);
    const long = { lang: "text", text: Array.from({ length: 20 }, (_, i) => `行${i}`).join("\n") };
    expect(checkQuestion({ ...body, code: long }, key, TODAY).warnings.join()).toMatch(/20 行/);
  });
});

describe("checkQuestion：事実の確認（factCheck）", () => {
  it("ない・日付が正しくない・未来・公式でない URL はエラー", () => {
    const { body, key } = validClf();
    expect(checkQuestion(body, { ...key, factCheck: undefined }, TODAY).errors.join()).toMatch(/factCheck/);
    expect(checkQuestion(body, { ...key, factCheck: { checkedOn: "2026-02-30", sources: key.factCheck.sources } }, TODAY).errors.join()).toMatch(/YYYY-MM-DD/);
    expect(checkQuestion(body, { ...key, factCheck: { checkedOn: "2026-12-02", sources: key.factCheck.sources } }, TODAY).errors.join()).toMatch(/未来/);
    expect(checkQuestion(body, { ...key, factCheck: { checkedOn: TODAY, sources: [] } }, TODAY).errors.join()).toMatch(/1つ以上/);
    expect(checkQuestion(body, { ...key, factCheck: { checkedOn: TODAY, sources: ["https://example.com/aws-matome"] } }, TODAY).errors.join()).toMatch(/公式の文書/);
  });

  it("古い確認は警告（確かめ直しを促す）", () => {
    const { body, key } = validClf();
    const r = checkQuestion(body, { ...key, factCheck: { checkedOn: "2026-06-01", sources: key.factCheck.sources } }, TODAY);
    expect(r.errors).toEqual([]);
    expect(r.warnings.join()).toMatch(/確かめ直して/);
  });
});

describe("checkQuestion：サービスの名前", () => {
  it("正解にしないサービスを正解の選択肢に書くとエラー。誤りの選択肢ならよい", () => {
    const { body, key } = validClf();
    const choices = ["AWS Snowball Edge", "AWS DataSync", "Amazon S3", "Amazon EBS"];
    expect(checkQuestion({ ...body, choices }, key, TODAY).errors.join()).toMatch(/正解 A に、正解にしないサービス「AWS Snow/);
    expect(checkQuestion({ ...body, choices }, { ...key, answer: ["B"] }, TODAY).errors).toEqual([]);
  });

  it("出題しないサービスは、誤りの選択肢でもエラー", () => {
    const { body, key } = validClf();
    const choices = ["AWS CloudTrail", "AWS OpsWorks", "AWS Config", "AWS Trusted Advisor"];
    expect(checkQuestion({ ...body, choices }, key, TODAY).errors.join()).toMatch(/出題しないサービス「AWS OpsWorks」/);
  });

  it("範囲外のサービスは、試験ごとに見る（Lightsail は CLF では範囲内・SAA では範囲外）", () => {
    const clf = validClf();
    const choices = ["Amazon Lightsail", "Amazon EC2", "AWS Lambda", "AWS Batch"];
    expect(checkQuestion({ ...clf.body, choices }, clf.key, TODAY).errors).toEqual([]);
    const saa = { ...clf.body, id: "saa-9002", exam: "saa", choices };
    expect(checkQuestion(saa, { ...clf.key, id: "saa-9002" }, TODAY).errors.join()).toMatch(/範囲外のサービス「Amazon Lightsail」/);
  });

  it("問題文の範囲外のサービスは警告", () => {
    const { body, key } = validClf();
    expect(checkQuestion({ ...body, question: "ある会社は，AWS Transfer Family で受け取ったファイルの操作の記録を残したい。最も適したサービスはどれか。" }, key, TODAY).warnings.join()).toMatch(/Transfer Family/);
  });
});

describe("checkQuestion：書き方の目安", () => {
  it("長さの目安を超えると警告（CLF 150字・SAA 400字）", () => {
    const { body, key } = validClf();
    expect(checkQuestion({ ...body, question: "あ".repeat(151) }, key, TODAY).warnings.join()).toMatch(/151 字/);
    const m = validSaaMulti();
    const q = `ある会社は，運用の手間を最小にしたい。${"い".repeat(390)}（2つ選択）`;
    expect(checkQuestion({ ...m.body, question: q }, m.key, TODAY).warnings.join()).toMatch(/目安は 400 字/);
  });

  it("問題文・選択肢の「、」はエラー、解説の「、」は警告", () => {
    const { body, key } = validClf();
    expect(checkQuestion({ ...body, question: "ある会社は、記録を残したい。どれか。" }, key, TODAY).errors.join()).toMatch(/「、」/);
    expect(checkQuestion(body, { ...key, explanation: "記録する、サービス。" }, TODAY).warnings.join()).toMatch(/解説に「、」/);
  });

  it("SAA の本番の問題に最優先の制約がないと警告（コードを読む問題は除く）", () => {
    const m = validSaaMulti();
    const body = { ...m.body, question: "ある会社は，Web アプリケーションを高可用にしたい。どの組み合わせがよいか。（2つ選択）" };
    expect(checkQuestion(body, m.key, TODAY).warnings.join()).toMatch(/最優先の制約/);
    expect(checkQuestion({ ...body, code: { lang: "text", text: "a" } }, m.key, TODAY).warnings).toEqual([]);
  });

  it("正解だけが目立って長いと警告", () => {
    const { body, key } = validClf();
    const choices = ["AWS CloudTrail で証跡を作成し，すべてのリージョンの管理イベントを S3 に保存する", "Amazon CloudWatch", "AWS Config", "AWS Trusted Advisor"];
    expect(checkQuestion({ ...body, choices }, key, TODAY).warnings.join()).toMatch(/正解 A だけが目立って長い/);
  });
});

describe("services：名前の見分け", () => {
  it("新しいサポートプラン（Business Support+）は出題してよく、終了するプランは出題しない", () => {
    expect(findLifecycle("Business Support+ に加入する", ["never"])).toEqual([]);
    expect(findLifecycle("Business サポートに加入する", ["never"]).map((h) => h.name)).toContain("サポートプラン Developer・Business・Enterprise On-Ramp");
    expect(findLifecycle("Enterprise On-Ramp", ["never"])).toHaveLength(1);
  });

  it("S3 の Glacier ストレージクラスはよく、Glacier のボールトは正解にしない", () => {
    expect(findLifecycle("S3 Glacier Deep Archive に移す", ["notAnswer"])).toEqual([]);
    expect(findLifecycle("S3 Glacier のボールトにアップロードする", ["notAnswer"])).toHaveLength(1);
  });

  it("Amazon Quick Sight を Amazon Q と取りちがえない", () => {
    expect(findLifecycle("Amazon Quick Sight で可視化する", ["notAnswer", "confirm"])).toEqual([]);
    expect(findLifecycle("Amazon Q に質問する", ["confirm"])).toHaveLength(1);
    expect(findLifecycle("Amazon Q Business に質問する", ["confirm"])).toEqual([]);
    expect(findLifecycle("Amazon Q Business に質問する", ["notAnswer"])).toHaveLength(1);
  });

  it("試験ごとの範囲外", () => {
    expect(findOutOfScope("clf", "Amazon FSx for Lustre")).toHaveLength(1);
    expect(findOutOfScope("saa", "Amazon FSx for Lustre")).toEqual([]);
    expect(findOutOfScope("saa", "AWS IoT Core")).toHaveLength(1);
    expect(findOutOfScope("clf", "AWS IoT Core")).toEqual([]);
  });
});

describe("tallyTable：分野×難易度の表", () => {
  it("分野ごとの数と合計を出す", () => {
    const lines = tallyTable(SAA, [
      { domain: 1, level: "basic", status: "draft" },
      { domain: 1, level: "advanced", status: "reviewed" },
      { domain: 4, level: "advanced", status: "draft" },
    ]);
    expect(lines[2]).toBe("| 1 セキュアなアーキテクチャの設計 | 30% | 1 | 1 | 2 | 1 |");
    expect(lines[6]).toBe("| 計 | 100% | 1（33%） | 2（67%） | 3 | 1 |");
    expect(tallyTable(CLF, [])).toHaveLength(8);
  });
});

describe("compareAnswers：検証の照合", () => {
  const keys = { "clf-0001": ["A" as const], "clf-0002": ["B" as const, "D" as const] };
  it("一致して指摘がないものだけ合格（複数選択は順番を問わない）", () => {
    const rows = compareAnswers(["clf-0001", "clf-0002"], [
      { id: "clf-0001", answer: ["A"], confidence: "high", reasoning: "", concerns: [] },
      { id: "clf-0002", answer: ["D", "B"], confidence: "medium", reasoning: "", concerns: [] },
    ], keys);
    expect(rows.map((r) => r.pass)).toEqual([true, true]);
  });

  it("不一致・指摘あり・自信が low・答えなしは要確認", () => {
    const rows = compareAnswers(["clf-0001", "clf-0002"], [
      { id: "clf-0001", answer: ["B"], confidence: "high", reasoning: "", concerns: [] },
      { id: "clf-0002", answer: ["B", "D"], confidence: "low", reasoning: "", concerns: ["正解が2つありうる"] },
    ], keys);
    expect(rows[0].reasons).toEqual(["答えが正解と違います"]);
    expect(rows[1].reasons.join()).toMatch(/指摘：正解が2つありうる/);
    expect(rows[1].reasons.join()).toMatch(/low/);
    expect(compareAnswers(["clf-0001"], [], keys)[0].reasons).toEqual(["答えがありません"]);
    expect(reportMarkdown("clf-b00", rows)).toMatch(/要確認：2 問/);
  });
});

describe("置いてある問題（apps/clf・apps/saa・apps/gk・apps/pyj の content）", () => {
  it.each(["clf", "saa", "gk", "pyj"] as const)("%s：すべての問題がエラーなし", (exam) => {
    const questions = loadQuestions(exam);
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.error).toBeUndefined();
      // 本物の問題は、あとから作るものも含むので、今日の日付で確かめる（確認の古さは警告なので、ここでは落ちない）
      expect(checkQuestion(q.body, q.key, new Date().toISOString().slice(0, 10)).errors, q.id).toEqual([]);
    }
  });
});

/*
  応用問題（body の applied。2026-12-09。docs/spec/16-aws-aib.md 6章）。
  長文の事例問題なので、長さの目安がふつうの問題と違う（上は 900字・選択肢 150字、下は 400字）ことを確かめます。
*/
describe("応用問題（applied）の形式チェック", () => {
  /** 決まりどおりの AIB の応用問題（問題文は 500字ほど） */
  function validApplied() {
    const { body, key } = validClf();
    const choices = ["A", "B", "C", "D"].map((l) => `方針${l}：まず対象の業務を1つに絞って成果の指標を決め，その結果を見てから次の部門へ広げる進め方にする（案${l}）`);
    return {
      body: {
        ...body,
        id: "aib-9001",
        exam: "aib",
        domain: 2,
        level: "advanced",
        applied: true,
        question: `${"ある製造業の企業は，問い合わせ対応に生成 AI を使う計画を立てている。".repeat(14)}最も適切なものはどれですか。`,
        choices,
      },
      key: { ...key, id: "aib-9001", choiceNotes: key.choiceNotes },
    };
  }

  it("長い問題文（350字より長い）でも、警告にならない", () => {
    const { body, key } = validApplied();
    expect(body.question.length).toBeGreaterThan(450);
    const r = checkQuestion(body, key, TODAY);
    expect(r.errors).toEqual([]);
    expect(r.warnings.filter((w) => w.includes("字"))).toEqual([]);
  });

  it("印がなければ、同じ問題文は「長い」と警告される", () => {
    const { body, key } = validApplied();
    // applied を undefined にすると、JSON にその項目がないのと同じ扱いになる
    const plain = { ...body, applied: undefined };
    expect(checkQuestion(plain, key, TODAY).warnings.some((w) => w.includes("目安は 350 字まで"))).toBe(true);
  });

  it("短すぎる応用問題・900字を超える応用問題は警告", () => {
    const { body, key } = validApplied();
    expect(checkQuestion({ ...body, question: "短い問題文。最も適切なものはどれですか。" }, key, TODAY).warnings.some((w) => w.includes("字しかありません"))).toBe(true);
    expect(checkQuestion({ ...body, question: "あ".repeat(901) }, key, TODAY).warnings.some((w) => w.includes("目安は 900 字まで"))).toBe(true);
  });

  it("applied は true だけ。level は advanced だけ", () => {
    const { body, key } = validApplied();
    expect(checkQuestion({ ...body, applied: false }, key, TODAY).errors.some((e) => e.includes("body.applied"))).toBe(true);
    expect(checkQuestion({ ...body, level: "basic" }, key, TODAY).errors.some((e) => e.includes("level は advanced"))).toBe(true);
  });
});

/*
  G検定（gk。2026-12-12。docs/spec/21-g-kentei.md 3-3）の形式チェック。
  AWS のサービス名のチェックをしないこと、シラバスの中項目（key.syllabus）、法律・倫理の分野の factCheck を確かめます。
*/
describe("G検定（gk）の形式チェック", () => {
  /** 決まりどおりの G検定の問題（分野9 ＝ 法律と契約。factCheck が必ず要る分野） */
  function validGk() {
    const body = {
      id: "gk-9001",
      exam: "gk",
      domain: 9,
      topic: "テスト",
      level: "basic",
      status: "draft",
      question: "ある法律の説明として，最も適切なものはどれですか。",
      choices: ["説明の一", "説明の二", "説明の三", "説明の四"],
      answerCount: 1,
    };
    const key = {
      id: "gk-9001",
      answer: ["B"],
      explanation: "理由。",
      expl: [{ t: "p", text: "理由。" }],
      choiceNotes: ["A", "B", "C", "D"].map((l) => [l, "理由。"]),
      factCheck: { checkedOn: "2026-12-01", sources: ["https://laws.e-gov.go.jp/law/415AC0000000057"] },
      syllabus: "gk-9-1",
    };
    return { body, key };
  }

  it("決まりどおりなら、エラーも警告もない", () => {
    const { body, key } = validGk();
    expect(checkQuestion(body, key, TODAY)).toEqual({ errors: [], warnings: [] });
  });

  it("シラバスの中項目：ない・知らない ID・分野と合わない ID はエラー。ほかの試験に書くのもエラー", () => {
    const { body, key } = validGk();
    expect(checkQuestion(body, { ...key, syllabus: undefined }, TODAY).errors.join("\n")).toMatch(/key.syllabus（シラバスの中項目の ID/);
    expect(checkQuestion(body, { ...key, syllabus: "gk-9-8" }, TODAY).errors.join("\n")).toMatch(/中項目の ID ではありません/);
    expect(checkQuestion(body, { ...key, syllabus: "gk-5-3" }, TODAY).errors.join("\n")).toMatch(/body.domain（9）の中項目ではありません/);
    const clf = validClf();
    expect(checkQuestion(clf.body, { ...clf.key, syllabus: "gk-1-1" }, TODAY).errors.join("\n")).toMatch(/G検定・Python 3 実践試験の問題だけ/);
  });

  it("factCheck：分野9・10は必ず要る。技術の分野（1〜8）はなくてよいが、書いたら一次資料の URL だけ", () => {
    const { body, key } = validGk();
    expect(checkQuestion(body, { ...key, factCheck: undefined }, TODAY).errors.join("\n")).toMatch(/分野9・10は必ず書く/);
    expect(checkQuestion({ ...body, domain: 10 }, { ...key, syllabus: "gk-10-1", factCheck: undefined }, TODAY).errors).toHaveLength(1);
    expect(checkQuestion({ ...body, domain: 3 }, { ...key, syllabus: "gk-3-1", factCheck: undefined }, TODAY).errors).toEqual([]);
    const blog = { checkedOn: "2026-12-01", sources: ["https://example.com/g-kentei-matome"] };
    expect(checkQuestion(body, { ...key, factCheck: blog }, TODAY).errors.join("\n")).toMatch(/一次資料/);
    // AWS の文書は G検定の出どころにしない。原論文（arXiv）・省庁（go.jp）・JDLA はよい
    const aws = { checkedOn: "2026-12-01", sources: ["https://docs.aws.amazon.com/x/"] };
    expect(checkQuestion(body, { ...key, factCheck: aws }, TODAY).errors).toHaveLength(1);
    for (const url of ["https://arxiv.org/abs/1706.03762", "https://www.meti.go.jp/x", "https://www.ppc.go.jp/x", "https://www.jdla.org/x"]) {
      expect(checkQuestion(body, { ...key, factCheck: { checkedOn: "2026-12-01", sources: [url] } }, TODAY).errors, url).toEqual([]);
    }
  });

  it("AWS のサービス名のチェックをしない（G検定の選択肢に EC2 などがあっても止めない）", () => {
    const { body, key } = validGk();
    const r = checkQuestion({ ...body, choices: ["EC2 の説明", "S3 の説明", "Amazon QLDB の説明", "説明の四"] }, key, TODAY);
    expect(r.errors).toEqual([]);
  });

  it("択一の4つだけ（複数選択はない）", () => {
    const { body, key } = validGk();
    const r = checkQuestion({ ...body, answerCount: 2, question: "どれですか。（2つ選択）", choices: [...body.choices, "説明の五"] }, { ...key, answer: ["A", "B"] }, TODAY);
    expect(r.errors.join("\n")).toMatch(/body.answerCount は 1 か 1/);
  });

  it("中項目の一覧：10の大項目に 55 の中項目（技術 37・法律と倫理 18）、ID は重ならない", () => {
    expect(GK_SYLLABUS).toHaveLength(55);
    expect(new Set(GK_SYLLABUS.map((s) => s.id)).size).toBe(55);
    expect(GK_SYLLABUS.filter((s) => s.domain <= 8).map((s) => s.no).at(-1)).toBe(37);
    expect(GK_SYLLABUS.filter((s) => s.domain >= 9).map((s) => s.no).at(-1)).toBe(18);
    expect(findGkSyllabusItem("gk-5-3")?.name).toBe("正規化層");
    expect(findGkSyllabusItem("gk-10-11")?.name).toBe("AIガバナンス");
    expect(findGkSyllabusItem(53)).toBeUndefined();
  });
});

/*
  Python 3 エンジニア認定実践試験（pyj。2026-12-15。docs/spec/22-python-jissen.md 3-3）の形式チェック。
  出題範囲の節（key.syllabus）・全問の factCheck・コードの実行の照合（key.run / noRun）・選択肢がコードの印（codeChoices）を確かめます。
*/
describe("Python 3 実践試験（pyj）の形式チェック", () => {
  /** 決まりどおりの問題（分野8 ＝ 主教材の9章。コードの出力を選ぶ形） */
  function validPyj() {
    const body = {
      id: "pyj-9001",
      exam: "pyj",
      domain: 8,
      topic: "テスト",
      level: "basic",
      status: "draft",
      question: "次のコードを実行したときの出力として，正しいものはどれですか。",
      code: { lang: "python", text: "print(sorted([3, 1, 2]))" },
      choices: ["[1, 2, 3]", "[3, 2, 1]", "[3, 1, 2]", "None"],
      answerCount: 1,
      codeChoices: true,
    };
    const key = {
      id: "pyj-9001",
      answer: ["A"],
      explanation: "理由。",
      expl: [{ t: "p", text: "理由。" }, { t: "code", lang: "python", text: "sorted([3, 1, 2])" }],
      choiceNotes: ["A", "B", "C", "D"].map((l) => [l, "理由。"]),
      factCheck: { checkedOn: "2026-12-01", sources: ["https://docs.python.org/3.14/howto/sorting.html"] },
      syllabus: "pyj-9.1",
      run: [{ code: "print(sorted([3, 1, 2]))", stdout: "[1, 2, 3]" }],
    };
    return { body, key };
  }

  it("決まりどおりなら、エラーも警告もない（python のコード・解説のコードもよい）", () => {
    const { body, key } = validPyj();
    expect(checkQuestion(body, key, TODAY)).toEqual({ errors: [], warnings: [] });
  });

  it("節：ない・「除く」の節（9.3 bisect）・分野と合わない節（章と分野の番号のずれ）はエラー", () => {
    const { body, key } = validPyj();
    expect(checkQuestion(body, { ...key, syllabus: undefined }, TODAY).errors.join("\n")).toMatch(/出題範囲の節の ID/);
    expect(checkQuestion(body, { ...key, syllabus: "pyj-9.3" }, TODAY).errors.join("\n")).toMatch(/節の ID ではありません/);
    expect(checkQuestion(body, { ...key, syllabus: "pyj-7.1" }, TODAY).errors.join("\n")).toMatch(/節の ID ではありません/);
    // 9章は分野8。分野9 と書くと合わない
    expect(checkQuestion({ ...body, domain: 9 }, key, TODAY).errors.join("\n")).toMatch(/body.domain（9）の節ではありません/);
  });

  it("factCheck：全問に要る。出どころは Python の公式ドキュメント・PEP など（市販の本やまとめ記事は不可）", () => {
    const { body, key } = validPyj();
    expect(checkQuestion(body, { ...key, factCheck: undefined }, TODAY).errors.join("\n")).toMatch(/全問に書く/);
    const book = { checkedOn: "2026-12-01", sources: ["https://gihyo.jp/book/2026/978-4-297-15489-9"] };
    expect(checkQuestion(body, { ...key, factCheck: book }, TODAY).errors.join("\n")).toMatch(/Python の公式ドキュメント/);
    for (const url of ["https://peps.python.org/pep-0008/", "https://docs.astral.sh/uv/", "https://pip.pypa.io/en/stable/", "https://www.pythonic-exam.com/exam/jissen"]) {
      expect(checkQuestion(body, { ...key, factCheck: { checkedOn: "2026-12-01", sources: [url] } }, TODAY).errors, url).toEqual([]);
    }
  });

  it("実行の照合：コードがあれば run か noRun が要る。両方・stdout と error の両方・形の違う例外名はエラー", () => {
    const { body, key } = validPyj();
    expect(checkQuestion(body, { ...key, run: undefined }, TODAY).errors.join("\n")).toMatch(/key.run（Python 3.14/);
    expect(checkQuestion(body, { ...key, run: undefined, noRun: "ネットにつなぐため" }, TODAY).errors).toEqual([]);
    expect(checkQuestion(body, { ...key, noRun: "理由" }, TODAY).errors.join("\n")).toMatch(/どちらか一方/);
    expect(checkQuestion(body, { ...key, run: [{ code: "x", stdout: "1", error: "TypeError" }] }, TODAY).errors.join("\n")).toMatch(/どちらか1つ/);
    expect(checkQuestion(body, { ...key, run: [{ code: "x", error: "型のエラー" }] }, TODAY).errors.join("\n")).toMatch(/例外の名前/);
    expect(checkQuestion(body, { ...key, run: [{ label: "E", code: "x", stdout: "1" }] }, TODAY).errors.join("\n")).toMatch(/範囲.*の外/);
    // コードのない問題（説明を選ぶ形）は run がなくてよい
    expect(checkQuestion({ ...body, code: undefined, codeChoices: undefined, choices: ["説明の一", "説明の二", "説明の三", "説明の四"] }, { ...key, run: undefined }, TODAY).errors).toEqual([]);
  });

  it("codeChoices：Python 3 実践試験だけ・true だけ・選択肢は1行。ほかの試験の run もエラー", () => {
    const { body, key } = validPyj();
    expect(checkQuestion({ ...body, codeChoices: false }, key, TODAY).errors.join("\n")).toMatch(/codeChoices は，書くなら true/);
    expect(checkQuestion({ ...body, choices: ["[1,\n2, 3]", "b", "c", "d"] }, key, TODAY).errors.join("\n")).toMatch(/選択肢を1行/);
    const clf = validClf();
    expect(checkQuestion({ ...clf.body, codeChoices: true }, clf.key, TODAY).errors.join("\n")).toMatch(/Python 3 実践試験の問題だけ/);
    expect(checkQuestion(clf.body, { ...clf.key, run: [] }, TODAY).errors.join("\n")).toMatch(/key.run・key.noRun は Python 3 実践試験/);
  });

  it("コードの言語：python と text だけ（json は不可）。AWS の試験は今までどおり python は不可", () => {
    const { body, key } = validPyj();
    expect(checkQuestion({ ...body, code: { lang: "json", text: "{}" } }, key, TODAY).errors.join("\n")).toMatch(/lang は python・text/);
    const clf = validClf();
    expect(checkQuestion({ ...clf.body, code: { lang: "python", text: "print(1)" } }, clf.key, TODAY).errors.join("\n")).toMatch(/lang は json・yaml・text/);
  });

  it("節の一覧：15分野・53節、ID は重ならない。「除く」の節と出題のない章は入っていない", () => {
    expect(PYJ_SYLLABUS).toHaveLength(53);
    expect(new Set(PYJ_SYLLABUS.map((s) => s.id)).size).toBe(53);
    expect(new Set(PYJ_SYLLABUS.map((s) => s.domain)).size).toBe(15);
    for (const id of ["pyj-5.2", "pyj-5.3", "pyj-8.4", "pyj-9.3", "pyj-9.5", "pyj-10.5", "pyj-13.4", "pyj-14.3", "pyj-16.4", "pyj-17.3", "pyj-18.3", "pyj-7.1", "pyj-12.1"]) {
      expect(findPyjSyllabusItem(id), id).toBeUndefined();
    }
    expect(findPyjSyllabusItem("pyj-8.3")).toMatchObject({ domain: 7, chapter: 8, name: "zoneinfo" });
  });
});

describe("boldProblems：太字の印と Python の **（Python 3 実践試験）", () => {
  it("Python の ** がバッククォートの中なら，問題なし", () => {
    expect(boldProblems("呼び出しで `**辞書` と書くと，**キーワード引数**に展開されます。")).toEqual([]);
  });

  it("\\* ・外に出た ** ・閉じていないバッククォートを見つける", () => {
    expect(boldProblems("あまった 5 は **\\*args** に入る")).toHaveLength(1);
    expect(boldProblems("名前の合わない引数 → **kw（辞書）")).toHaveLength(1);
    expect(boldProblems("`print(1) と書く")).toHaveLength(1);
  });
});

/*
  解説の図（figure。2026-12-21。docs/spec/24-duet-import.md 3）の形式チェック。
  src の形・試験のフォルダ・alt は checkQuestion で、画像のファイルがあるかは missingFigureFiles で見る。
*/
describe("解説の図（figure）", () => {
  const fig = { t: "figure", src: "/figures/clf/clf-9001.svg", alt: "CloudTrail が API の操作を記録する流れの図" };

  it("決まりどおりの図があっても、エラーも警告もない", () => {
    const a = validClf();
    expect(checkQuestion(a.body, { ...a.key, expl: [...a.key.expl, fig] }, TODAY)).toEqual({ errors: [], warnings: [] });
  });

  it("src の形が違う・ほかの試験のフォルダ・alt がないとエラー", () => {
    const a = validClf();
    const errorsOf = (b: object) => checkQuestion(a.body, { ...a.key, expl: [b] }, TODAY).errors;
    expect(errorsOf({ ...fig, src: "/images/clf-9001.svg" })).toEqual([expect.stringContaining("key.expl[0]（figure）：src は")]);
    expect(errorsOf({ ...fig, src: "/figures/saa/clf-9001.svg" })).toEqual([expect.stringContaining("この試験（clf）と違います")]);
    expect(errorsOf({ ...fig, alt: "" })).toEqual(["key.expl[0]（figure）：alt（図の代わりの文）は必須です"]);
  });

  it("missingFigureFiles：public にない画像だけを知らせる", () => {
    const expl = [fig, { t: "figure", src: "/figures/clf/clf-9001-2.png", alt: "2つめ" }, { t: "p", text: "文" }];
    // テストでは本物のファイルを置かずに、「あるファイル」を決めて調べる
    const have = new Set([figureFilePath("clf", "/figures/clf/clf-9001.svg")]);
    expect(missingFigureFiles("clf", expl, (f) => have.has(f))).toEqual(["key.expl の図のファイルがありません：apps/clf/public/figures/clf/clf-9001-2.png"]);
    // ファイルの場所は apps/<試験>/public の下
    expect(figureFilePath("gk", "/figures/gk/gk-1001.svg")).toMatch(/apps[\\/]gk[\\/]public[\\/]figures[\\/]gk[\\/]gk-1001\.svg$/);
    // 形の違う src（ほかの試験のフォルダなど）は checkQuestion のエラーに任せ、ここでは二重に数えない
    expect(missingFigureFiles("clf", [{ ...fig, src: "/figures/saa/a.svg" }], () => false)).toEqual([]);
    expect(missingFigureFiles("clf", undefined, () => false)).toEqual([]);
  });
});
