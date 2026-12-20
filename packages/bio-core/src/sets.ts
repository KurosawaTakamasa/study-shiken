/*
  ================================================================
  回（セット）の組み方：模擬試験と章別の練習（生物基礎）
  ================================================================
  問題は「決まった回」（模擬試験 第1回、第1章の練習 第1回…）で出します（AWS AI と同じ形。10-multi-exam.md 9-7）。
  回の組は apps/bio の npm run content:build-sets（scripts/build-sets.ts）がこの関数で作り、content/sets/sets.json に書きます。

  ■ 模擬試験（共通テスト「生物基礎」の形。11-biology.md 4-1）
    3大問・各 A・B の6つの中問。中問は分野ごとに決まっていて（fields.ts の daimon・chuumon）、
    配点も授業資料の過去問分析.md の「1回分の設計図」どおり（7・9・9・9・9・7 ＝ 50点）です。
    そのため、その分野の「kyotsu の形で、満点がちょうどその配点の問題」を1つずつ選びます。6つそろわなければ、その回は作りません。
    時間は「30分を目安」（公式には2つの出題範囲で60分。1つあたりの時間は決まっていない）。60分も選べます（MOCK_MINUTE_OPTIONS）。

  ■ 章別の練習（定期テスト・授業の復習向け）
    授業資料の章（＝分野）ごとに、解答番号が PRACTICE_MAX_MARKS 個までになるよう、問題の ID の順に詰めていきます。時間の制限はありません。

  ■ すでにある回は変えない
    利用者が「第1回」を解いたあとで中身が変わると、記録や「もう一度解く」が意味を失うので、
    前の回の組（previous）にある回は、問題がまだ出せる限りそのまま残し、新しい問題は新しい回にだけ入れます。
    そのため、章別の練習の最後の「数が足りない回」は、数がそろう（PRACTICE_MIN_MARKS 以上）まで作りません。

  ■ 見本（preview）
    reviewed・published の問題がまだないうちは、画面を作って確かめるために、下書きの問題で「見本の回」を作れます（allowDraft）。
    見本の回には preview: true を付け、公開のスイッチ（apps/bio の INDEXABLE）を入れたら出さないようにします（visibleSets）。
    本番に出すのは reviewed・published の問題だけ、という決まり（CLAUDE.md の「絶対に守るルール」6）を守るためです。
*/

import { FIELDS, type FieldId } from "./fields";
import { markKey, type QuestionStatus, type QuestionStyle } from "./types";

/** 模擬試験の時間の目安（分） */
export const MOCK_MINUTES = 30;
/** 模擬試験の始める前に選べる時間（分） */
export const MOCK_MINUTE_OPTIONS = [30, 60] as const;
/** 模擬試験の満点（生物基礎。共通テストと同じ） */
export const MOCK_TOTAL_POINTS = FIELDS.reduce((s, f) => s + f.mockPoints, 0);
/** 章別の練習の1回の解答番号の数の上限・下限 */
export const PRACTICE_MAX_MARKS = 10;
export const PRACTICE_MIN_MARKS = 8;

/** 回の組み立てに使う、問題1問の情報（問題文と正解から、スクリプトが作る） */
export type PoolItem = {
  id: string;
  field: FieldId;
  style: QuestionStyle;
  status: QuestionStatus;
  /** 満点（小問の満点の合計） */
  points: number;
  /** 解答番号の数 */
  marks: number;
  overlapWith?: string[];
  excluded?: boolean;
};

/** 回の中の1問（第1問 A の「A」と、問題の ID） */
export type SetEntry = { label: string; questionId: string };
/** 大問（模擬試験の「第1問」。章別の練習は大問なしの1つだけ） */
export type SetSection = { title: string; entries: SetEntry[] };

/** 回 */
export type BioSet = {
  id: string;
  mode: "mock" | "chapter";
  subject: "kiso";
  /** 何回めか（1から。見本は0） */
  number: number;
  /** 章別の練習の章（＝分野） */
  chapter?: FieldId;
  title: string;
  /** 時間の目安（分）。章別の練習は null（時間の制限なし） */
  minutes: number | null;
  sections: SetSection[];
  /** 満点と解答番号の数（一覧の画面に出すため。正解は含まない） */
  maxPoints: number;
  markCount: number;
  /** 下書きの問題を含む見本の回（公開のときは出さない） */
  preview?: boolean;
};

/**
 * 本番に出してよい状態か（reviewed・published だけ。CLAUDE.md の「絶対に守るルール」6）。
 *
 * @param status 問題の状態
 */
export function isPublishable(status: QuestionStatus): boolean {
  return status === "reviewed" || status === "published";
}

/**
 * 回の中の問題の ID を、出す順に並べる。
 *
 * @param set 回
 */
export function setQuestionIds(set: Pick<BioSet, "sections">): string[] {
  return set.sections.flatMap((s) => s.entries.map((e) => e.questionId));
}

/** 2けたの番号（01, 02…） */
const two = (n: number) => String(n).padStart(2, "0");

/** 中問の記号（A, B, C…） */
const letter = (i: number) => String.fromCharCode(65 + i);

/**
 * 回の組を作る。
 *
 * @param pool 問題の一覧（ID の順でなくてもよい。中で並べ直す）
 * @param options.allowDraft 下書きの問題でも見本の回を作るか（公開の前に画面を確かめるため）
 * @param options.previous 前に作った回の組（すでにある回を変えないため）
 * @returns 回の一覧（模擬試験 → 章別の練習の順）と、気をつけることの一覧
 */
export function buildSets(
  pool: readonly PoolItem[],
  options: { allowDraft?: boolean; previous?: readonly BioSet[] } = {},
): { sets: BioSet[]; warnings: string[] } {
  const warnings: string[] = [];
  const sorted = [...pool].filter((p) => !p.excluded).sort((a, b) => a.id.localeCompare(b.id));
  const byId = new Map(sorted.map((p) => [p.id, p]));
  const publishable = (p: PoolItem) => isPublishable(p.status);
  /** 回に入れてよい問題か（見本を作るときは下書きも） */
  const usable = (p: PoolItem) => publishable(p) || !!options.allowDraft;
  const total = (ids: string[]) => ({
    maxPoints: ids.reduce((s, id) => s + (byId.get(id)?.points ?? 0), 0),
    markCount: ids.reduce((s, id) => s + (byId.get(id)?.marks ?? 0), 0),
  });

  // ---- 前の回のうち、残せるもの（見本ではなく、問題がすべてまだ公開できるもの） ----
  const kept = (options.previous ?? []).filter((s) => {
    if (s.preview) return false;
    const ok = setQuestionIds(s).every((id) => {
      const p = byId.get(id);
      return p !== undefined && publishable(p);
    });
    if (!ok) warnings.push(`${s.id}：出せなくなった問題があるので、作り直します（解いた人の記録と食い違うので、開発者に知らせてください）`);
    return ok;
  });

  // ---- 模擬試験 ----
  const mocks = kept.filter((s) => s.mode === "mock");
  const usedInMock = new Set(mocks.flatMap(setQuestionIds));
  for (;;) {
    const picked: PoolItem[] = [];
    for (const f of FIELDS) {
      const hit = sorted.find(
        (p) =>
          publishable(p) &&
          !usedInMock.has(p.id) &&
          p.field === f.id &&
          p.style === "kyotsu" &&
          p.points === f.mockPoints &&
          // よく似た問題は、同じ回に一緒に入れない
          !picked.some((q) => q.overlapWith?.includes(p.id) || p.overlapWith?.includes(q.id)),
      );
      if (!hit) break;
      picked.push(hit);
    }
    if (picked.length < FIELDS.length) break;
    picked.forEach((p) => usedInMock.add(p.id));
    const number = mocks.length + 1;
    const sections: SetSection[] = [1, 2, 3].map((d) => ({
      title: `第${d}問`,
      entries: FIELDS.filter((f) => f.daimon === d).map((f) => ({
        label: f.chuumon,
        questionId: picked.find((p) => p.field === f.id)!.id,
      })),
    }));
    mocks.push({
      id: `bio-kiso-mock-${two(number)}`,
      mode: "mock",
      subject: "kiso",
      number,
      title: `生物基礎 模擬試験 第${number}回`,
      minutes: MOCK_MINUTES,
      sections,
      ...total(setQuestionIds({ sections })),
    });
  }

  // 公開できる模擬試験が1つもないときだけ、見本の模擬試験を作る（下書きを分野の大問ごとに A・B・C… と並べる）
  if (mocks.length === 0 && options.allowDraft) {
    const items = sorted.filter(usable);
    const sections: SetSection[] = [1, 2, 3]
      .map((d) => {
        const inD = items.filter((p) => FIELDS.find((f) => f.id === p.field)?.daimon === d);
        return { title: `第${d}問`, entries: inD.map((p, i) => ({ label: letter(i), questionId: p.id })) };
      })
      .filter((s) => s.entries.length > 0);
    if (sections.length > 0) {
      mocks.push({
        id: "bio-kiso-mock-sample",
        mode: "mock",
        subject: "kiso",
        number: 0,
        title: "生物基礎 模擬試験（見本）",
        minutes: MOCK_MINUTES,
        sections,
        ...total(setQuestionIds({ sections })),
        preview: true,
      });
      warnings.push("公開できる模擬試験がまだないので、下書きの問題で見本の模擬試験を作りました（公開のときは出ません）");
    }
  }

  // ---- 章別の練習 ----
  const chapters: BioSet[] = [];
  for (const f of FIELDS) {
    const keptHere = kept.filter((s) => s.mode === "chapter" && s.chapter === f.id);
    chapters.push(...keptHere);
    const used = new Set(keptHere.flatMap(setQuestionIds));
    const rest = sorted.filter((p) => p.field === f.id && usable(p) && !used.has(p.id));
    // 解答番号が上限を超えないよう、ID の順に詰める
    const chunks: PoolItem[][] = [];
    for (const p of rest) {
      const cur = chunks.at(-1);
      const marks = cur?.reduce((s, q) => s + q.marks, 0) ?? Infinity;
      if (cur && marks + p.marks <= PRACTICE_MAX_MARKS) cur.push(p);
      else chunks.push([p]);
    }
    // 回の番号は、残した回の続きから数える（作らなかった回で番号を飛ばすと、次に組み直したときに番号が重なるため）
    let number = Math.max(0, ...keptHere.map((s) => s.number));
    chunks.forEach((chunk, i) => {
      const preview = chunk.some((p) => !publishable(p));
      const marks = chunk.reduce((s, q) => s + q.marks, 0);
      // 数が足りない最後の回は、見本でない限り、まだ作らない（あとで問題が増えたときに中身が変わらないように）。
      // 途中の回は、次の問題が大きくて入らなかっただけなので、少なくても作る（中身はもう変わらない）
      const isLast = i === chunks.length - 1;
      if (!preview && isLast && marks < PRACTICE_MIN_MARKS) {
        warnings.push(`第${f.id}章：解答番号が ${marks} 個しかないので、練習の回をまだ作りません（${PRACTICE_MIN_MARKS} 個から）`);
        return;
      }
      number += 1;
      const sections = [{ title: "", entries: chunk.map((p, j) => ({ label: String(j + 1), questionId: p.id })) }];
      chapters.push({
        id: `bio-kiso-c${f.id}-${two(number)}`,
        mode: "chapter",
        subject: "kiso",
        number,
        chapter: f.id,
        title: `第${f.id}章 ${f.name} 練習 第${number}回${preview ? "（見本）" : ""}`,
        minutes: null,
        sections,
        ...total(setQuestionIds({ sections })),
        ...(preview ? { preview: true } : {}),
      });
    });
  }
  return { sets: [...mocks, ...chapters], warnings };
}

/**
 * 画面に出す回だけを返す。公開のスイッチが入っているとき（publicMode）は、見本の回（下書きを含む）を出さない。
 *
 * @param sets 回の一覧
 * @param publicMode 公開しているか（apps/bio の INDEXABLE）
 */
export function visibleSets(sets: readonly BioSet[], publicMode: boolean): BioSet[] {
  return publicMode ? sets.filter((s) => !s.preview) : [...sets];
}

/**
 * 回の中の解答番号の通し番号（共通テストの［1］［2］…）を決める。
 * 問題のファイルには書かず、回の中の並び（大問 → 中問 → 小問 → 解答番号）から数えます。
 * 同じ問題でも、どの回に入るかで番号が変わるためです。
 *
 * @param questions 回の中の問題（出す順。小問の番号と解答番号の数）
 * @returns 解答番号の鍵（markKey の形 "bio-0001:1:1"）→ 通し番号（1から）
 */
export function markNumbers(questions: readonly { id: string; parts: readonly { no: number; marks: number }[] }[]): Record<string, number> {
  const out: Record<string, number> = {};
  let n = 0;
  for (const q of questions) for (const p of q.parts) for (let m = 1; m <= p.marks; m++) out[markKey(q.id, p.no, m)] = ++n;
  return out;
}
