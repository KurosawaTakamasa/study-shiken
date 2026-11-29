/*
  ================================================================
  回（セット）の組み方：模擬試験 第1回〜・論点の練習（docs/spec/12-joho1.md 6-1・6-6）
  ================================================================
  情報Ⅰの問題は、AWS AI と同じく「決まった回」で出します。
  同じ回を解き直したときに前回と比べられ、「次は第◯回」と案内できるためです。

  ■ 模擬試験（60分・100点。本番と同じ形）
    第1問  … 小問4つ（分野 (1)〜(4) から1つずつ。1問5点で20点）
    第2問A … 大問1つ（15点）／第2問B … 大問1つ（15点）
    第3問  … 大問1つ（25点。プログラミング）／第4問 … 大問1つ（25点。データの活用）
    同じ問題は、ほかの模擬試験の回に入れません。問題の ID の小さい順に使います（決まった順なので、組み直しても同じ回になる）。

  ■ 論点の練習（時間の制限なし）
    小問を、主な論点（body の topics の先頭）ごとに、10問までの回にまとめます。
    模擬試験の第1問に入った小問も、論点の練習に入れます（論点ごとにくり返し練習できるように）。

  ■ すでにある回は変えない
    組んだ回は apps/joho1/content/sets/sets.json に保存して Git に入れます（scripts/build-sets.ts）。
    あとで問題が増えたときに全部を組み直すと、「第1回」の中身が変わり、前に解いた人の記録と合わなくなります。
    そこで、すでにある回はそのまま残し、まだ入っていない問題だけで新しい回を足します。

  ■ 見本の回（draft: true）
    まだ確認の済んでいない問題（draft・verified）で組んだ回です。公開の前に、画面の形を確かめるためだけに使います。
    見本の回は毎回組み直します（だれの記録にもつながっていないため）。足りない区切りがあっても、ある分だけで組みます。
    サイトを公開する（apps/joho1/src/lib/brand.ts の SITE_PUBLIC を true にする）と、見本の回は画面に出なくなります。
    本番に出してよいのは reviewed・published の問題だけだからです（CLAUDE.md の「絶対に守るルール」6）。

  画面にも DB にも触れない純粋な関数なので、sets.test.ts で単体テストしています。
*/

import { AREAS, findTopic, type AreaId } from "./topics";
import type { DaimonSlot, QuestionKind } from "./types";

/** 模擬試験の時間（分）。本番と同じ（令和9年度 出題教科・科目の出題方法等。2026-11-29 確認） */
export const MOCK_MINUTES = 60;
/** 模擬試験の満点。本番と同じ */
export const MOCK_POINTS = 100;
/** 論点の練習の1回の問題の数の上限 */
export const TOPIC_SET_SIZE = 10;
/** 小問1つの配点（第1問の20点を4つに分ける） */
export const SHOMON_POINTS = 5;

/** 模擬試験の区切りの決まり（上から順に出す） */
export const MOCK_PLAN: readonly { slot: DaimonSlot; title: string; points: number }[] = [
  { slot: "1", title: "第1問", points: 20 },
  { slot: "2A", title: "第2問A", points: 15 },
  { slot: "2B", title: "第2問B", points: 15 },
  { slot: "3", title: "第3問", points: 25 },
  { slot: "4", title: "第4問", points: 25 },
];

/**
 * 大問の型ごとの配点（大問 1つの配点。第1問は小問の合計なので、ここには入れない）。
 * 形式チェック（check.ts）が、大問の配点がこの数と同じかを確かめる。
 */
export const DAIMON_POINTS: Record<Exclude<DaimonSlot, "1">, number> = { "2A": 15, "2B": 15, "3": 25, "4": 25 };

/** 回の区切り1つ */
export type SetSection = { slot: DaimonSlot | "topic"; title: string; questionIds: string[] };

/** 1回分の問題の組 */
export type Joho1Set = {
  id: string; //               回の ID（j1-mock-01、j1-t-P01-01 の形）
  mode: "mock" | "topic";
  number: number; //           第◯回（模擬試験は通し番号、論点の練習は論点ごとに 1 から）
  title: string;
  minutes: number | null; //   制限時間（分）。論点の練習は時間なしなので null
  topic: string | null; //     論点の練習の論点の ID。模擬試験は null
  sections: SetSection[];
  draft?: true; //             見本の回（確認の済んでいない問題が入っている）
};

/** 回を組むための問題の情報（正解は要らない） */
export type SetCandidate = {
  id: string;
  kind: QuestionKind;
  slot: DaimonSlot;
  area: AreaId;
  topics: string[];
  draft: boolean; // 確認の済んでいない問題か（reviewed・published でない）
};

/**
 * 回に入っている問題の ID をすべて返す（区切りの順）。
 *
 * @param set 回
 */
export function setQuestionIds(set: Joho1Set): string[] {
  return set.sections.flatMap((s) => s.questionIds);
}

/** 番号を2けたにする（j1-mock-01 のように、ファイルの並びと番号の並びをそろえるため） */
const two = (n: number) => String(n).padStart(2, "0");

/**
 * 模擬試験を組めるだけ組む（すでにある回の問題は使わない）。
 *
 * @param pool 使ってよい問題（ID の順に並べておく）
 * @param used すでにほかの模擬試験に入っている問題の ID
 * @param startNumber 新しく組む最初の回の番号
 * @param allowPartial 足りない区切りがあっても、ある分だけで1回組むか（見本の回のときだけ true）
 * @returns 新しく組んだ回
 */
function buildMocks(pool: SetCandidate[], used: Set<string>, startNumber: number, allowPartial: boolean): Joho1Set[] {
  const free = pool.filter((c) => !used.has(c.id));
  const sets: Joho1Set[] = [];
  const take = new Set<string>();
  const next = (pred: (c: SetCandidate) => boolean) => free.find((c) => !take.has(c.id) && pred(c));

  for (let n = startNumber; ; n++) {
    const sections: SetSection[] = [];
    let complete = true;
    for (const plan of MOCK_PLAN) {
      const ids: string[] = [];
      if (plan.slot === "1") {
        // 第1問：分野 (1)〜(4) から小問を1つずつ
        for (const a of AREAS) {
          const c = next((x) => x.kind === "shomon" && x.area === a.id);
          if (c) ids.push(c.id);
        }
        if (ids.length < AREAS.length) complete = false;
      } else {
        const c = next((x) => x.kind === "daimon" && x.slot === plan.slot);
        if (c) ids.push(c.id);
        else complete = false;
      }
      if (ids.length > 0) sections.push({ slot: plan.slot, title: plan.title, questionIds: ids });
    }
    // 組めなかったときは、見本の回で、まだ1回も組んでいないときだけ、ある分で組む
    if (!complete && !(allowPartial && sets.length === 0 && sections.length > 0)) break;
    for (const s of sections) for (const id of s.questionIds) take.add(id);
    const draft = sections.some((s) => s.questionIds.some((id) => pool.find((c) => c.id === id)?.draft));
    sets.push({
      id: `j1-mock-${two(n)}`,
      mode: "mock",
      number: n,
      title: `${draft ? "【見本】" : ""}模擬試験 第${n}回`,
      minutes: MOCK_MINUTES,
      topic: null,
      sections,
      ...(draft ? { draft: true as const } : {}),
    });
    if (!complete) break;
  }
  return sets;
}

/**
 * 回を組む。すでにある回（existing）はそのまま残し、まだ入っていない問題で新しい回を足す。
 *
 * @param candidates 回に入れてよい問題（見本の回を組むときは、確認の済んでいない問題も入れる）
 * @param existing すでにある回（sets.json の中身）。見本の回（draft）は捨てて組み直す
 * @returns 回の一覧（模擬試験の番号の順 → 論点の練習の論点・番号の順）
 */
export function buildSets(candidates: SetCandidate[], existing: Joho1Set[]): Joho1Set[] {
  const pool = [...candidates].sort((a, b) => a.id.localeCompare(b.id));
  const kept = existing.filter((s) => !s.draft);
  const hasDraft = pool.some((c) => c.draft);

  // ── 模擬試験 ──
  const keptMocks = kept.filter((s) => s.mode === "mock");
  const usedInMock = new Set(keptMocks.flatMap(setQuestionIds));
  const lastMock = Math.max(0, ...keptMocks.map((s) => s.number));
  const mocks = [...keptMocks, ...buildMocks(pool, usedInMock, lastMock + 1, hasDraft)];

  // ── 論点の練習（小問を、主な論点ごとに） ──
  const keptTopics = kept.filter((s) => s.mode === "topic");
  const usedInTopic = new Set(keptTopics.flatMap(setQuestionIds));
  const byTopic = new Map<string, SetCandidate[]>();
  for (const c of pool) {
    if (c.kind !== "shomon" || usedInTopic.has(c.id)) continue;
    const t = c.topics[0];
    byTopic.set(t, [...(byTopic.get(t) ?? []), c]);
  }
  const newTopics: Joho1Set[] = [];
  for (const [topic, list] of byTopic) {
    let number = Math.max(0, ...keptTopics.filter((s) => s.topic === topic).map((s) => s.number));
    for (let i = 0; i < list.length; i += TOPIC_SET_SIZE) {
      number++;
      const chunk = list.slice(i, i + TOPIC_SET_SIZE);
      const draft = chunk.some((c) => c.draft);
      newTopics.push({
        id: `j1-t-${topic}-${two(number)}`,
        mode: "topic",
        number,
        title: `${draft ? "【見本】" : ""}${topic} の練習 第${number}回`,
        minutes: null,
        topic,
        sections: [{ slot: "topic", title: "論点の練習", questionIds: chunk.map((c) => c.id) }],
        ...(draft ? { draft: true as const } : {}),
      });
    }
  }
  const topics = [...keptTopics, ...newTopics].sort(
    (a, b) => topicOrder(a.topic) - topicOrder(b.topic) || a.number - b.number,
  );
  return [...mocks.sort((a, b) => a.number - b.number), ...topics];
}

/**
 * 論点の並び順（重要度の順位。順位のない追加の論点は後ろ）。
 *
 * @param id 論点の ID
 */
function topicOrder(id: string | null): number {
  const rank = id ? findTopic(id)?.rank : null;
  return rank ?? 1000;
}

/**
 * すでにある回が、今も正しいかを確かめる（出してはいけなくなった問題が入っていないか）。
 * 入っていても勝手に組み直さず、エラーで止めます（前に解いた人の記録と合わなくなるので、開発者が決める）。
 *
 * @param sets すでにある回（見本の回は確かめない）
 * @param usable 回に入れてよい問題の ID
 * @returns エラーの説明の並び（空なら問題なし）
 */
export function validateSets(sets: Joho1Set[], usable: Set<string>): string[] {
  const errors: string[] = [];
  for (const s of sets) {
    if (s.draft) continue;
    for (const id of setQuestionIds(s)) {
      if (!usable.has(id)) errors.push(`${s.id}：${id} は今は出せない問題です（status か exclude を確かめてください）`);
    }
  }
  return errors;
}

/**
 * 回の中の問題ごとに、画面に出す呼び名を決める（「第1問 問1」「第3問」「問2」など）。
 * 区切りに問題が2つ以上あれば「区切りの名前 問◯」、1つなら区切りの名前だけ。論点の練習は「問◯」。
 *
 * @param sections 回の区切り
 * @returns 問題の ID → 呼び名
 */
export function questionLabels(sections: SetSection[]): Map<string, string> {
  const labels = new Map<string, string>();
  for (const s of sections) {
    s.questionIds.forEach((id, i) => {
      if (s.slot === "topic") labels.set(id, `問${i + 1}`);
      else labels.set(id, s.questionIds.length > 1 ? `${s.title} 問${i + 1}` : s.title);
    });
  }
  return labels;
}
