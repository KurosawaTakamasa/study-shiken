/*
  ================================================================
  動画解説の対応表（src/content/lesson-movies.json）を作るスクリプト（docs/spec/26-lesson-movies.md）
  ================================================================
  使い方（apps/api で）：
    npm run content:build-lesson-movies -- <動画のフォルダ>

  動画のフォルダの形：
    <フォルダ>/<試験>/<問題ID>.mp4        … 動画
    <フォルダ>/<試験>/<問題ID>.log.json   … 動画を作ったときの記録。seconds（長さ・秒）と problems（見つかった問題点）を使う
    <試験> は fe・aif・clf・saa・dva・aib・gk・pyj・sc・joho1・bio・sme
  青山龍星の声の動画は、うしろに「-ryusei」を付けた、となりのフォルダに同じ形で置く（例：movies と movies-ryusei）。
  四国めたんの動画がある問題にだけ足し、ない間は、画面に声の切り替えが出ない。

  ■ 載せる動画・載せない動画
    載せるのは、mp4 と記録の両方があり、problems が空の動画だけです。記録がない動画は「作っている途中」、
    problems が空でない動画は「直しが要る」とみなします。
    前に載せた問題が今回のフォルダになくても、対応表からは消しません（動画を少しずつ作って足していくため）。
    ただし、作り直した動画の problems が空でなくなったときは、対応表に前の行が残るので、警告を出します。

  ■ 名前は推測できないものにする（セキュリティ）
    動画には正解が出るので、「clf/clf-0010.mp4」のような名前だと、問題 ID から URL を作って、解く前に開けてしまいます。
    そこで、暗号用の乱数 16バイト（32けたの16進数）を名前にします。
    いちど載せた問題の名前は変えません。変えると、出したばかりの URL が開けなくなり、R2 に古いファイルが残るためです。

  ■ R2 への送り方の例（このスクリプトは送らない。送るのは、開発者の確認をとってから）
    対応表の file が R2 での名前です。1本ずつ、対応表を読んで送ります（apps/api で。jq ＝ JSON を読む道具）。
      M=<動画のフォルダ>
      jq -r 'to_entries[] | .key as $e | .value | to_entries[] | ["", $e, .key, .value.file], (.value.ryusei // empty | ["-ryusei", $e, .key, .file]) | join(" ")' src/content/lesson-movies.json
      の出力を1行ずつ読み（1つめが空なら $M、-ryusei なら $M-ryusei のフォルダ）、次の命令で送る：
        npx wrangler r2 object put "study-shiken-movie/$file" --file "$M/$exam/$id.mp4" \
          --content-type video/mp4 --cache-control "public, max-age=86400" --remote < /dev/null
    ・cf ではなく wrangler を使うのは、cf の r2 objects put に Cache-Control を付ける指定がないためです（2026-12-28 に確かめた）。
    ・取っておく時間を1日にするのは、動画を直して同じ名前で送り直したときに、次の日には新しいものになるようにするためです。
    ・動画を先に送り、対応表を入れたアプリをあとで出します（逆にすると、開けない動画が画面に出るため）。
*/

import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { LESSON_MOVIE_EXAMS, type LessonMovieEntry, type LessonMovieTable } from "../../fe/shared/lesson-movie";

/** 対応表のファイル */
const OUT = join(import.meta.dirname, "../src/content/lesson-movies.json");

/** 推測できない名前を作る */
const newName = (exam: string) => `${exam}/${randomBytes(16).toString("hex")}.mp4`;

/**
 * 青山龍星の声の動画の行を作る。載せてよいかの決まりは、四国めたんと同じ（mp4 と記録があり、problems が空）。
 *
 * @param base 動画の場所（.mp4 を付ける前まで）
 * @param old 今の対応表の行。名前は変えない。今回のフォルダに動画がなければ、このまま残す
 */
function ryuseiOf(base: string, exam: string, old: LessonMovieEntry["ryusei"]): LessonMovieEntry["ryusei"] {
  if (!existsSync(`${base}.mp4`) || !existsSync(`${base}.log.json`)) return old;
  const log = JSON.parse(readFileSync(`${base}.log.json`, "utf8")) as { seconds?: unknown; problems?: unknown };
  const ok = Array.isArray(log.problems) && log.problems.length === 0 && typeof log.seconds === "number" && log.seconds > 0;
  return ok ? { file: old?.file ?? newName(exam), seconds: Math.round(log.seconds as number) } : old;
}

/** 作った結果：新しい対応表と、画面に出す報告 */
export type BuildResult = { table: LessonMovieTable; added: string[]; skipped: string[]; warnings: string[] };

/**
 * 動画のフォルダを読み、今の対応表に足した、新しい対応表を作る（ファイルには書かない）。
 *
 * @param dir 動画のフォルダ
 * @param current 今の対応表（書きかえない）
 * @returns 新しい対応表（試験は決まった順、問題は ID の順）と、足した・飛ばした問題
 */
export function buildLessonMovies(dir: string, current: LessonMovieTable): BuildResult {
  const table: LessonMovieTable = {};
  const added: string[] = [];
  const skipped: string[] = [];
  const warnings: string[] = [];

  for (const exam of LESSON_MOVIE_EXAMS) {
    const rows = { ...current[exam] };
    const folder = join(dir, exam);
    const ids = existsSync(folder)
      ? readdirSync(folder).flatMap((name) => /^([a-z0-9]+(?:-[a-z0-9]+)+)\.mp4$/.exec(name)?.[1] ?? [])
      : [];
    for (const id of ids) {
      const logFile = join(folder, `${id}.log.json`);
      if (!existsSync(logFile)) {
        skipped.push(`${exam}/${id}：記録（log.json）がない`);
        continue;
      }
      const log = JSON.parse(readFileSync(logFile, "utf8")) as { seconds?: unknown; problems?: unknown };
      // problems が空の配列と、はっきり書いてあるものだけを通す（項目がない・形が違うものは、確かめていないとみなす）
      const clean = Array.isArray(log.problems) && log.problems.length === 0;
      if (!clean || typeof log.seconds !== "number" || !(log.seconds > 0)) {
        skipped.push(`${exam}/${id}：${clean ? "長さ（seconds）がおかしい" : "problems が空でない"}`);
        if (Object.hasOwn(rows, id)) warnings.push(`${exam}/${id} は前に載せた動画です。外すなら、対応表から手で消してください`);
        continue;
      }
      const old = Object.hasOwn(rows, id) ? rows[id] : undefined;
      if (!old) added.push(`${exam}/${id}`);
      const ryusei = ryuseiOf(join(`${dir.replace(/\/+$/, "")}-ryusei`, exam, id), exam, old?.ryusei);
      rows[id] = { file: old?.file ?? newName(exam), seconds: Math.round(log.seconds), ...(ryusei && { ryusei }) };
    }
    const sorted = Object.entries(rows).sort(([a], [b]) => (a < b ? -1 : 1));
    if (sorted.length > 0) table[exam] = Object.fromEntries(sorted);
  }
  return { table, added, skipped, warnings };
}

/** コマンドとして動かしたとき：対応表を読み、作り直して書く */
function main() {
  const dir = process.argv[2];
  if (!dir || !existsSync(dir)) {
    console.error("使い方：npm run content:build-lesson-movies -- <動画のフォルダ>");
    process.exit(1);
  }
  const current = JSON.parse(readFileSync(OUT, "utf8")) as LessonMovieTable;
  const { table, added, skipped, warnings } = buildLessonMovies(dir, current);
  writeFileSync(OUT, `${JSON.stringify(table, null, 2)}\n`);
  for (const s of skipped) console.log(`飛ばした：${s}`);
  for (const w of warnings) console.warn(`注意：${w}`);
  const total = Object.values(table).reduce((n, rows) => n + Object.keys(rows).length, 0);
  console.log(`足した ${added.length}本・飛ばした ${skipped.length}本・対応表は全部で ${total}本`);
}

// テストから読み込んだときは動かさず、コマンドとして動かしたときだけ main を呼ぶ
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
