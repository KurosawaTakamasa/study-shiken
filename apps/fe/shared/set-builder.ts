/*
  ================================================================
  セット（模擬試験・練習）を問題プールから組み立てる、構成ルールを確かめる
  ================================================================
  docs/spec/02-data-model.md の3章「セットの構成ルール」を、プログラムにしたものです。

    模擬試験（mock）  … 20問＝アルゴリズム16問（問1〜16）＋セキュリティ4問（問17〜20）、100分。
                        最大16セット。どの問題も、模擬試験のどれか1つにしか入らない。第1回だけ無料
    練習（practice）  … 5問＝アルゴリズム4問（問1〜4）＋セキュリティ1問（問5）、制限時間なし。30セット。
                        第1〜3回は無料で、無料問題（＝模擬試験 第1回の20問）の中からだけ組む

  ■ なぜ「固定」で組むのか
    セットを開くたびにランダムに選ぶと、同じ「第2回」でも人によって中身が違い、
    得点を比べたり、前回の自分と比べたりできなくなります。そこで、scripts/build-sets.ts で一度だけ組み、
    結果を content/sets/sets.json に保存して使います（だれが、いつ開いても同じ中身）。
    組み方も乱数を使わない「決まった手順」なので、同じプールからは何度作っても同じセットになります。

  ■ 難易度をそろえる工夫（スネーク配り）
    問題を「やさしい順」に並べ、セットに1問ずつ配ります。1周目は 第1回→第2回→…→最後、
    2周目は 最後→…→第1回 と、折り返しながら配ります（ドラフト会議の「ウェーバー方式」と同じ）。
    1周目で一番やさしい問題をもらったセットは、2周目では一番後にもらうことになるので、
    セットごとの難易度の合計が、ほぼ同じになります。

  ■ 組み立てと確かめを分けている理由
    buildSets（組み立て）と checkSets（ルールの確認）は、別々の関数です。
    組み立て方を直したときにルールを破っていないかを、checkSets がいつでも確かめられるようにするためです。
    content:check でも、保存済みの sets.json を checkSets で確かめます（手で書き換えた場合の見落とし防止）。

  ファイルや DB には触れない純粋な関数なので、set-builder.test.ts で単体テストしています。
*/

import type { ExamMode } from "./grading";
import type { Category, Difficulty, QuestionBody, QuestionStatus } from "./types/question";

/** セットの組み立てに使う、問題1問分の情報（本文のうち、分野と難易度だけ） */
export type PoolQuestion = {
  id: string;
  category: Category;
  difficulty: Difficulty;
};

/** 組み立てたセット（content/sets/sets.json の1件分。DB の ExamSet にもこの形で入れる） */
export type BuiltSet = {
  id: string; //            例："mock-01"、"practice-12"
  mode: ExamMode;
  number: number; //        第何回か（1から）
  title: string; //         例："模擬試験 第1回"
  minutes: number | null; // 標準の試験時間（分）。練習は制限なしなので null
  questionIds: string[]; // 出題順の問題ID
  isFree: boolean; //       無料のセットか
};

/** モードごとの構成のルール（02-data-model.md 3章の表） */
export const SET_RULES = {
  mock: {
    title: "模擬試験",
    algorithm: 16, // 1セットのアルゴリズムの問題数（問1〜16）
    security: 4, //   1セットのセキュリティの問題数（問17〜20）
    minutes: 100,
    /*
      400問そろえば20セット。足りない間は作れる数だけ。
      2026-11-18 に10から11へ（第11回の追加）、2026-11-21 に11から16へ（第12〜16回の追加。06-question-pool.md 1-3）、
      2026-11-30 に16から17へ（第17回の追加。セキュリティは長文の事例問題。06-question-pool.md 1-4）、
      2026-12-13 に17から20へ（第18〜20回の追加。難易度2・3だけの60問。06-question-pool.md 1-5）
    */
    maxSets: 20,
    freeCount: 1, //  無料にするセットの数（第1回だけ）
    /*
      難易度の平均が、全セットの平均から、どれだけずれてよいか。
      第11回は難易度3を多めにした20問だけで組む（06-question-pool.md 1-2）ので、
      2026-11-18 に ±0.2 から ±0.4 に広げた。
    */
    difficultyTolerance: 0.4,
  },
  practice: {
    title: "練習",
    algorithm: 4,
    security: 1,
    minutes: null,
    sets: 30,
    freeCount: 3, //  第1〜3回が無料
    /*
      練習は5問しかないので、1問の難易度の違いで平均が 0.2 ずつ動きます。
      模擬試験より、ずれてよい幅を大きくしています。
    */
    difficultyTolerance: 0.4,
  },
} as const;

/**
 * セットに使ってよい問題の状態。
 * draft（下書き）は、まだ検証が済んでいないので使わない。discarded（廃棄）も使わない。
 * なお、本番の DB に入れてよいのは reviewed・published だけで、それは投入スクリプト（scripts/lib/seed-plan.ts）が
 * 確かめます（verified の問題を含むセットは、本番には入りません）。
 */
export const SET_POOL_STATUSES: readonly QuestionStatus[] = ["verified", "reviewed", "published"];

/**
 * 問題本文の一覧から、セットに使ってよい問題を取り出す。
 *
 * @param bodies すべての問題本文
 * @returns セットの組み立てに使う形（ID・分野・難易度だけ）
 */
export function toPool(bodies: readonly QuestionBody[]): PoolQuestion[] {
  return bodies
    .filter((b) => SET_POOL_STATUSES.includes(b.status))
    .map((b) => ({ id: b.id, category: b.category, difficulty: b.difficulty }));
}

/** 分野の並び順（セットの中では、アルゴリズム → セキュリティ の順に出題する） */
const CATEGORY_ORDER: readonly Category[] = ["algorithm", "security"];

// ---------------------------------------------------------------
// 小さな道具
// ---------------------------------------------------------------

/** 2桁の番号にする（1 → "01"）。セットIDの並びが、文字の順でも番号の順になるように */
function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** やさしい順（難易度が同じなら ID の順）に並べた、新しい配列を返す */
function byDifficulty(qs: readonly PoolQuestion[]): PoolQuestion[] {
  return [...qs].sort((a, b) => a.difficulty - b.difficulty || a.id.localeCompare(b.id));
}

/**
 * やさしい順に並んだ問題から、n 問を「まんべんなく」選ぶ。
 *
 * 先頭から n 問を取ると、やさしい問題ばかりになってしまいます。
 * そこで、並びを n 等分して、それぞれの区間の真ん中あたりから1問ずつ取ります。
 * こうすると、選んだ n 問の難易度の割合が、もとのプールの割合に近くなります。
 *
 * @param sorted やさしい順に並んだ問題
 * @param n 選ぶ数（sorted の長さ以下）
 * @returns 選んだ問題（やさしい順のまま）
 */
export function pickEvenly(sorted: readonly PoolQuestion[], n: number): PoolQuestion[] {
  if (n > sorted.length) throw new Error(`${n} 問を選ぼうとしましたが、${sorted.length} 問しかありません`);
  const picked: PoolQuestion[] = [];
  for (let k = 0; k < n; k++) {
    // k 番目の区間の真ん中の位置。n ≦ 長さ なので、同じ位置を2回選ぶことはない
    picked.push(sorted[Math.floor(((k + 0.5) * sorted.length) / n)]);
  }
  return picked;
}

/**
 * スネーク配り：やさしい順に並んだ問題を、折り返しながら k 個のグループに配る（ファイル先頭の説明）。
 *
 * @param sorted やさしい順に並んだ問題（長さは k の倍数）
 * @param k グループ（セット）の数
 * @returns k 個のグループ。それぞれ ID の順に並べ直したもの
 */
export function snakeDeal(sorted: readonly PoolQuestion[], k: number): PoolQuestion[][] {
  const groups: PoolQuestion[][] = Array.from({ length: k }, () => []);
  sorted.forEach((q, i) => {
    const round = Math.floor(i / k); // 何周目か（0から）
    const pos = i % k; //               その周の何番目か
    // 偶数周は前から、奇数周は後ろから配る（折り返し）
    groups[round % 2 === 0 ? pos : k - 1 - pos].push(q);
  });
  // セットの中の出題順は ID の順にする（難易度の順だと、後ろほど難しいと分かってしまうため）
  return groups.map((g) => [...g].sort((a, b) => a.id.localeCompare(b.id)));
}

/**
 * ある分野の問題を、k セットに perSet 問ずつ配る。
 *
 * @param candidates 使ってよい問題（その分野のもの）
 * @param perSet 1セットあたりの問題数
 * @param k セットの数
 * @returns k 個のグループ
 */
function deal(candidates: readonly PoolQuestion[], perSet: number, k: number): PoolQuestion[][] {
  const chosen = pickEvenly(byDifficulty(candidates), perSet * k);
  return snakeDeal(chosen, k);
}

/**
 * まだ使っていない問題を優先して、need 問の候補を作る。
 * 練習セットどうしの重なりを、できるだけ少なくするために使う（02-data-model.md 3章）。
 *
 * @param all その分野のすべての問題
 * @param used すでにほかの練習セットで使った問題の ID
 * @param need 必要な数
 * @returns 候補（need 問ちょうど）
 */
function preferUnused(all: readonly PoolQuestion[], used: ReadonlySet<string>, need: number): PoolQuestion[] {
  const fresh = all.filter((q) => !used.has(q.id));
  if (fresh.length >= need) return fresh;
  // 使っていない問題だけでは足りない分を、使った問題からまんべんなく足す
  const reused = pickEvenly(byDifficulty(all.filter((q) => used.has(q.id))), need - fresh.length);
  return [...fresh, ...reused];
}

/** 難易度の合計 */
function difficultySum(qs: readonly PoolQuestion[]): number {
  return qs.reduce((acc, q) => acc + q.difficulty, 0);
}

/**
 * 有料の練習（第4回〜）に問題を配る。
 *
 * ■ スネーク配りを使わない理由
 *   問題が少ない間（135問）は、有料の練習27セットでプールを使い切るので、無料の練習で使った問題を
 *   もう一度使うことになります。そのまま無料の練習と同じ手順で配ると、同じ問題の組み合わせ
 *   （＝第1回とまったく同じ中身の第4回）ができてしまいます。そこで、次の2段階で配ります。
 *
 *   1. もう一度使う問題（無料の練習で使った問題）を、別々のセットに1問ずつ散らす
 *      → どの2つの練習セットも、重なりは1問まで
 *   2. 残りの問題を、難しい順に「今いちばん難易度の合計が小さいセット」に入れていく
 *      → 難しい問題が1つのセットに集まらず、平均がそろう
 *
 * @param byCat 分野ごとのプールの問題
 * @param usedInFree 無料の練習で使った問題の ID
 * @param k 有料の練習のセット数
 * @returns 分野ごとに、k 個のグループ
 */
function dealPaidPractice(
  byCat: Record<Category, PoolQuestion[]>,
  usedInFree: ReadonlySet<string>,
  k: number,
): Record<Category, PoolQuestion[][]> {
  const rule = SET_RULES.practice;
  const groups: Record<Category, PoolQuestion[][]> = {
    algorithm: Array.from({ length: k }, () => []),
    security: Array.from({ length: k }, () => []),
  };
  /** セット i の、分野をまたいだ難易度の合計 */
  const totalOf = (i: number) => difficultySum(groups.algorithm[i]) + difficultySum(groups.security[i]);
  /** セット i に、その分野の問題をまだ入れられるか */
  const hasRoom = (cat: Category, i: number) => groups[cat][i].length < rule[cat];

  // 使う問題を分野ごとに決める（使っていない問題を優先し、難易度はまんべんなく）
  const chosen = Object.fromEntries(
    CATEGORY_ORDER.map((cat) => {
      const need = rule[cat] * k;
      return [cat, pickEvenly(byDifficulty(preferUnused(byCat[cat], usedInFree, need)), need)];
    }),
  ) as Record<Category, PoolQuestion[]>;

  // 1. もう一度使う問題を、セットの並びの中に等しい間隔で散らす
  const reused = CATEGORY_ORDER.flatMap((cat) => chosen[cat].filter((q) => usedInFree.has(q.id)));
  reused.forEach((q, i) => {
    // 散らす位置。数がセット数より多いときは、空きのある次のセットへずらす
    let g = Math.floor((i * k) / reused.length);
    while (!hasRoom(q.category, g)) g = (g + 1) % k;
    groups[q.category][g].push(q);
  });

  // 2. 残りの問題を、難しい順に、難易度の合計がいちばん小さいセットへ入れる
  const fresh = CATEGORY_ORDER.flatMap((cat) => chosen[cat].filter((q) => !usedInFree.has(q.id))).sort(
    (a, b) => b.difficulty - a.difficulty || a.id.localeCompare(b.id),
  );
  for (const q of fresh) {
    let best = -1;
    for (let i = 0; i < k; i++) {
      if (!hasRoom(q.category, i)) continue;
      if (best < 0 || totalOf(i) < totalOf(best)) best = i;
    }
    groups[q.category][best].push(q);
  }

  // セットの中の出題順は ID の順にする（snakeDeal と同じ理由）
  for (const cat of CATEGORY_ORDER) {
    groups[cat] = groups[cat].map((g) => [...g].sort((a, b) => a.id.localeCompare(b.id)));
  }
  return groups;
}

/**
 * 問題を ID の順に並べ、先頭から perSet 問ずつ k 個のグループに区切る（appendMockSets で使う）。
 * k × perSet 問より多いときは、後ろの余りを使わない（次に問題を足したときの回に回る）。
 *
 * @param candidates 使ってよい問題（その分野のもの。k × perSet 問以上あること）
 * @param perSet 1グループの問題数
 * @param k グループの数
 * @returns k 個のグループ（それぞれ ID の順）
 */
function chunkById(candidates: readonly PoolQuestion[], perSet: number, k: number): PoolQuestion[][] {
  const sorted = [...candidates].sort((a, b) => a.id.localeCompare(b.id));
  return Array.from({ length: k }, (_, i) => sorted.slice(i * perSet, (i + 1) * perSet));
}

/** 分野ごとに問題を分ける */
function splitByCategory(qs: readonly PoolQuestion[]): Record<Category, PoolQuestion[]> {
  return {
    algorithm: qs.filter((q) => q.category === "algorithm"),
    security: qs.filter((q) => q.category === "security"),
  };
}

// ---------------------------------------------------------------
// 組み立て
// ---------------------------------------------------------------

/**
 * プールから、模擬試験と練習のセットを組み立てる。
 *
 * 手順：
 *   1. 模擬試験：作れる数 k を決め（最大16）、アルゴリズム・セキュリティをそれぞれ k セットにスネーク配りする
 *   2. 無料の練習（第1〜3回）：模擬試験 第1回の問題（＝無料問題）だけを使って配る
 *   3. 有料の練習（第4〜30回）：プール全体から、無料の練習で使っていない問題を優先して配る
 *
 * @param pool セットに使ってよい問題（廃棄・下書きを除いたもの。scripts/build-sets.ts で選ぶ）
 * @returns 模擬試験 → 練習 の順のセット
 */
export function buildSets(pool: readonly PoolQuestion[]): BuiltSet[] {
  const byCat = splitByCategory(pool);
  const mockRule = SET_RULES.mock;
  const practiceRule = SET_RULES.practice;

  // 1. 模擬試験 ------------------------------------------------
  const mockCount = Math.min(
    mockRule.maxSets,
    Math.floor(byCat.algorithm.length / mockRule.algorithm),
    Math.floor(byCat.security.length / mockRule.security),
  );
  if (mockCount === 0) throw new Error("模擬試験を1セットも作れません（問題が足りません）");

  const mockAlg = deal(byCat.algorithm, mockRule.algorithm, mockCount);
  const mockSec = deal(byCat.security, mockRule.security, mockCount);
  const mocks: BuiltSet[] = mockAlg.map((alg, i) => ({
    id: `mock-${pad2(i + 1)}`,
    mode: "mock",
    number: i + 1,
    title: `${mockRule.title} 第${i + 1}回`,
    minutes: mockRule.minutes,
    questionIds: [...alg, ...mockSec[i]].map((q) => q.id),
    isFree: i < mockRule.freeCount,
  }));

  // 2. 無料の練習 ----------------------------------------------
  /*
    無料の練習は、無料問題（模擬試験 第1回の20問）からだけ組みます。
    ほかの問題を使うと、無料の練習を通して、有料の問題の本文と解説が見えてしまうためです（02-data-model.md 2-6）。
  */
  const freeIds = new Set(mocks[0].questionIds);
  const freePool = splitByCategory(pool.filter((q) => freeIds.has(q.id)));
  const freeCount = practiceRule.freeCount;
  const freeAlg = deal(freePool.algorithm, practiceRule.algorithm, freeCount);
  const freeSec = deal(freePool.security, practiceRule.security, freeCount);

  // 3. 有料の練習 ----------------------------------------------
  const paidCount = practiceRule.sets - freeCount;
  const usedInFree = new Set([...freeAlg.flat(), ...freeSec.flat()].map((q) => q.id));
  const paid = dealPaidPractice(byCat, usedInFree, paidCount);
  const paidAlg = paid.algorithm;
  const paidSec = paid.security;

  const practiceAlg = [...freeAlg, ...paidAlg];
  const practiceSec = [...freeSec, ...paidSec];
  const practices: BuiltSet[] = practiceAlg.map((alg, i) => ({
    id: `practice-${pad2(i + 1)}`,
    mode: "practice",
    number: i + 1,
    title: `${practiceRule.title} 第${i + 1}回`,
    minutes: practiceRule.minutes,
    questionIds: [...alg, ...practiceSec[i]].map((q) => q.id),
    isFree: i < freeCount,
  }));

  return [...mocks, ...practices];
}

/**
 * 今のセットはそのまま残して、まだどの模擬試験にも入っていない問題で、模擬試験を後ろに足す。
 *
 * ■ buildSets で作り直さない理由
 *   セットは「固定」です（ファイル先頭の説明）。問題が増えたからといって全部を作り直すと、
 *   同じ「第2回」でも中身が変わり、すでに解いた人が前回の得点と比べられなくなります。
 *   そこで、問題を足したときは、今の模擬試験・練習には手を付けず、新しい問題だけで次の回を作ります
 *   （2026-11-18 開発者の決定。06-question-pool.md 1-2「模擬試験 第11回の追加」、1-3「第12〜16回の追加」）。
 *
 * ■ 足す回の数
 *   まだ模擬試験に入っていない問題で作れる数だけ足します。ただし、全部で SET_RULES.mock.maxSets 回までです。
 *   足した回は無料にしません（無料は第1回だけ）。練習は足しません（30セットのまま）。
 *
 * ■ どの問題をどの回に入れるか（ID の順に区切る）
 *   新しい問題は「1回分（アルゴリズム16問・セキュリティ4問）ずつ企画して、回の順に ID を振って」作っています
 *   （例：第12回は alg-0177〜0192・sec-0045〜0048、第13回は alg-0193〜0208・sec-0049〜0052）。
 *   企画のときに、1回ごとに難易度の配分（難易度1／2／3 ＝ 2／10／8）と分類の散らばりをそろえてあるので、
 *   そのまま ID の順に16問・4問ずつ区切れば、企画どおりの回になります（2026-11-21 開発者の決定）。
 *   buildSets のようにスネーク配りで混ぜ直すと、同じ分類の問題が1つの回に集まるなど、企画の工夫がくずれます。
 *   ID の順に区切った結果、難易度の平均が許容幅を外れたときは、build-sets の checkSets が止めて知らせます。
 *
 * @param existing 今のセット（content/sets/sets.json の中身）
 * @param pool セットに使ってよい問題
 * @returns 模擬試験（今の回 → 足した回）→ 練習 の順のセット。足せる問題がなければ existing と同じ中身
 */
export function appendMockSets(existing: readonly BuiltSet[], pool: readonly PoolQuestion[]): BuiltSet[] {
  const rule = SET_RULES.mock;
  const mocks = existing.filter((s) => s.mode === "mock");
  const practices = existing.filter((s) => s.mode === "practice");

  // まだどの模擬試験にも入っていない問題を、分野ごとに分ける
  const inMock = new Set(mocks.flatMap((s) => s.questionIds));
  const unused = splitByCategory(pool.filter((q) => !inMock.has(q.id)));

  // 足せる回の数：残りの問題で作れる数と、上限までの残りの、小さいほう
  const addCount = Math.max(
    0,
    Math.min(
      rule.maxSets - mocks.length,
      Math.floor(unused.algorithm.length / rule.algorithm),
      Math.floor(unused.security.length / rule.security),
    ),
  );
  if (addCount === 0) return [...mocks, ...practices];

  const addAlg = chunkById(unused.algorithm, rule.algorithm, addCount);
  const addSec = chunkById(unused.security, rule.security, addCount);
  const added: BuiltSet[] = addAlg.map((alg, i) => {
    const number = mocks.length + i + 1; // 今の最後の回の次から
    return {
      id: `mock-${pad2(number)}`,
      mode: "mock",
      number,
      title: `${rule.title} 第${number}回`,
      minutes: rule.minutes,
      questionIds: [...alg, ...addSec[i]].map((q) => q.id),
      isFree: false,
    };
  });
  return [...mocks, ...added, ...practices];
}

// ---------------------------------------------------------------
// ルールの確認
// ---------------------------------------------------------------

/** 難易度の平均 */
function averageDifficulty(ids: readonly string[], byId: ReadonlyMap<string, PoolQuestion>): number {
  const sum = ids.reduce((acc, id) => acc + (byId.get(id)?.difficulty ?? 0), 0);
  return sum / ids.length;
}

/**
 * セットが構成ルールを守っているかを確かめる。
 *
 * 確かめること：
 *   - 問題がプールにあり、1つのセットの中で重なっていない
 *   - 分野の数と並び（アルゴリズム → セキュリティ）、標準の試験時間
 *   - 模擬試験：作れる最大の数だけあり、どの問題も模擬試験の1つにしか入っていない
 *   - 練習：30セット。セットどうしの重なりが、避けられない分だけ（問題が足りるなら重なりなし）
 *   - 無料：模擬試験は第1回だけ、練習は第1〜3回だけ。無料の練習の問題は、すべて無料問題
 *   - 難易度の平均が、そのモードの全体の平均から大きくずれていない
 *
 * @param sets 確かめるセット
 * @param pool セットに使ってよい問題
 * @returns ルール違反の説明の一覧（空なら合格）
 */
export function checkSets(sets: readonly BuiltSet[], pool: readonly PoolQuestion[]): string[] {
  const errors: string[] = [];
  const byId = new Map(pool.map((q) => [q.id, q]));
  const poolByCat = splitByCategory(pool);

  // --- 1セットずつ ---
  for (const set of sets) {
    const rule = SET_RULES[set.mode];
    const label = `${set.id}（${set.title}）`;

    const missing = set.questionIds.filter((id) => !byId.has(id));
    if (missing.length > 0) {
      errors.push(`${label}：プールにない問題があります（${missing.join("、")}）`);
      continue; // 分野が分からないので、この先の確認はできない
    }
    if (new Set(set.questionIds).size !== set.questionIds.length) {
      errors.push(`${label}：同じ問題が2回入っています`);
    }

    // 分野の並び：アルゴリズムが rule.algorithm 問続いて、そのあとセキュリティが rule.security 問
    const expected = [
      ...Array<Category>(rule.algorithm).fill("algorithm"),
      ...Array<Category>(rule.security).fill("security"),
    ];
    const actual = set.questionIds.map((id) => byId.get(id)!.category);
    if (actual.join(",") !== expected.join(",")) {
      errors.push(
        `${label}：構成が違います（アルゴリズム${rule.algorithm}問 → セキュリティ${rule.security}問 の順であること）`,
      );
    }
    if (set.minutes !== rule.minutes) {
      errors.push(`${label}：標準の試験時間は ${rule.minutes ?? "制限なし"} です（今は ${set.minutes ?? "制限なし"}）`);
    }
  }

  const mocks = sets.filter((s) => s.mode === "mock");
  const practices = sets.filter((s) => s.mode === "practice");

  // --- 模擬試験 ---
  const expectedMocks = Math.min(
    SET_RULES.mock.maxSets,
    Math.floor(poolByCat.algorithm.length / SET_RULES.mock.algorithm),
    Math.floor(poolByCat.security.length / SET_RULES.mock.security),
  );
  if (mocks.length !== expectedMocks) {
    errors.push(`模擬試験は ${expectedMocks} セット作れるはずです（今は ${mocks.length} セット）`);
  }
  const mockUsed = new Map<string, string>(); // 問題ID → 入っている模擬試験のID
  for (const set of mocks) {
    for (const id of set.questionIds) {
      const other = mockUsed.get(id);
      if (other && other !== set.id) errors.push(`問題 ${id} が、模擬試験 ${other} と ${set.id} の両方に入っています`);
      mockUsed.set(id, set.id);
    }
  }

  // --- 練習 ---
  if (practices.length !== SET_RULES.practice.sets) {
    errors.push(`練習は ${SET_RULES.practice.sets} セットです（今は ${practices.length} セット）`);
  }
  /*
    重なりの確認：練習の問題の枠（例：アルゴリズムは 4問×30セット＝120枠）を、プールの問題数で割った数
    （切り上げ）より多く使われている問題があれば、偏って使っていることになる。
    例：アルゴリズムが108問なら、120÷108 → 2回まで。200問（160問）なら 1回まで（重なりなし）。
  */
  for (const cat of CATEGORY_ORDER) {
    const slots = practices.length * SET_RULES.practice[cat];
    const limit = Math.max(1, Math.ceil(slots / Math.max(1, poolByCat[cat].length)));
    const uses = new Map<string, number>();
    for (const set of practices) {
      for (const id of set.questionIds) {
        if (byId.get(id)?.category === cat) uses.set(id, (uses.get(id) ?? 0) + 1);
      }
    }
    const over = [...uses].filter(([, n]) => n > limit).map(([id]) => id);
    if (over.length > 0) {
      errors.push(`練習で ${limit} 回より多く使われている問題があります（${over.join("、")}）`);
    }
  }

  /*
    2つの練習セットの重なりは1問まで。問題数がぎりぎりで同じ問題を使い回すときでも、
    「第1回とほとんど同じ中身の第4回」のようなセットができないようにするため。
  */
  for (let i = 0; i < practices.length; i++) {
    const a = new Set(practices[i].questionIds);
    for (let j = i + 1; j < practices.length; j++) {
      const shared = practices[j].questionIds.filter((id) => a.has(id));
      if (shared.length > 1) {
        errors.push(`${practices[i].id} と ${practices[j].id} が ${shared.length} 問重なっています（1問まで）`);
      }
    }
  }

  // --- 無料 ---
  const freeMocks = mocks.filter((s) => s.isFree).map((s) => s.number);
  if (freeMocks.join(",") !== "1") errors.push(`無料の模擬試験は第1回だけです（今は ${freeMocks.join("、") || "なし"}）`);
  const freePractices = practices.filter((s) => s.isFree).map((s) => s.number);
  if (freePractices.join(",") !== "1,2,3") {
    errors.push(`無料の練習は第1〜3回だけです（今は ${freePractices.join("、") || "なし"}）`);
  }
  const freeQuestionIds = new Set(mocks.find((s) => s.number === 1 && s.isFree)?.questionIds ?? []);
  for (const set of practices.filter((s) => s.isFree)) {
    const outside = set.questionIds.filter((id) => !freeQuestionIds.has(id));
    if (outside.length > 0) {
      errors.push(`${set.id}：無料の練習に、無料問題（模擬試験 第1回）以外の問題が入っています（${outside.join("、")}）`);
    }
  }

  // --- 難易度の平均 ---
  for (const [mode, list] of [
    ["mock", mocks],
    ["practice", practices],
  ] as const) {
    if (list.length === 0) continue;
    const overall = averageDifficulty(
      list.flatMap((s) => s.questionIds),
      byId,
    );
    for (const set of list) {
      const avg = averageDifficulty(set.questionIds, byId);
      if (Math.abs(avg - overall) > SET_RULES[mode].difficultyTolerance + 1e-9) {
        errors.push(
          `${set.id}：難易度の平均 ${avg.toFixed(2)} が、全体の平均 ${overall.toFixed(2)} から離れすぎています` +
            `（±${SET_RULES[mode].difficultyTolerance} まで）`,
        );
      }
    }
  }

  return errors;
}
