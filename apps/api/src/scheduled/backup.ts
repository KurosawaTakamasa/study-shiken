/*
  ================================================================
  週1回、D1 の中身を R2 に控えておく（Cloudflare 移行のあと。開発者の決定「週1回 R2 に控え」）
  ================================================================
  D1 にも Time Travel（30日前までの好きな時刻に戻せるしくみ）がありますが、それは「D1 が無事なとき」の戻し方です。
  まちがえて D1 を消した・Time Travel の期間を過ぎてから気づいた、というときのために、
  別の置き場所（R2 の study-shiken-backup。だれにも公開していない入れ物）に、週1回まるごと写しておきます。

  ■ 何を控えるか
    記録の16の表（lib の TABLE_NAMES と同じ）と、ログインの表のうち「user」（利用者）と「account」（パスワードのハッシュ）。
    session（ログインの印）・verification（確認コード）・rateLimit（回数の制限）は、すぐ古くなるもので、戻す必要がないので控えない。

  ■ 形
    d1/<日本の日付>.json.gz … { createdAt, tables: { 表の名前: [行, …] } } を gzip（圧縮）したもの。
    戻すときは scripts/migrate/restore-backup.ts を使う。

  ■ どれだけ残すか
    35日より古い控えは、ここで消す（プライバシーポリシーの「バックアップは最大35日で消去」に合わせる）。
    週1回なので、いつも5つほどが残る。
*/

import { TABLE_NAMES } from "../../scripts/migrate/lib/transform";
import { jstDate } from "../../../fe/shared/date";

/**
 * 控える表（記録の16の表と、利用者・パスワードの表）。
 * Cloudflare に移ったあとで足した表（TABLE_NAMES は AWS から移す表の一覧なので、そこには入らない）も、ここに足す
 * （2026-12-14：共通テストの記録 KyotsuRecord・試験ごとの受験日 ExamDate）。
 * アイコンの画像は R2 に置くので、ここ（D1 の控え）には入らない（なくなっても選び直せばすむ）。
 */
export const BACKUP_TABLES: string[] = ["user", "account", ...TABLE_NAMES, "KyotsuRecord", "ExamDate"];

/** 控えを残す日数（プライバシーポリシーの「最大35日」） */
export const BACKUP_KEEP_DAYS = 35;

/** 控えのファイルの名前の頭 */
const PREFIX = "d1/";

/** 控えの中身 */
export type BackupFile = { createdAt: string; tables: Record<string, Record<string, unknown>[]> };

/**
 * D1 の表をすべて読み、gzip した控えを R2 に書く。古い控えは消す。
 *
 * @param db D1
 * @param bucket 控えを置く R2 の入れ物
 * @param now 今の時刻（テストで変える）
 * @returns 書いたファイルの名前・表ごとの行の数・消した古い控えの名前
 */
export async function backupD1(
  db: D1Database,
  bucket: R2Bucket,
  now: Date = new Date(),
): Promise<{ key: string; counts: Record<string, number>; deleted: string[] }> {
  const file: BackupFile = { createdAt: now.toISOString(), tables: {} };
  const counts: Record<string, number> = {};
  for (const table of BACKUP_TABLES) {
    // 表の名前は上の決まった一覧からだけ入れる（外から来た値を SQL に入れない）
    const { results } = await db.prepare(`SELECT * FROM "${table}"`).all<Record<string, unknown>>();
    file.tables[table] = results;
    counts[table] = results.length;
  }

  // JSON にして gzip で縮める（CompressionStream ＝ ブラウザ・Workers に備わっている圧縮のしくみ）
  const gz = new Response(new Blob([JSON.stringify(file)]).stream().pipeThrough(new CompressionStream("gzip")));
  const key = `${PREFIX}${jstDate(now)}.json.gz`;
  await bucket.put(key, await gz.arrayBuffer(), {
    httpMetadata: { contentType: "application/json", contentEncoding: "gzip" },
  });

  // 古い控えを消す。名前に日付が入っているので、名前で比べる（"YYYY-MM-DD" は文字の順＝日付の順）
  const limit = jstDate(new Date(now.getTime() - BACKUP_KEEP_DAYS * 24 * 60 * 60 * 1000));
  const deleted: string[] = [];
  let cursor: string | undefined;
  do {
    const list = await bucket.list({ prefix: PREFIX, cursor });
    for (const obj of list.objects) {
      const date = obj.key.slice(PREFIX.length, PREFIX.length + 10);
      if (date < limit) deleted.push(obj.key);
    }
    cursor = list.truncated ? list.cursor : undefined;
  } while (cursor);
  if (deleted.length > 0) await bucket.delete(deleted);

  return { key, counts, deleted };
}
