/*
  ================================================================
  動画解説の型と、対応表の引き方（docs/spec/26-lesson-movies.md）
  ================================================================
  採点のあとに見せる動画（mp4。1本2分前後）の、すべての試験で共通の決まりです。
  ここにあるのは型と純粋な関数（同じ入力なら必ず同じ結果を返し、ファイルや画面に触れない関数）だけなので、
  画面の部品・API・テストのどこから読んでもかまいません。

  ■ 対応表そのもの（どの問題に、どの動画があるか）は、ここには置きません（セキュリティ）
    動画では正解を説明しています。対応表がブラウザに届くと、解く前に動画を開いて正解を知ることができてしまいます。
    対応表は apps/api/src/content/lesson-movies.json にあり、サーバー側だけが
    apps/api/src/lib/lesson-movies.ts から読みます（CLAUDE.md の「絶対に守るルール」1）。
*/

/** 動画を用意する試験。値は、対応表と、動画のフォルダの名前（<フォルダ>/<試験>/<問題ID>.mp4）に使う */
export const LESSON_MOVIE_EXAMS = ["fe", "aif", "clf", "saa", "dva", "aib", "gk", "pyj", "sc", "joho1", "bio", "sme"] as const;
export type LessonMovieExam = (typeof LESSON_MOVIE_EXAMS)[number];

/**
 * 動画の声。同じ台本から、声ごとに1本ずつ動画を作ってある。
 * name は VOICEVOX の利用規約で必ず出すことになっている名前、label は切り替えのボタンに出す短い名前。
 * 並び順はボタンの並び順で、先頭（metan）が、何も選んでいないときの声になる。
 */
export const LESSON_VOICES = [
  { id: "metan", name: "四国めたん", label: "めたん" },
  { id: "ryusei", name: "青山龍星", label: "青山" },
] as const;
export type LessonVoice = (typeof LESSON_VOICES)[number]["id"];

/** 選んだ声を覚えておく場所（localStorage ＝ ブラウザの中の小さな保存場所）の名前。診断士の study.html も同じ名前を使う */
export const LESSON_VOICE_KEY = "lesson-voice";

/** 1つの声の動画 */
export type LessonMovieFile = {
  /** 動画の URL（例："https://movie.study-shiken.com/clf/<推測できない名前>.mp4"） */
  src: string;
  /** 長さ（秒）。話す速さが声でちがうので、声ごとに持つ */
  seconds: number;
};

/** 画面に渡す動画の情報（採点したあとの応答にだけ入れる）。四国めたんは必ずあり、青山龍星は、できている問題にだけ付く */
export type LessonMovie = LessonMovieFile & { ryusei?: LessonMovieFile };

/** 対応表の1行。file は R2 の中での名前（例："clf/<32けたの英数字>.mp4"） */
export type LessonMovieEntry = { file: string; seconds: number; ryusei?: { file: string; seconds: number } };

/** 対応表：試験 → 問題 ID → 動画。試験で分けるのは、試験どうしで ID が重なっても取り違えないため */
export type LessonMovieTable = Partial<Record<LessonMovieExam, Record<string, LessonMovieEntry>>>;

/**
 * 対応表から、1問の動画を探す。
 *
 * @param table 対応表
 * @param origin 動画の配信元（例："https://movie.study-shiken.com"。最後に / を付けない）
 * @param exam 試験
 * @param questionId 問題 ID
 * @returns 動画の情報。動画のない問題なら undefined
 */
export function findLessonMovie(
  table: LessonMovieTable,
  origin: string,
  exam: LessonMovieExam,
  questionId: string,
): LessonMovie | undefined {
  const ofExam = table[exam];
  // hasOwn ＝ その対応表に自分で書いた項目か。"__proto__" など、オブジェクトがもともと持つものを動画とまちがえないため
  if (!ofExam || !Object.hasOwn(ofExam, questionId)) return undefined;
  const { file, seconds, ryusei } = ofExam[questionId];
  return {
    src: `${origin}/${file}`,
    seconds,
    ...(ryusei && { ryusei: { src: `${origin}/${ryusei.file}`, seconds: ryusei.seconds } }),
  };
}

/**
 * 見出しに出す「約〇分」の数字。1分に満たない動画も「約1分」とする。
 *
 * @param seconds 長さ（秒）
 */
export function movieMinutes(seconds: number): number {
  return Math.max(1, Math.round(seconds / 60));
}
