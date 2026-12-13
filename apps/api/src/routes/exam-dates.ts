/*
  ================================================================
  試験ごとの受験日を読む・保存する（2026-12-14 開発者の依頼「マイページで試験日の管理ができるようにして」）
  ================================================================
  操作（ログインが必要。ゲストは 401）：
    POST /v1/updateExamDate { exam, date } … その試験の受験日を保存する。date が null・空なら消す
      返すもの：{ examDates }（保存したあとの、本人の受験日の全部。近い順。今日より前の日も含む）
    読むのは、入口の getPortalOverview の examDates（routes/portal.ts が readExamDates を呼ぶ。問い合わせを増やさないため）。

  ■ 基本情報のサイトの受験日（UserSettings.examDate）と食い違わないように（apps/fe/shared/exam-dates.ts の説明）
    読む … 基本情報（fe）の行が ExamDate になければ、UserSettings.examDate を使う
    書く … 基本情報の受験日を保存・削除したら、UserSettings.examDate にも同じ値を書く
    基本情報のサイトのマイページで受験日を変えたとき（settings.ts の updateMySettings）は、ExamDate の fe の行を消す
    ことで、新しい UserSettings.examDate が読まれるようにしています（settings.ts の説明）。

  ■ セキュリティ
    だれの受験日かは、ログインの印から取り出した ID だけで決めます（本文の userId などは読まない）。
    試験の ID は決まった一覧（PORTAL_EXAM_IDS）にあるものだけ、日付は parseExamDate（過去の日・2年より先・
    存在しない日を断る）で、保存する前にサーバーで必ず確かめます（API は画面を通さずに呼ぶこともできるため）。
*/

import { Hono } from "hono";

import { type ExamDateEntry } from "../../../fe/shared/exam-dates";
import { parseExamDate } from "../../../fe/shared/my-stats";
import { PORTAL_EXAM_IDS } from "../../../fe/shared/portal-home";
import type { PortalExamId } from "../../../fe/shared/portal-overview";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { nowIso } from "../lib/db";
import { userInput } from "../lib/errors";
import { readBody } from "../lib/request";

export const examDateRoutes = new Hono<AppEnv>();

/**
 * 本人の受験日を全部読む（近い順。今日より前の日も含む。画面に出すかどうかは画面が決める）。
 *
 * @param db D1 のデータベース
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @returns 受験日の一覧
 */
export async function readExamDates(db: D1Database, userId: string): Promise<ExamDateEntry[]> {
  const [rows, settings] = await Promise.all([
    db.prepare("SELECT exam, date FROM ExamDate WHERE userId = ?").bind(userId).all<{ exam: string; date: string }>(),
    db.prepare("SELECT examDate FROM UserSettings WHERE id = ?").bind(userId).first<{ examDate: string | null }>(),
  ]);
  // 表にあっても、今の一覧にない試験の ID（あとで試験をやめたときなど）は返さない
  const list: ExamDateEntry[] = rows.results
    .filter((r): r is { exam: PortalExamId; date: string } => (PORTAL_EXAM_IDS as readonly string[]).includes(r.exam))
    .map((r) => ({ exam: r.exam, date: r.date }));
  // 基本情報の行がなければ、基本情報のサイトで入れた受験日を使う
  if (!list.some((e) => e.exam === "fe") && settings?.examDate) list.push({ exam: "fe", date: settings.examDate });
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * 届いた試験の ID を確かめる。
 *
 * @param v 届いた値
 * @returns 試験の ID
 * @throws Error 知らない試験のとき（message は画面に出してよい日本語の文）
 */
function parseExam(v: unknown): PortalExamId {
  if (typeof v !== "string" || !(PORTAL_EXAM_IDS as readonly string[]).includes(v)) throw new Error("知らない試験です。");
  return v as PortalExamId;
}

examDateRoutes.post("/updateExamDate", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const now = new Date();
  // 1. 値を確かめる（形が違えば 400。このとき何も書かない）
  const exam = userInput(() => parseExam(body.exam));
  const date = userInput(() => parseExamDate(body.date, now));
  const at = nowIso(now);
  const db = c.env.DB;

  // 2. 受験日の行を書く（なければ作り、あれば上書き）か、消す
  const statements = [
    date
      ? db
          .prepare(
            `INSERT INTO ExamDate (userId, exam, date, updatedAt) VALUES (?1, ?2, ?3, ?4)
             ON CONFLICT (userId, exam) DO UPDATE SET date = ?3, updatedAt = ?4`,
          )
          .bind(userId, exam, date, at)
      : db.prepare("DELETE FROM ExamDate WHERE userId = ? AND exam = ?").bind(userId, exam),
  ];
  // 3. 基本情報なら、基本情報のサイトの受験日（UserSettings.examDate）にも同じ値を書く（食い違わないように）
  if (exam === "fe") {
    statements.push(
      db
        .prepare(
          `INSERT INTO UserSettings (id, userId, examDate, createdAt, updatedAt) VALUES (?1, ?1, ?2, ?3, ?3)
           ON CONFLICT (id) DO UPDATE SET examDate = ?2, updatedAt = ?3`,
        )
        .bind(userId, date, at),
    );
  }
  // batch ＝ いくつかの SQL を1つのまとまり（トランザクション）として流す。途中で失敗したら、どれも書かれない
  await db.batch(statements);
  return c.json({ examDates: await readExamDates(db, userId) });
});
