/*
  ================================================================
  今の AWS の記録を、D1 の表の行に直す（Cloudflare 移行の CF-9。計画書の6章）
  ================================================================
  export-aws.ts が書き出した DynamoDB の項目（JSON）と Cognito の利用者の一覧を受け取り、
  D1 の表（migrations/0001_init.sql・0002_auth.sql）に入れる形の「行」に直します。
  ネットにもファイルにもさわらない「純粋な」関数だけを置いているので、テスト（tests/migrate-transform.test.ts）で確かめられます。

  ■ 直し方の決まり（0001_init.sql の冒頭の決まりと同じ）
    - 表と項目の名前は、今のモデルと同じなので読みかえない。D1 の表にない項目（__typename・owner など
      Amplify が付けていたもの）は捨てる。ただし「知らない項目」は数えて報告する（モデルの変更の見落としに気づくため）
    - 真偽値（true・false）→ 1・0
    - JSON の項目（answers・byCategory など）→ JSON の文字列。DynamoDB には、配列・オブジェクトのまま入っているものと、
      文字列で入っているもの（AppSync 経由の AWSJSON）があるので、どちらでも受け付ける
    - createdAt・updatedAt がない項目（古い Lambda が書いたものなど）は、その行のほかの日時で埋める
    - 学習日記の id は "<userId>#<日付>" にそろえる（D1 の UNIQUE(userId, date) とぶつからないように。計画書の CF-7・CF-9 の注意）

  ■ 利用者（Cognito → Better Auth の user の表）
    - id は Cognito の sub（記録の表の userId と同じ値なので、記録はそのまま本人のものになる）
    - パスワードは移せない（Cognito はハッシュも外に出さない）。account の表には何も入れず、
      初めてログインしたときに src/auth/legacy-migration.ts が移す
    - メールアドレスの確認が済んでいない人（UNCONFIRMED）は移さない。登録を終えておらず記録もないため。
      移すと、同じアドレスで新しく登録し直せなくなる
*/

/** DynamoDB から書き出した1項目（lib-dynamodb で、ふつうの JavaScript の値に直したもの） */
export type DynamoItem = Record<string, unknown>;

/** D1 の1行（項目の名前 → 値）。値は文字列・数・null だけ */
export type Row = Record<string, string | number | null>;

/** Cognito の利用者（export-aws.ts が ListUsers と admin のグループから作る） */
export type CognitoUser = {
  sub: string;
  email: string;
  emailVerified: boolean;
  /** CONFIRMED・UNCONFIRMED・FORCE_CHANGE_PASSWORD など */
  status: string;
  enabled: boolean;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
};

/** 項目の型（D1 に入れる形を決める） */
type ColumnKind = "text" | "int" | "bool" | "json";

/** 表ごとの項目と型。並びは 0001_init.sql と同じ */
export const TABLES = {
  ExamSession: {
    id: "text", userId: "text", setId: "text", mode: "text", startedAt: "text", minutes: "int", deadline: "text",
    answers: "json", flags: "json", current: "int", status: "text", createdAt: "text", updatedAt: "text",
  },
  Attempt: {
    id: "text", userId: "text", setId: "text", mode: "text", correctCount: "int", total: "int", score: "int",
    durationSec: "int", byCategory: "json", late: "bool", submittedAt: "text", createdAt: "text", updatedAt: "text",
  },
  AnswerHistory: {
    id: "text", userId: "text", questionId: "text", attemptId: "text", mode: "text", chosen: "text", correct: "bool",
    timeSec: "int", answeredAt: "text", overcome: "bool", createdAt: "text", updatedAt: "text",
  },
  UserSettings: { id: "text", userId: "text", examDate: "text", fontScale: "int", createdAt: "text", updatedAt: "text" },
  UserStats: {
    id: "text", userId: "text", currentStreak: "int", longestStreak: "int", lastStudyDate: "text", lastReportAt: "text",
    reportDay: "text", reportCount: "int", createdAt: "text", updatedAt: "text",
  },
  StudyDiary: {
    id: "text", userId: "text", date: "text", minutes: "int", mood: "text", memo: "text", createdAt: "text", updatedAt: "text",
  },
  Report: {
    id: "text", userId: "text", questionId: "text", category: "text", comment: "text", status: "text", createdAt: "text", updatedAt: "text",
  },
  Rating: { id: "text", userId: "text", questionId: "text", score: "int", createdAt: "text", updatedAt: "text" },
  ShareCard: {
    id: "text", mode: "text", score: "int", correctCount: "int", total: "int", streak: "int", daysToExam: "int", ttl: "int",
    createdAt: "text", updatedAt: "text",
  },
  SnsPostLog: {
    id: "text", platform: "text", questionId: "text", postedAt: "text", postId: "text", type: "text", createdAt: "text", updatedAt: "text",
  },
  AifSession: {
    id: "text", userId: "text", setId: "text", startedAt: "text", minutes: "int", deadline: "text", answers: "json", status: "text",
    createdAt: "text", updatedAt: "text",
  },
  AifAttempt: {
    id: "text", userId: "text", setId: "text", mode: "text", correctCount: "int", total: "int", rate: "int", durationSec: "int",
    byDomain: "json", late: "bool", submittedAt: "text", createdAt: "text", updatedAt: "text",
  },
  AifAnswerHistory: {
    id: "text", userId: "text", questionId: "text", attemptId: "text", mode: "text", chosen: "text", correct: "bool",
    answeredAt: "text", createdAt: "text", updatedAt: "text",
  },
  CertSession: {
    id: "text", exam: "text", userId: "text", setId: "text", startedAt: "text", minutes: "int", deadline: "text", answers: "json",
    status: "text", createdAt: "text", updatedAt: "text",
  },
  CertAttempt: {
    id: "text", exam: "text", userId: "text", setId: "text", mode: "text", correctCount: "int", total: "int", rate: "int",
    durationSec: "int", byDomain: "json", late: "bool", submittedAt: "text", createdAt: "text", updatedAt: "text",
  },
  CertAnswerHistory: {
    id: "text", exam: "text", userId: "text", questionId: "text", attemptId: "text", mode: "text", chosen: "text", correct: "bool",
    answeredAt: "text", createdAt: "text", updatedAt: "text",
  },
} as const satisfies Record<string, Record<string, ColumnKind>>;

/** 移す記録の表の名前 */
export type TableName = keyof typeof TABLES;
export const TABLE_NAMES = Object.keys(TABLES) as TableName[];

/** Amplify が付けていて、D1 には要らない項目（知らない項目として報告しない） */
const AMPLIFY_FIELDS = new Set(["__typename", "owner", "_version", "_lastChangedAt", "_deleted"]);

/** createdAt がないときに代わりに使う日時の項目（前にあるものほど優先） */
const TIME_FALLBACKS = ["submittedAt", "answeredAt", "startedAt", "postedAt", "lastReportAt"];

/** 1つの値を、項目の型に合わせて D1 の値に直す。直せなければ例外（黙って壊れた値を入れないため） */
function convertValue(table: string, column: string, kind: ColumnKind, value: unknown): string | number | null {
  if (value === undefined || value === null) return null;
  const where = `${table}.${column}`;
  switch (kind) {
    case "text":
      if (typeof value === "string") return value;
      if (typeof value === "number") return String(value);
      throw new Error(`${where} が文字列ではありません`);
    case "int":
      if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
      if (typeof value === "string" && /^-?\d+$/.test(value)) return Number(value);
      throw new Error(`${where} が整数ではありません`);
    case "bool":
      if (typeof value === "boolean") return value ? 1 : 0;
      if (value === 0 || value === 1) return value;
      throw new Error(`${where} が真偽値ではありません`);
    case "json": {
      // 文字列なら、正しい JSON かを確かめてそのまま。配列・オブジェクトなら JSON の文字列にする
      if (typeof value === "string") {
        JSON.parse(value);
        return value;
      }
      return JSON.stringify(value);
    }
  }
}

/** 1つの表を直した結果 */
export type TableResult = { rows: Row[]; unknownFields: Record<string, number> };

/**
 * DynamoDB の1つの表の項目を、D1 の行に直す。
 *
 * @param table 表の名前（TABLES のキー）
 * @param items 書き出した項目
 * @returns 行と、D1 にない項目の名前ごとの数
 * @throws 必須の項目（id・userId など NOT NULL のもの）が欠けている・型が違うとき
 */
export function transformTable(table: TableName, items: DynamoItem[]): TableResult {
  const columns = TABLES[table] as Record<string, ColumnKind>;
  const unknownFields: Record<string, number> = {};
  const rows = items.map((item) => {
    for (const key of Object.keys(item)) {
      if (!(key in columns) && !AMPLIFY_FIELDS.has(key)) unknownFields[key] = (unknownFields[key] ?? 0) + 1;
    }
    const row: Row = {};
    for (const [column, kind] of Object.entries(columns)) row[column] = convertValue(table, column, kind, item[column]);

    // 日時の穴埋め
    if (row.createdAt === null) {
      const fallback = TIME_FALLBACKS.map((k) => item[k]).find((v) => typeof v === "string");
      row.createdAt = (fallback as string | undefined) ?? (typeof row.date === "string" ? `${row.date}T00:00:00.000Z` : null);
    }
    if (row.updatedAt === null) row.updatedAt = row.createdAt;

    // 学習日記の id をそろえる
    if (table === "StudyDiary" && typeof row.userId === "string" && typeof row.date === "string") {
      row.id = `${row.userId}#${row.date}`;
    }
    if (row.id === null) throw new Error(`${table} に id のない項目があります`);
    if (row.createdAt === null) throw new Error(`${table} の ${row.id} の日時が分かりません`);
    return row;
  });
  return { rows, unknownFields };
}

/** 利用者を直した結果 */
export type UserResult = { rows: Row[]; skipped: { reason: string; count: number }[] };

/**
 * Cognito の利用者を、Better Auth の user の表の行に直す（パスワードなし）。
 *
 * @param users Cognito の利用者
 * @returns 行と、移さなかった人の理由ごとの数（だれかは出さない）
 */
export function transformUsers(users: CognitoUser[]): UserResult {
  const skipped = new Map<string, number>();
  const skip = (reason: string) => skipped.set(reason, (skipped.get(reason) ?? 0) + 1);
  const seen = new Set<string>();
  const rows: Row[] = [];
  for (const u of users) {
    if (u.status === "UNCONFIRMED") {
      skip("メールアドレスの確認が済んでいない（UNCONFIRMED）");
      continue;
    }
    const email = u.email.trim().toLowerCase();
    if (!email) {
      skip("メールアドレスがない");
      continue;
    }
    // Better Auth の user はメールアドレスが UNIQUE。同じアドレスの人が2人いたら、あとの人は移さずに数える
    if (seen.has(email)) {
      skip("メールアドレスが重なっている");
      continue;
    }
    seen.add(email);
    rows.push({
      id: u.sub,
      name: "",
      email,
      // Cognito でログインできていた人（CONFIRMED）は、確認が済んでいる
      emailVerified: u.emailVerified || u.status === "CONFIRMED" ? 1 : 0,
      image: null,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      role: u.isAdmin ? "admin" : "user",
    });
    if (!u.enabled) skip("無効にされている（移すが、知らせる）");
  }
  return { rows, skipped: [...skipped].map(([reason, count]) => ({ reason, count })) };
}

/** SQL の値の書き方（文字列は ' を2つに重ねて囲む。数はそのまま。null は NULL） */
export function sqlLiteral(value: string | number | null): string {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return `'${value.replaceAll("'", "''")}'`;
}

/**
 * 行を INSERT の文にする。同じ id の行があれば置きかえる（やり直しても重ならないように）。
 *
 * @param table 表の名前（"user" のような予約語もあるので、"" で囲む）
 * @param row 1行
 */
export function insertSql(table: string, row: Row): string {
  const columns = Object.keys(row);
  return `INSERT OR REPLACE INTO "${table}" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${columns
    .map((c) => sqlLiteral(row[c]))
    .join(", ")});`;
}

/**
 * 文を、1回で送る大きさごとにまとめる（D1 に1回で送れる SQL の大きさには上限があるため）。
 *
 * @param statements SQL の文
 * @param maxBytes 1かたまりの大きさの上限（バイト）
 */
export function chunkStatements(statements: string[], maxBytes = 90_000): string[] {
  const chunks: string[] = [];
  let current: string[] = [];
  let size = 0;
  for (const s of statements) {
    const bytes = new TextEncoder().encode(s).length + 1;
    if (current.length > 0 && size + bytes > maxBytes) {
      chunks.push(current.join("\n"));
      current = [];
      size = 0;
    }
    current.push(s);
    size += bytes;
  }
  if (current.length > 0) chunks.push(current.join("\n"));
  return chunks;
}

/**
 * 利用者の行を入れる文。同じ id の人がいれば、メールアドレス・確認・admin かだけを書きかえる。
 *
 * user の表では INSERT OR REPLACE を使いません。REPLACE は「古い行を消してから足す」動きなので、
 * 消したときに account・session の行もいっしょに消え（on delete cascade）、もう移った人のパスワードの記録が消えてしまうためです。
 *
 * @param row transformUsers が作った1行
 */
export function upsertUserSql(row: Row): string {
  const columns = Object.keys(row);
  return `INSERT INTO "user" (${columns.map((c) => `"${c}"`).join(", ")}) VALUES (${columns
    .map((c) => sqlLiteral(row[c]))
    .join(", ")}) ON CONFLICT ("id") DO UPDATE SET "email" = excluded."email", "emailVerified" = excluded."emailVerified", "role" = excluded."role", "updatedAt" = excluded."updatedAt";`;
}
