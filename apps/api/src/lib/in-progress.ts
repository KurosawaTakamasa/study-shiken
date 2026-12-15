/*
  ================================================================
  本人の「解いている途中の回」の一覧を読む（2026-12-06）
  ================================================================
  表 ExamSession（基本情報）・AifSession（AWS AI）・CertSession（CLF・SAA・AIB・SC）の、
  「解答中（status = 'in_progress'）」の行を読んで、apps/fe/shared/in-progress.ts の InProgressItem の形にします。
  使うのは routes/fe-exam.ts・aif-exam.ts・cert-exam.ts（試験ごとの一覧）と routes/portal.ts（入口のまとめ）です。

  ■ どのセッションを「途中」とみなすか（続きから再開の API と同じ決まり）
    - 解答中で、締め切り（終了時刻＋猶予30秒）を過ぎていないものだけ。
      締め切りを過ぎたものは、開いても再開できない（getCertResume・getAifResume が返さない）ので、一覧にも出しません。
      判定は、それぞれの試験の canSave（途中保存と同じ決まり）に任せます。
    - 同じ回に解答中のセッションがいくつかあるときは、いちばん新しく始めたもの1つだけ。
      再開の API が「いちばん新しく始めたもの」を開くので、一覧の数と、開いたときの中身をそろえるためです。
    - 回がもう同梱のファイルにない（回を組み直して消えた）ものは出しません（開いても 404 になるため）。

  ■ 返すのは数だけ（CLAUDE.md の「絶対に守るルール」1）
    保存してある解答（answers）は、ここで「答えた問題の数」を数えるためだけに読み、中身は返しません。
    正解・解説は読みもしません（回の名前と問題の数は、同梱のファイルの回の情報から取ります）。

  ■ 本人の分だけ（ルール2）
    どの関数も userId を受け取り、SQL の WHERE userId = ? で絞ります。userId は、呼ぶ側が
    ログインの印（userIdOf）から取り出した値だけを渡します（本文の値は使わない）。
    CertSession は4つの試験の行が同じ表にあるので、WHERE exam = ? でも絞ります（CLF の回を SAA の一覧に出さないため）。

  SQL には値をつなげて書かず、すべて「?」と bind で渡します（lib/db.ts の説明。SQL インジェクションを防ぐため）。
*/

import { canSave as canSaveAif } from "@study-shiken/aif-core/session";
import type { ExamId } from "@study-shiken/cert-core/exam-spec";
import { canSave as canSaveCert } from "@study-shiken/cert-core/session";
import { storedMode } from "@study-shiken/cert-core/sets";

import { IN_PROGRESS_LIMIT, type InProgressExamId, type InProgressItem } from "../../../fe/shared/in-progress";
import { canSave as canSaveFe } from "../../../fe/shared/session-time";
import { getAifSet } from "./aif";
import { getCertSet } from "./cert";
import { parseJson } from "./db";
import { getExamSet } from "./fe-content";

/** 表から読む1行（3つの表で共通の項目だけ） */
type SessionRow = {
  id: string;
  setId: string;
  startedAt: string;
  updatedAt: string;
  deadline: string | null;
  answers: string;
  status: "in_progress" | "submitted";
};

/** 一覧に入れる回の情報（回の型は試験ごとに違うので、使う項目だけにそろえる） */
type SetInfo = { id: string; title: string; mode: "mock" | "practice"; questionIds: readonly string[] };

/** 3つの試験で違うところ（回の探し方・締め切りの判定・答えた数の数え方） */
type Reader = {
  exam: InProgressExamId;
  findSet: (setId: string) => SetInfo | null;
  canSave: (status: SessionRow["status"], deadline: string | null, now: Date) => boolean;
  countAnswered: (answers: unknown, set: SetInfo) => number;
};

/**
 * 基本情報の解答の数を数える。解答は「出題順の配列」（例：["ア", null, …]）で、null は未解答。
 *
 * @param answers 保存してある解答（JSON を読んだ値。形が違えば 0 問とみなす）
 * @param set 回（問題の数より後ろに余分な値があっても数えないため）
 * @returns 答えた問題の数
 */
export function countArrayAnswers(answers: unknown, set: SetInfo): number {
  if (!Array.isArray(answers)) return 0;
  return answers.slice(0, set.questionIds.length).filter((a) => typeof a === "string" && a !== "").length;
}

/**
 * AWS AI・AWS 認定・支援士の解答の数を数える。解答は「問題ID → 選んだ記号の配列」（例：{ "q1": ["A"] }）。
 * その回の問題で、1つ以上選んでいるものだけを数えます（ほかの回の問題の ID が混ざっていても数えない）。
 *
 * @param answers 保存してある解答（JSON を読んだ値。形が違えば 0 問とみなす）
 * @param set 回
 * @returns 答えた問題の数
 */
export function countMapAnswers(answers: unknown, set: SetInfo): number {
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) return 0;
  const map = answers as Record<string, unknown>;
  return set.questionIds.filter((id) => {
    const chosen = Object.hasOwn(map, id) ? map[id] : undefined; // hasOwn ＝ 自分の項目だけを見る（"toString" などを拾わないため）
    return Array.isArray(chosen) && chosen.length > 0;
  }).length;
}

/**
 * 表の行を、一覧の形にする（決まりはファイル先頭の「どのセッションを『途中』とみなすか」）。
 *
 * @param rows 本人の解答中のセッション（始めた時刻の新しい順に並べたもの）
 * @param reader 試験ごとの違い
 * @param now 今の時刻
 * @returns 一覧（最後に触った日時の新しい順・最大 IN_PROGRESS_LIMIT 件）
 */
export function toInProgressItems(rows: readonly SessionRow[], reader: Reader, now: Date): InProgressItem[] {
  const seen = new Set<string>(); // もう入れた回の ID（同じ回は、いちばん新しく始めた1つだけにするため）
  const items: InProgressItem[] = [];
  for (const row of rows) {
    if (seen.has(row.setId)) continue;
    if (!reader.canSave(row.status, row.deadline ?? null, now)) continue;
    const set = reader.findSet(row.setId);
    if (!set) continue;
    seen.add(row.setId);
    let answers: unknown = null;
    try {
      answers = parseJson(row.answers);
    } catch {
      answers = null; // 壊れた JSON は「0 問」とみなす（一覧全体を失敗させない）
    }
    items.push({
      exam: reader.exam,
      sessionId: row.id,
      setId: set.id,
      title: set.title,
      mode: set.mode,
      answered: reader.countAnswered(answers, set),
      total: set.questionIds.length,
      lastTouchedAt: row.updatedAt,
      deadline: row.deadline ?? null,
      // 続きは、その回の開始の画面（/sets/<回の ID>）から開く。どのサイトも、ここに「続きから再開」がある
      href: `/sets/${encodeURIComponent(set.id)}`,
    });
  }
  return items
    .sort((a, b) => (a.lastTouchedAt < b.lastTouchedAt ? 1 : a.lastTouchedAt > b.lastTouchedAt ? -1 : 0))
    .slice(0, IN_PROGRESS_LIMIT);
}

/** 3つの表で同じ SELECT の項目（answers は数を数えるためだけに読む） */
const COLUMNS = "id, setId, startedAt, updatedAt, deadline, answers, status";

/**
 * 本人の、基本情報の解いている途中の回。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @param now 今の時刻（テストで決められるように受け取る）
 */
export async function listFeInProgress(db: D1Database, userId: string, now = new Date()): Promise<InProgressItem[]> {
  // ORDER BY startedAt DESC ＝ 始めた時刻の新しい順（同じ回のうち、新しく始めたほうを先に見るため）
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM ExamSession WHERE userId = ? AND status = 'in_progress' ORDER BY startedAt DESC`)
    .bind(userId)
    .all<SessionRow>();
  return toInProgressItems(
    results,
    {
      exam: "fe",
      findSet: (id) => {
        const set = getExamSet(id);
        return set ? { id: set.id, title: set.title, mode: set.mode, questionIds: set.questionIds } : null;
      },
      canSave: canSaveFe,
      countAnswered: countArrayAnswers,
    },
    now,
  );
}

/**
 * 本人の、AWS AI プラクティショナーの解いている途中の回。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param now 今の時刻
 */
export async function listAifInProgress(db: D1Database, userId: string, now = new Date()): Promise<InProgressItem[]> {
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM AifSession WHERE userId = ? AND status = 'in_progress' ORDER BY startedAt DESC`)
    .bind(userId)
    .all<SessionRow>();
  return toInProgressItems(results, { exam: "aif", findSet: getAifSet, canSave: canSaveAif, countAnswered: countMapAnswers }, now);
}

/**
 * 本人の、AWS 認定（CLF・SAA・AIB）・支援士（SC）・G検定・Python 3 実践試験のうち1つの試験の、解いている途中の回。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID
 * @param exam 試験の ID（requireExam で確かめたもの）
 * @param now 今の時刻
 */
export async function listCertInProgress(db: D1Database, userId: string, exam: ExamId, now = new Date()): Promise<InProgressItem[]> {
  /*
    G検定（gk）と Python 3 実践試験（pyj）は、試験の設定だけ先に足したとき（2026-12-12・2026-12-15 の PY-1）、ここで空にしていた。
    サイトと API を作った PY-4（2026-12-15）で、この行を消した（ほかの試験と同じく、途中の回を返す）。
    G検定の行は GK-4 で消し忘れていて、G検定の「解いている途中」が入口とサイトに出ていなかったので、一緒に消した。
  */
  const { results } = await db
    .prepare(`SELECT ${COLUMNS} FROM CertSession WHERE userId = ? AND exam = ? AND status = 'in_progress' ORDER BY startedAt DESC`)
    .bind(userId, exam)
    .all<SessionRow>();
  return toInProgressItems(
    results,
    {
      exam,
      /*
        AWS 認定の回には、応用問題（applied。2026-12-09）の種類もある。この一覧（3つの試験で共通の形）は
        「模擬試験か、時間の制限のない練習か」しか区別しないので、応用問題は練習として渡す（cert-core の storedMode）。
        回の名前（「分野1の応用問題 第1回」）は title でそのまま出るので、利用者には応用問題だと分かる。
      */
      findSet: (id) => {
        const set = getCertSet(exam, id);
        return set ? { id: set.id, title: set.title, mode: storedMode(set.mode), questionIds: set.questionIds } : null;
      },
      canSave: canSaveCert,
      countAnswered: countMapAnswers,
    },
    now,
  );
}
