/*
  ================================================================
  AWS 認定（クラウドプラクティショナー CLF・ソリューションアーキテクト アソシエイト SAA）の操作
  （Cloudflare 移行の CF-5）
  ================================================================
  今の Lambda（apps/fe/amplify/functions/cert-〇〇/handler.ts。AWS-7 で作ったもの）の8つを、
  D1（SQL のデータベース）に書き直したものです。返す形は、今の Lambda と同じにしています
  （AWSJSON の項目は、文字列ではなく JSON の値のまま返します）。

  操作（POST /v1/<操作の名前>。どれもログインが必要）：
    startCertSession  … 解答セッションを作り、その回の問題文だけを返す        ← Lambda cert-start-session
    saveCertSession   … 解答中のセッションを途中保存する（本人のものだけ）      ← Lambda cert-save-session
    submitCertAttempt … 採点して結果を保存し、正解・解説を返す（本人のものだけ）← Lambda cert-submit-attempt
    getCertResume     … 「続きから再開」。その回の、本人の解答中のセッション     ← Lambda cert-get-resume
    listCertInProgress … 本人の、その試験の解いている途中の回の一覧（数だけを返す。2026-12-06）
    getCertReview     … 過去の受験の見直し（本人の受験だけ）                    ← Lambda cert-get-review
    getCertSingle     … 1問ずつのモードの問題を選ぶ（問題文だけ）               ← Lambda cert-get-single
    submitCertSingle  … 1問ずつのモードの採点（記録を残し、正解・解説を返す）   ← Lambda cert-submit-single
    getCertMyStats    … マイページの成績（受験の履歴・分野別・1問ずつの記録）   ← Lambda cert-get-my-stats

  どの操作も、引数に試験の ID（exam："clf" | "saa" | "aib" | "sc" | "gk" | "pyj" | "dva"）を受け取り、lib/cert.ts の requireExam で確かめます。
  問題・正解・解説は DB ではなく Worker に同梱したファイル（src/content/clf-pool.json・saa-pool.json・aib-pool.json・sc-pool.json・gk-pool.json・pyj-pool.json・dva-pool.json）から読みます。
  解答の記号は試験ごとに違う（AWS は A〜E、情報処理安全確保支援士 sc は ア〜エ）ので、parseAnswerMap には試験の設定の labels を渡します。

  ■ 今の Lambda との違い
    - saveCertSession・submitCertAttempt も exam を受け取ります（今の Lambda はセッションの ID だけ）。
      セッションに保存してある試験と違えば「セッションが見つかりません」（404）にします。
      SAA のサイトから CLF のセッションを提出する、といった取り違えを、サーバーで止めるためです。
      （この2つを呼ぶ画面はまだないので、今の画面との互換の心配はありません）
    - エラーは HTTP の状態番号で分けます（入力の誤り 400、見つからない 404、提出済み・時間切れ 409）。文言は今と同じです。
    - saveCertSession の answers を省いたときは 400（「解答の指定が正しくありません」）。今は AppSync が必須の引数として
      断っていたものを、この操作で断ります（省いたまま保存すると、途中の解答が空で上書きされてしまうため）。

  ■ 正解・解説を先に送らない（CLAUDE.md の「絶対に守るルール」1）
    startCertSession・getCertResume・getCertSingle は、問題文だけ（lib/cert.ts の toPublicQuestion）を返します。
    正解（answer）・解説（explanation・expl・choiceNotes）を返すのは、採点した submitCertAttempt・submitCertSingle と、
    本人の受験の見直し getCertReview だけです。

  ■ だれの記録かは、ログインの印だけで決める（ルール2）
    本人の ID は userIdOf(c)（lib/auth.ts）からだけ取り出し、本文の userId などは使いません。
    記録を読むときも書くときも、SQL の WHERE に「userId = 本人」を必ず付けます。
    他人のセッション・受験の id を渡されたときは、「ない」ときと同じ答え（404 や null）にします。
    「他人のものです」と答え分けると、その id の記録が存在することが分かってしまうためです。

  ■ 試験の取り違えを防ぐ
    回・問題は、受け取った試験のファイルの中だけから探します（CLF の操作に SAA の回の ID を渡しても「見つからない」）。
    記録も WHERE exam = ? で試験ごとに絞るので、CLF のマイページに SAA の記録が混ざることはありません。

  ■ 引数の JSON の項目（answers・answer）
    今の AppSync では JSON の文字列で受けていましたが、この API では JSON の値（オブジェクト・配列）のまま受け取ります。
    文字列で届いても受け付けます（packages/cert-core の parseAnswerMap が、文字列なら JSON として読んでから確かめる）。
    形の確かめは今と同じ parseAnswerMap で、サーバー側で必ず行います（API は画面を通さずにも呼べるため）。

  SQL には値をつなげて書かず、すべて「?」と bind で渡します（lib/db.ts の説明。SQL インジェクションを防ぐため）。
*/

import { getExamSpec, type ExamId } from "@study-shiken/cert-core/exam-spec";
import { chosenText, gradeSet, parseAnswerMap } from "@study-shiken/cert-core/grading";
import { summarizeMyStats, summarizeSingleStats } from "@study-shiken/cert-core/my-stats";
import { canSave, decideSubmission, durationSec } from "@study-shiken/cert-core/session";
import { storedMode, type CertSet } from "@study-shiken/cert-core/sets";
import { countByDomain, parseAppliedOnly, parseDomainList, parseOrder, parseShuffle, pickSingle, SINGLE_BATCH } from "@study-shiken/cert-core/single";
import { Hono } from "hono";

import { jstDate } from "../../../fe/shared/date";
import { displayStreak } from "../../../fe/shared/streak";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import {
  allCertQuestions,
  certQuestionsOf,
  getCertQuestion,
  getCertSet,
  getOwnCertSession,
  listOwnCertAttempts,
  listOwnCertHistory,
  requireExam,
  shapeOf,
  toPublicQuestion,
  type CertSessionItem,
} from "../lib/cert";
import { insertRow, nowIso, parseJson, toBool, toSql } from "../lib/db";
import { ApiError } from "../lib/errors";
import { listCertInProgress } from "../lib/in-progress";
import { withLessonMovie, withLessonMovies } from "../lib/lesson-movies";
import { readBody } from "../lib/request";
import { readStreak, recordStudyDaySafely } from "../lib/streak";

export const certRoutes = new Hono<AppEnv>();

/** 「ない」と「他人のもの」・「別の試験のもの」に同じ答えを返すための文言（ファイル先頭の「だれの記録かは…」） */
const SESSION_NOT_FOUND = "セッションが見つかりません";

/**
 * その試験の回を探す。なければ 404 で断る。
 *
 * @param exam 試験の ID（requireExam で確かめたもの）
 * @param setId 回の ID（画面から届いた値、またはセッションに保存してある値）
 * @returns 見つかった回
 * @throws ApiError(404) その試験の回の中にない（別の試験の回の ID も、ここで断られる）
 */
function requireSet(exam: ExamId, setId: unknown): CertSet {
  const set = getCertSet(exam, setId);
  if (!set) throw new ApiError(404, "回が見つかりません");
  return set;
}

/**
 * 本人の、その試験のセッションを読む。ない・他人のもの・別の試験のものは、どれも 404 にする。
 *
 * lib/cert.ts の getOwnCertSession が WHERE userId = 本人 で読むので、他人のものは「ない」になります。
 * そのうえで、保存してある試験の ID と、受け取った試験の ID が同じかを確かめます
 * （CLF のセッションを SAA の操作として保存・提出させないため。答えは「ない」と同じにする）。
 *
 * @param db D1 のデータベース
 * @param sessionId セッションの ID（画面から届いた値）
 * @param userId 本人の ID（ログインの印から取り出したもの）
 * @param exam 受け取った試験の ID
 * @returns 本人の、その試験のセッション
 * @throws ApiError(404) 見つからない
 */
async function requireOwnSession(
  db: D1Database,
  sessionId: unknown,
  userId: string,
  exam: ExamId,
): Promise<CertSessionItem> {
  const session = await getOwnCertSession(db, sessionId, userId);
  if (!session || session.exam !== exam) throw new ApiError(404, SESSION_NOT_FOUND);
  return session;
}

// ---------------------------------------------------------------
// startCertSession：解答セッションを作り、その回の問題文だけを返す
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam, setId }
 * 返す値：{ sessionId, exam, set: { id, mode, domain, number, title }, startedAt, minutes, deadline, questions }
 *        questions は問題文・コード・選択肢・正解の数だけ（正解・解説は入れない）
 *
 * ■ 時刻はサーバーで決める
 *   開始の時刻と終了の時刻（deadline）は、画面から受け取らず、サーバーの時刻で決めます。
 *   画面から受け取ると、利用者が終了の時刻を好きなだけ先に延ばせてしまうためです。
 *   時間（分）も、回のデータ（CLF 90分・SAA 130分。packages/cert-core の試験の設定から作ったもの）を使います。
 *
 * ■ どの回でも解ける
 *   ログインしている人は、すべての回を解けます（ゲストの範囲の決まりは、ログインしない人だけのもの。
 *   ゲストは各サイトのサーバーアクションで解き、結果は保存しない）。
 *
 * ■ id は crypto.randomUUID()
 *   推測されにくいランダムな ID（UUID ＝ 世界でほぼ重ならない 128 ビットの値）です。
 *   連番にすると、他人のセッションの id を当てやすくなるためです（当てても読めないようにはしていますが、二重の用心）。
 */
certRoutes.post("/startCertSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  const set = requireSet(exam, body.setId);

  const now = new Date();
  const startedAt = nowIso(now);
  const deadline = set.minutes === null ? null : nowIso(new Date(now.getTime() + set.minutes * 60_000));
  const session = {
    id: crypto.randomUUID(),
    exam,
    userId,
    setId: set.id,
    startedAt,
    minutes: set.minutes,
    deadline,
    answers: {},
    status: "in_progress",
  };
  /*
    insertRow（where なし）は、ふつうの INSERT です。id は PRIMARY KEY（重なりを許さない項目）なので、
    万一 id が重なっても上書きはされず、エラーになります（今の attribute_not_exists(id) と同じ守り）。
  */
  await insertRow(c.env.DB, "CertSession", session, startedAt).run();

  return c.json({
    sessionId: session.id,
    exam,
    set: { id: set.id, mode: set.mode, domain: set.domain, number: set.number, title: set.title },
    startedAt,
    minutes: set.minutes,
    deadline,
    // 画面に送るのは問題文・コード・選択肢・正解の数だけ（toPublicQuestion が正解・解説を取り除く）
    questions: certQuestionsOf(exam, set).map(toPublicQuestion),
  });
});

// ---------------------------------------------------------------
// saveCertSession：解答中のセッションを途中保存する（本人のものだけ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam, sessionId, answers }（answers は { 問題ID: ["A"] } の形）
 * 返す値：{ savedAt }（保存した時刻）
 *
 * 画面は解答を選ぶたびに（少し間をおいて）これを呼びます。時間切れの自動提出が締め切りに間に合わなかったときでも、
 * ここで保存してあった解答で採点できるようにするためです（packages/cert-core/src/session.ts の decideSubmission）。
 * 締め切り（終了時刻＋猶予30秒）を過ぎたら、保存を断ります（409）。
 */
certRoutes.post("/saveCertSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  const session = await requireOwnSession(c.env.DB, body.sessionId, userId, exam);

  const now = new Date();
  const cannotSave = "このセッションは保存できません（提出済みか、時間切れです）";
  if (!canSave(session.status, session.deadline, now)) throw new ApiError(409, cannotSave);
  const set = requireSet(exam, session.setId);

  /*
    解答（answers）は省けません（今の AppSync でも必須の引数でした）。
    省いたまま parseAnswerMap に渡すと「何も選んでいない」（{}）になり、
    それまで途中保存してあった解答を空で上書きしてしまうため、ここで 400 で断ります。
  */
  if (body.answers === null || body.answers === undefined) {
    throw new ApiError(400, "解答の指定が正しくありません");
  }
  // 解答の形を、出題した問題と選択肢の数に照らして確かめる（出題していない問題の解答・形の違う値は捨てる）
  const answers = parseAnswerMap(body.answers, shapeOf(certQuestionsOf(exam, set)), getExamSpec(exam).labels);

  /*
    WHERE に「本人のもので、まだ解答中」を付けて書き換えます（今の UpdateCommand の ConditionExpression と同じ考え）。
    上で読んでから、ここで書くまでの間に、別のタブから提出されていた場合に、
    提出済みのセッションを書き換えないためです。条件に合わなければ1行も変わらない（meta.changes が 0）ので、断ります。
  */
  const savedAt = nowIso(now);
  const res = await c.env.DB.prepare(
    `UPDATE CertSession SET answers = ?, updatedAt = ?
     WHERE id = ? AND userId = ? AND exam = ? AND status = 'in_progress'`,
  )
    .bind(toSql(answers), savedAt, session.id, userId, exam)
    .run();
  if (res.meta.changes !== 1) throw new ApiError(409, cannotSave);

  return c.json({ savedAt });
});

// ---------------------------------------------------------------
// submitCertAttempt：採点して結果を保存し、正解・解説を返す（本人のものだけ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam, sessionId, answers? }（answers を省略したら、途中保存の解答で採点する）
 * 返す値：{ attemptId, exam, late, setId, title, mode, durationSec, correct, total, rate, passed, byDomain, items }
 *        items は問題ごとの正誤・あなたの解答・正解・解説
 *
 * 採点は packages/cert-core の gradeSet に試験の設定（ExamSpec）を渡して行います（分野の数・合格の目安が試験ごとに違うため）。
 *
 * ■ どの問題を採点するか
 *   画面から問題の ID の一覧は受け取らず、セッションに保存した回の ID から決めます。
 *   受け取ってしまうと、好きな問題の正解を聞き出せてしまうためです。
 *
 * ■ 締め切り（decideSubmission）
 *   締め切り（終了時刻＋猶予30秒）までに届いた → 送られた解答で採点する
 *   過ぎてから届いた → 拒否はせず、送られた解答は使わずに、保存済みの解答で採点する（時間切れのあとに書き換えさせない）
 *   すでに提出済み → 409 で断る（2回目の提出）
 *
 * ■ 保存は「全部まとめて」行う（D1 の batch ＝ 1つのトランザクション）
 *   受験の結果（CertAttempt）・問題ごとの記録（CertAnswerHistory）・セッションを「提出済み」にする書き換えを、
 *   1つの batch で実行します。途中で失敗したら全部取り消されるので、「提出済みなのに結果がない」状態になりません。
 *   トランザクション ＝ いくつかの書き込みを「全部成功するか、全部やめるか」のどちらかにするしくみ。
 *
 *   さらに、同時に2回提出された場合（2つのタブ・ボタンの連打）に備えて、どの文にも条件を付けます。
 *     1. CertAttempt … 「このセッションが本人の・この試験のもので、まだ解答中なら」足す
 *     2. CertAnswerHistory … 「1. の CertAttempt が足されていれば」足す
 *     3. CertSession … 「まだ解答中なら」提出済みにする
 *   batch の中の文は順に、ほかの書き込みと混ざらずに実行されます。先に提出した方が 3. で「提出済み」にすると、
 *   あとの方は 1.〜3. のどれも条件に合わず、何も足されません（meta.changes が 0）。それを見て 409 で断ります。
 *   （今の DynamoDB の TransactWrite ＋ ConditionExpression の置きかえ。lib/db.ts の insertRow の説明）
 *
 * ■ 連続学習日数
 *   保存が成功したあとに、UserStats の連続学習日数を更新します（試験をまたいで1つ。lib/streak.ts）。
 *   batch に入れないのは、連続日数の更新に失敗しても、提出そのものは成功にしたいからです
 *   （連続日数はおまけの表示で、本体は受験の結果のため）。
 */
certRoutes.post("/submitCertAttempt", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  const now = new Date();

  const session = await requireOwnSession(c.env.DB, body.sessionId, userId, exam);
  const set = requireSet(exam, session.setId);

  const questions = certQuestionsOf(exam, set);
  const shape = shapeOf(questions);
  // 試験の記号（AWS は A〜E、SC は ア〜エ）。それ以外の記号が届いたら、未解答として捨てる（2026-12-05）
  const labels = getExamSpec(exam).labels;
  // 送られてきた解答も、途中保存の解答も、形を確かめてから使う（DB の値も、古い形が残っているかもしれないため）
  const sent = body.answers === null || body.answers === undefined ? undefined : parseAnswerMap(body.answers, shape, labels);
  const decision = decideSubmission(
    { status: session.status, deadline: session.deadline, answers: parseAnswerMap(session.answers, shape, labels) },
    sent,
    now,
  );
  const alreadySubmitted = "このセッションは提出済みです";
  if (!decision.ok) throw new ApiError(409, alreadySubmitted);

  // ここで初めて正解・解説を使う（採点のため。返すのは採点のあと）
  // 動画解説の情報も、ここで初めて足す（lib/lesson-movies.ts）
  const result = withLessonMovies(exam, gradeSet(getExamSpec(exam), questions, decision.answers));
  // 表に残す分野別の成績は、正答率（rate）を除いた3つ（正答率は読むときに計算し直せるため。今の Lambda と同じ）
  const byDomain = result.byDomain.map(({ domain, correct, total }) => ({ domain, correct, total }));
  const spent = durationSec(session.startedAt, session.minutes, now);

  const attemptId = crypto.randomUUID();
  const at = nowIso(now);
  const db = c.env.DB;

  /*
    batch の文に付ける条件。EXISTS (SELECT 1 FROM … WHERE …) ＝ 「WHERE に合う行が1行でもあれば真」という SQL の書き方。
    上で読んだ session を信じるのではなく、batch を実行するその時点の表を見て決めるので、
    読んでから書くまでの間に別の提出が済んでいても、ここで止まります。
    attemptId は、この呼び出しで作ったばかりの UUID なので、「その CertAttempt がある」＝「1. で足された」と言えます。
  */
  const stillInProgress =
    "EXISTS (SELECT 1 FROM CertSession WHERE id = ? AND userId = ? AND exam = ? AND status = 'in_progress')";
  const attemptAdded = "EXISTS (SELECT 1 FROM CertAttempt WHERE id = ?)";

  const results = await db.batch([
    // 1. 受験の結果。セッションがまだ解答中のときだけ足す
    insertRow(
      db,
      "CertAttempt",
      {
        id: attemptId,
        exam,
        userId,
        setId: set.id,
        // 表の mode には 'mock'・'practice' しか入らない（CHECK）ので、応用問題の回は 'practice' で書く（cert-core の storedMode の説明）
        mode: storedMode(set.mode),
        correctCount: result.correct,
        total: result.total,
        rate: result.rate,
        durationSec: spent,
        byDomain,
        late: decision.late,
        submittedAt: at,
      },
      at,
      stillInProgress,
      [session.id, userId, exam],
    ),
    // 2. 問題ごとの記録。1. の CertAttempt が足されたときだけ足す（見直し・1問ずつの出す順番・マイページで使う）
    ...result.items.map((item) =>
      insertRow(
        db,
        "CertAnswerHistory",
        {
          id: crypto.randomUUID(),
          exam,
          userId,
          questionId: item.id,
          attemptId,
          mode: set.mode,
          chosen: chosenText(item.selected), // 選んでいなければ NULL
          correct: item.correct,
          answeredAt: at,
        },
        at,
        attemptAdded,
        [attemptId],
      ),
    ),
    // 3. セッションを「提出済み」にする。まだ解答中のときだけ（2回目の提出は、ここでも何も変わらない）
    db
      .prepare(
        `UPDATE CertSession SET status = 'submitted', answers = ?, updatedAt = ?
         WHERE id = ? AND userId = ? AND exam = ? AND status = 'in_progress'`,
      )
      .bind(toSql(decision.answers), at, session.id, userId, exam),
  ]);

  // 1. で何も足されなかった ＝ 読んだあとに、別の提出が先に済ませていた
  if (results[0].meta.changes !== 1) throw new ApiError(409, alreadySubmitted);

  // 今日学習したことを記録する（連続学習日数。上の保存が成功したときだけここまで来る）
  await recordStudyDaySafely(db, userId, now);

  return c.json({
    attemptId,
    exam,
    late: decision.late,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    durationSec: spent,
    correct: result.correct,
    total: result.total,
    rate: result.rate,
    passed: result.passed,
    byDomain: result.byDomain,
    items: result.items,
  });
});

// ---------------------------------------------------------------
// getCertResume：「続きから再開」
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam, setId }
 * 返す値：{ sessionId, startedAt, minutes, deadline, answers, questions }（いちばん新しく始めたもの）か null
 *
 * ■ 再開できるセッション
 *   「解答中（in_progress）」で、締め切り（終了時刻＋猶予30秒）を過ぎていないものだけです。
 *   締め切りを過ぎたセッションを再開させると、時間を延ばせてしまうためです（時間なしの練習には締め切りがない）。
 *   締め切りの判定は cert-core の canSave（途中保存と同じ決まり）に任せるので、SQL では状態までを絞ります。
 *
 * ■ 正解は返さない
 *   返す問題は問題文だけです（toPublicQuestion。CLAUDE.md のルール1）。
 */
certRoutes.post("/getCertResume", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  const set = requireSet(exam, body.setId);

  // 本人の、この試験・この回の、解答中のセッション（ORDER BY startedAt DESC ＝ 始めた時刻の新しい順）
  const { results } = await c.env.DB.prepare(
    `SELECT id, startedAt, minutes, deadline, answers, status FROM CertSession
     WHERE userId = ? AND exam = ? AND setId = ? AND status = 'in_progress'
     ORDER BY startedAt DESC`,
  )
    .bind(userId, exam, set.id)
    .all<{ id: string; startedAt: string; minutes: number | null; deadline: string | null; answers: string; status: "in_progress" }>();

  const now = new Date();
  const latest = results.find((s) => canSave(s.status, s.deadline ?? null, now));
  if (!latest) return c.json(null);

  const questions = certQuestionsOf(exam, set);
  return c.json({
    sessionId: latest.id,
    startedAt: latest.startedAt,
    minutes: latest.minutes ?? null,
    deadline: latest.deadline ?? null,
    // 保存してある解答も、形を確かめてから返す
    answers: parseAnswerMap(parseJson(latest.answers), shapeOf(questions), getExamSpec(exam).labels),
    questions: questions.map(toPublicQuestion),
  });
});

// ---------------------------------------------------------------
// listCertInProgress：本人の、その試験の解いている途中の回の一覧
// ---------------------------------------------------------------

/**
 * ホームの「あなたの欄」の「続きから」と、マイページの「解いている途中」に使います（2026-12-06）。
 * 前は画面が「次の模擬試験」1回だけに getCertResume を聞いていたので、ほかの回の途中は出せませんでした。
 *
 * 受け取る値：{ exam }（"clf"・"saa"・"aib"・"sc"・"gk"・"pyj"・"dva"）
 * 返す値：InProgressItem の配列（apps/fe/shared/in-progress.ts。最後に触った日時の新しい順）
 *         選んだ答えの中身・正解・解説は返さず、答えた数と全部の数だけ（lib/in-progress.ts の説明）
 *
 * 4つの試験のセッションは同じ表にあるので、受け取った試験の行だけを読みます（WHERE exam = ?）。
 */
certRoutes.post("/listCertInProgress", async (c) => {
  const userId = userIdOf(c); // ゲストはここで 401
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  return c.json(await listCertInProgress(c.env.DB, userId, exam));
});

// ---------------------------------------------------------------
// getCertReview：過去の受験の見直し（本人の受験だけ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam, attemptId }
 * 返す値：{ attemptId, exam, setId, title, mode, submittedAt, durationSec, late, questions,
 *          correct, total, rate, passed, byDomain, items }
 *
 * ■ 本人の、その試験の受験だけ
 *   WHERE id = ? AND userId = 本人 AND exam = ? で読みます。ほかの人の受験の ID や、別の試験の受験の ID を送られても
 *   「受験が見つかりません」（404）とし、あるかどうかも分からないようにします
 *   （SAA のサイトで CLF の受験を開けてしまうと、画面の分野の名前と記録が合わなくなるため）。
 *
 * ■ 今の正解で採点し直す
 *   問題ごとの「あなたの解答」は記録（CertAnswerHistory）から読み、正誤は今の正解で付け直します
 *   （AWS AI の getAifReview と同じ。問題の正解を直したあとは、提出したときの正答率と違って見えることがある）。
 */
certRoutes.post("/getCertReview", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  if (typeof body.attemptId !== "string") throw new ApiError(404, "受験が見つかりません");

  const attempt = await c.env.DB.prepare(
    "SELECT id, setId, durationSec, submittedAt, late FROM CertAttempt WHERE id = ? AND userId = ? AND exam = ?",
  )
    .bind(body.attemptId, userId, exam)
    .first<{ id: string; setId: string; durationSec: number; submittedAt: string; late: number | null }>();
  if (!attempt) throw new ApiError(404, "受験が見つかりません");
  const set = requireSet(exam, attempt.setId);

  // その受験の、問題ごとの記録（「あなたの解答」）。念のため本人の記録だけを使う（二重の用心）
  const { results } = await c.env.DB.prepare(
    "SELECT questionId, chosen FROM CertAnswerHistory WHERE attemptId = ? AND userId = ?",
  )
    .bind(attempt.id, userId)
    .all<{ questionId: string; chosen: string | null }>();
  const chosen: Record<string, string[]> = {};
  for (const h of results) {
    if (typeof h.chosen === "string") chosen[h.questionId] = h.chosen.split(",");
  }

  const questions = certQuestionsOf(exam, set);
  const answers = parseAnswerMap(chosen, shapeOf(questions), getExamSpec(exam).labels);
  return c.json({
    attemptId: attempt.id,
    exam,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    submittedAt: attempt.submittedAt,
    durationSec: attempt.durationSec,
    late: toBool(attempt.late) ?? false,
    questions: questions.map(toPublicQuestion),
    ...withLessonMovies(exam, gradeSet(getExamSpec(exam), questions, answers)),
  });
});

// ---------------------------------------------------------------
// getCertSingle：1問ずつのモードの問題を選ぶ（問題文だけ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam, domains?, order?, shuffle?, applied? }
 *   domains … 分野の一覧（例 [1, 3]）。省略したらすべての分野
 *   order … 出し方。recommended（未解答 → 間違えた → 正解した）・random・unanswered（未解答だけ）・wrong（間違えた問題だけ）。
 *           省略したらおすすめ順
 *   shuffle … 未解答の問題をランダムにするか（true・false。2026-12-06）。省略したら順番どおり。
 *             おすすめ順・未解答だけのときだけ使い、ほかの出し方では使わない（pickSingle の中で決める）
 *   applied … 応用問題（本番レベルの長文の事例問題）だけにするか（true・false。2026-12-09）。省略したらすべての問題。
 *             応用問題のない試験に true が届いたら断る。true のときは、counts・domainCounts も応用問題だけの数になる
 * 返す値：{ counts, domainCounts, questions }
 *   counts … 範囲の問題の数の内訳（まだ解いていない・前に間違えた・前に正解した）
 *   domainCounts … 分野ごとの問題の数（画面のチェックの枠の横に出す）
 *   questions … 出す問題（最大10問。問題文だけ）
 *
 * 分野の一覧・出し方は、packages/cert-core の parseDomainList・parseOrder が1つずつ確かめます
 * （画面から届く値は書き換えられるので、サーバー側で必ず確かめる。CLAUDE.md の「絶対に守るルール」2）。
 * 出す順番は cert-core の pickSingle（純粋な関数。単体テストあり）が決めます。
 * 解いた記録は、その試験の分だけを読みます（lib/cert.ts の listOwnCertHistory。exam で絞る）。
 * 正解・解説は返しません（採点は submitCertSingle。CLAUDE.md のルール1）。
 */
certRoutes.post("/getCertSingle", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  const spec = getExamSpec(exam);

  // 分野の一覧。省略ならすべて。空・知らない番号・長すぎる一覧は断る
  const rawList = body.domains;
  const omitted = rawList === null || rawList === undefined;
  const domains = omitted ? null : parseDomainList(spec, rawList);
  if (!omitted && domains === null) throw new ApiError(400, "分野の指定が正しくありません");
  // 出し方も、知っている値だけを受け付ける（画面から届く値は書き換えられるため）
  const order = parseOrder(body.order);
  if (order === null) throw new ApiError(400, "出し方の指定が正しくありません");
  // 未解答の問題の順番も、true・false（と省略）だけを受け付ける（2026-12-06）
  const shuffle = parseShuffle(body.shuffle);
  if (shuffle === null) throw new ApiError(400, "未解答の問題の順番の指定が正しくありません");

  // 応用問題だけにするかも、true・false（と省略）だけを受け付ける（2026-12-09）
  const appliedOnly = parseAppliedOnly(spec, body.applied);
  if (appliedOnly === null) throw new ApiError(400, "応用問題の指定が正しくありません");

  const history = await listOwnCertHistory(c.env.DB, userId, exam);
  // 範囲の問題。応用問題だけのときは、ここで先に絞る（出し方・分野の絞り込みは、そのあとで今までどおりに行う）
  const pool = allCertQuestions(exam)
    .filter((q) => !appliedOnly || q.applied === true)
    .map((q) => ({ id: q.id, domain: q.domain }));
  const { ids, counts } = pickSingle(pool, history, domains, SINGLE_BATCH, order, shuffle);
  return c.json({
    counts,
    domainCounts: countByDomain(spec, pool),
    // pickSingle は pool の中の ID だけを返すので、getCertQuestion が null になることはない
    questions: ids.map((id) => toPublicQuestion(getCertQuestion(exam, id)!)),
  });
});

// ---------------------------------------------------------------
// submitCertSingle：1問ずつのモードの採点（記録を残し、正解・解説を返す）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam, questionId, answer }（answer は選んだ記号の並び。["A"] や ["B","D"]）
 * 返す値：{ id, correct, selected, answer, explanation, expl, choiceNotes }（cert-core の GradedItem）
 *
 * ■ 記録を残す
 *   解答の記録（CertAnswerHistory。mode は "single"、受験の回に属さないので attemptId はなし）を書き、
 *   そのあとで連続学習日数（UserStats。試験をまたいで1つ）を更新します。
 *   1問ずつのモードはいつでもどの問題でも解けるので、解く前に問題文を受け取ったかどうかは確かめません
 *   （どの問題の正解も、1問ずつ解けば分かるしくみのため。AWS AI の submitAifSingle と同じ考え方）。
 *   問題は、受け取った試験の問題の中だけから探します（別の試験の問題の ID なら「問題が見つかりません」）。
 */
certRoutes.post("/submitCertSingle", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  const q = getCertQuestion(exam, body.questionId);
  if (!q) throw new ApiError(404, "問題が見つかりません");

  /*
    届いた解答は、形を確かめてから使う（選択肢の数を超える記号・重なりは捨てる）。
    今の画面は JSON の文字列（'["A"]'）で送るので、文字列なら JSON として読みます（読めなければ「何も選んでいない」）。
    そのあと { 問題ID: 解答 } のまとまりにして parseAnswerMap に渡します。
  */
  let raw: unknown = body.answer;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = [];
    }
  }
  const answers = parseAnswerMap({ [q.id]: raw }, shapeOf([q]), getExamSpec(exam).labels);
  if (!answers[q.id] || answers[q.id].length !== q.answerCount) {
    throw new ApiError(400, `選択肢を${q.answerCount}つ選んでください`);
  }
  const item = withLessonMovie(exam, gradeSet(getExamSpec(exam), [q], answers).items[0]);

  const now = new Date();
  const at = nowIso(now);
  await insertRow(
    c.env.DB,
    "CertAnswerHistory",
    {
      id: crypto.randomUUID(),
      exam,
      userId,
      questionId: q.id,
      attemptId: null,
      mode: "single",
      chosen: chosenText(item.selected),
      correct: item.correct,
      answeredAt: at,
    },
    at,
  ).run();
  await recordStudyDaySafely(c.env.DB, userId, now);
  return c.json(item);
});

// ---------------------------------------------------------------
// getCertMyStats：マイページの成績
// ---------------------------------------------------------------

/**
 * 受け取る値：{ exam }
 * 返す値：{ exam, …summarizeMyStats の結果（受験の履歴・分野別の正答率・苦手な分野・回ごとの最高の正答率など）,
 *          streak（連続学習日数）, single（1問ずつの記録） }
 *
 * 集計そのものは packages/cert-core/src/my-stats.ts の summarizeMyStats・summarizeSingleStats（純粋な関数。単体テストあり）に任せ、
 * ここは「DB から読む」だけを受け持ちます。受験も解答の記録も、受け取った試験の行だけを読みます
 * （CLF のマイページに SAA の記録を混ぜない）。連続学習日数は、基本情報・AWS AI と同じ UserStats から読みます（試験をまたいで1つ）。
 * 正解・解説は使いません（正誤の記録だけで足りる。CLAUDE.md のルール1）。
 */
certRoutes.post("/getCertMyStats", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const exam = requireExam(body.exam);
  const spec = getExamSpec(exam);
  const db = c.env.DB;

  // 受験・連続学習日数・解答の記録を、同時に読む（Promise.all ＝ 全部が終わるのを待つ。順に待つより速い）
  const [attempts, streakState, history] = await Promise.all([
    listOwnCertAttempts(db, userId, exam),
    readStreak(db, userId),
    listOwnCertHistory(db, userId, exam),
  ]);
  // 同梱の問題から、集計に要る項目（ID・分野・題）だけを取り出す（正解・解説は渡さない）
  const pool = allCertQuestions(exam).map((q) => ({ id: q.id, domain: q.domain, topic: q.topic }));
  return c.json({
    exam,
    ...summarizeMyStats(spec, attempts),
    streak: displayStreak(streakState, jstDate(new Date())),
    single: summarizeSingleStats(spec, history, pool),
  });
});
