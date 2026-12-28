/*
  ================================================================
  AWS 認定 AI プラクティショナー（AWS AI）の操作（Cloudflare 移行の CF-5）
  ================================================================
  今の Lambda（apps/fe/amplify/functions/aif-〇〇/handler.ts）の8つを、D1（SQL のデータベース）に書き直したものです。
  返す形は、今の Lambda と同じにしています（AWSJSON の項目は、文字列ではなく JSON の値のまま返します）。
  どの操作も、ログインした人だけが使えます（ゲストは apps/aif のサーバーアクションで解き、結果は保存しない）。

  操作（POST /v1/<操作の名前>）：
    startAifSession  … 解答セッションを作り、問題文だけを返す          ← Lambda aif-start-session
    saveAifSession   … 解答中のセッションを途中保存する（本人のみ）    ← Lambda aif-save-session
    submitAifAttempt … 採点して結果を保存し、正解・解説を返す（本人のみ）← Lambda aif-submit-attempt
    getAifResume     … 「続きから再開」できるセッションを返す（本人のみ）← Lambda aif-get-resume
    listAifInProgress … 本人の、解いている途中の回の一覧（数だけを返す。2026-12-06）
    getAifReview     … 過去の受験の見直し（本人の受験のみ）            ← Lambda aif-get-review
    getAifSingle     … 1問ずつのモードの問題を選ぶ（問題文だけ）        ← Lambda aif-get-single
    submitAifSingle  … 1問ずつのモードの採点（記録を残す）              ← Lambda aif-submit-single
    getAifMyStats    … マイページの成績（本人の分だけ）                ← Lambda aif-get-my-stats

  ■ 正解・解説を先に送らない（CLAUDE.md の「絶対に守るルール」1）
    問題文を返す操作（startAifSession・getAifResume・getAifSingle）は、lib/aif.ts の toPublicQuestion を通して、
    正解（answer）・解説（explanation・expl・choiceNotes）を取り除いてから返します。
    正解・解説を返すのは、採点したあと（submitAifAttempt・submitAifSingle）と、本人の受験の見直し（getAifReview）だけです。

  ■ だれの記録かは、ログインの印だけで決める（ルール2）
    本人の ID は userIdOf(c)（lib/auth.ts）からだけ取り出し、本文の userId などは使いません。
    セッション・受験・解答の記録を読むときも書くときも、SQL の WHERE に「userId = 本人」を必ず付けます。
    他人のセッション・受験の id を渡されたときは、「ない」ときと同じ答え（404 の「見つかりません」）にします。
    答え分けると、その id の記録が存在することが分かってしまうためです。

  ■ 時刻はサーバーで決める
    開始の時刻・終了の時刻（deadline）・提出の時刻は、画面から受け取らず、この Worker の時刻で決めます。
    画面から受け取ると、利用者が終了の時刻を好きなだけ先に延ばせてしまうためです（基本情報の startSession と同じ）。

  ■ 引数の JSON の項目（answers・answer）
    今の AppSync では JSON の文字列で受けていましたが、この API では JSON の値（{ 問題ID: ["A"] } や ["A","C"]）のまま受け取ります。
    画面を書き換える（CF-6）までの互換のため、文字列で届いても JSON として読んでから受け付けます。
    形の確かめは、今と同じ packages/aif-core の parseAnswerMap で、サーバー側で必ず行います
    （API は画面を通さずにも呼べるので、届いた値は信用しない）。

  問題そのもの（問題文・正解・解説）は DB ではなく、Worker に同梱したファイルから読みます（lib/aif.ts）。
  SQL には値をつなげて書かず、すべて「?」と bind で渡します（lib/db.ts の説明。SQL インジェクションを防ぐため）。
*/

import { parseDomain } from "@study-shiken/aif-core/domains";
import { chosenText, gradeSet, parseAnswerMap } from "@study-shiken/aif-core/grading";
import { summarizeMyStats, summarizeSingleStats } from "@study-shiken/aif-core/my-stats";
import { canSave, decideSubmission, durationSec } from "@study-shiken/aif-core/session";
import type { AifSet } from "@study-shiken/aif-core/sets";
import { countByDomain, parseDomainList, parseOrder, parseShuffle, pickSingle, SINGLE_BATCH } from "@study-shiken/aif-core/single";
import { Hono } from "hono";

import { jstDate } from "../../../fe/shared/date";
import { displayStreak } from "../../../fe/shared/streak";
import type { AppEnv } from "../env";
import {
  aifQuestionsOf,
  allAifQuestions,
  getAifQuestion,
  getAifSet,
  getOwnAifSession,
  listOwnAifAttempts,
  listOwnAifHistory,
  toPublicQuestion,
  type AifPoolQuestion,
  type AifSessionItem,
} from "../lib/aif";
import { userIdOf } from "../lib/auth";
import { insertRow, nowIso, parseJson, toBool, toSql } from "../lib/db";
import { ApiError } from "../lib/errors";
import { listAifInProgress } from "../lib/in-progress";
import { withLessonMovie, withLessonMovies } from "../lib/lesson-movies";
import { readBody } from "../lib/request";
import { readStreak, recordStudyDaySafely } from "../lib/streak";

export const aifRoutes = new Hono<AppEnv>();

/** 「ない」と「他人のもの」に同じ答えを返すための文言（ファイル先頭の「だれの記録かは…」） */
const SESSION_NOT_FOUND = "セッションが見つかりません";
const ATTEMPT_NOT_FOUND = "受験が見つかりません";

/**
 * 回を探す。なければ 404 で断る。
 *
 * @param setId 回の ID（画面から届いた値、または DB に保存した値）
 * @returns 見つかった回
 * @throws ApiError(404) 見つからない
 */
function requireAifSet(setId: unknown): AifSet {
  const set = getAifSet(setId);
  if (!set) throw new ApiError(404, "回が見つかりません");
  return set;
}

/**
 * 解答の形を確かめるための「問題の ID と選択肢の数」の並びを作る（parseAnswerMap に渡す形）。
 *
 * @param questions 出題した問題
 * @returns { id, choiceCount } の並び
 */
function shapeOf(questions: readonly AifPoolQuestion[]): { id: string; choiceCount: number }[] {
  return questions.map((q) => ({ id: q.id, choiceCount: q.choices.length }));
}

// ---------------------------------------------------------------
// startAifSession：解答セッションを作り、問題文だけを返す
// ---------------------------------------------------------------

/**
 * 受け取る値：{ setId }（aif-mock-01 など）
 * 返す値：{ sessionId, set: { id, mode, domain, number, title }, startedAt, minutes, deadline, questions }
 *         questions は問題文・選択肢・正解の数だけ（正解・解説は入れない）
 *
 * ログインしている人は、すべての回を解けます（ゲストの範囲の決まりは、ログインしない人だけのもの）。
 * 本文に startedAt や deadline が入っていても読みません（ファイル先頭の「時刻はサーバーで決める」）。
 *
 * id は crypto.randomUUID() ＝ 推測されにくいランダムな ID（UUID ＝ 世界でほぼ重ならない 128 ビットの値）。
 * 連番にすると、他人のセッションの id を当てやすくなるためです（当てても読めないようにはしていますが、二重の用心）。
 */
aifRoutes.post("/startAifSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const set = requireAifSet(body.setId);

  const now = new Date();
  const startedAt = nowIso(now);
  const deadline = set.minutes === null ? null : nowIso(new Date(now.getTime() + set.minutes * 60_000));
  const sessionId = crypto.randomUUID();
  /*
    insertRow（where なし）は、ふつうの INSERT です。id は PRIMARY KEY（重なりを許さない項目）なので、
    万一 id が重なっても上書きはされず、エラーになります（今の attribute_not_exists(id) と同じ守り）。
  */
  await insertRow(
    c.env.DB,
    "AifSession",
    { id: sessionId, userId, setId: set.id, startedAt, minutes: set.minutes, deadline, answers: {}, status: "in_progress" },
    startedAt,
  ).run();

  return c.json({
    sessionId,
    set: { id: set.id, mode: set.mode, domain: set.domain, number: set.number, title: set.title },
    startedAt,
    minutes: set.minutes,
    deadline,
    // 画面に送るのは問題文・選択肢・正解の数だけ（toPublicQuestion が正解・解説を取り除く）
    questions: aifQuestionsOf(set).map(toPublicQuestion),
  });
});

// ---------------------------------------------------------------
// saveAifSession：解答中のセッションを途中保存する（本人のみ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ sessionId, answers }（answers は { 問題ID: ["A"] } の形）
 * 返す値：{ savedAt }（保存した時刻）
 *
 * 画面は解答を選ぶたびに（少し間をおいて）これを呼びます。時間切れの自動提出が締め切りに間に合わなかったときでも、
 * ここで保存してあった解答で採点できるようにするためです（packages/aif-core/src/session.ts の decideSubmission）。
 * 締め切り（終了時刻＋猶予30秒）を過ぎたら、保存を断ります（409）。
 */
aifRoutes.post("/saveAifSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);

  // 本人のセッションだけを読む（他人のもの・ないものは、どちらも 404）
  const session = await getOwnAifSession(c.env.DB, body.sessionId, userId);
  if (!session) throw new ApiError(404, SESSION_NOT_FOUND);

  const now = new Date();
  const cannotSave = "このセッションは保存できません（提出済みか、時間切れです）";
  if (!canSave(session.status, session.deadline, now)) throw new ApiError(409, cannotSave);
  const set = requireAifSet(session.setId);

  /*
    answers は省略できません（今の AppSync でも a.json().required() で、GraphQL が先に断っていた）。
    この API には型の確かめがないので、ここで断ります。断らないと、parseAnswerMap が「解答なし（{}）」とみなし、
    途中保存してあった解答が空で上書きされてしまうためです。
  */
  if (body.answers === null || body.answers === undefined) throw new ApiError(400, "解答の指定が正しくありません");
  // 解答の形を、出題した問題と選択肢の数に照らして確かめる（出題していない問題の解答・形の違う値は捨てる）
  const answers = parseAnswerMap(body.answers, shapeOf(aifQuestionsOf(set)));

  /*
    WHERE に「本人のもので、まだ解答中」を付けて書き換えます（今の UpdateCommand の ConditionExpression と同じ考え）。
    上で読んでから、ここで書くまでの間に、別のタブから提出されていた場合に、
    提出済みのセッションを書き換えないためです。条件に合わなければ1行も変わらない（meta.changes が 0）ので、断ります。
  */
  const savedAt = nowIso(now);
  const res = await c.env.DB.prepare(
    `UPDATE AifSession SET answers = ?, updatedAt = ?
     WHERE id = ? AND userId = ? AND status = 'in_progress'`,
  )
    .bind(toSql(answers), savedAt, session.id, userId)
    .run();
  if (res.meta.changes !== 1) throw new ApiError(409, cannotSave);

  return c.json({ savedAt });
});

// ---------------------------------------------------------------
// submitAifAttempt：採点して、結果を保存し、正解・解説を返す（本人のみ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ sessionId, answers? }（answers を省略したら、途中保存の解答で採点する）
 * 返す値：{ attemptId, late, setId, title, durationSec, correct, total, rate, byDomain, items }
 *         items は問題ごとの正誤・選んだ記号・正解・解説（採点のあとなので返してよい）
 *
 * ■ どの問題を採点するか
 *   画面から問題の ID の一覧は受け取らず、セッションに保存した回の ID から決めます。
 *   受け取ってしまうと、好きな問題の正解を聞き出せてしまうためです（基本情報の submitAttempt と同じ）。
 *
 * ■ 締め切り（aif-core の decideSubmission）
 *   締め切り（終了時刻＋猶予30秒）までに届いた → 送られた解答で採点する
 *   過ぎてから届いた → 断らずに、送られた解答は使わず、途中保存の解答で採点する（時間切れのあとに書き換えさせない）
 *   すでに提出済み → 409 で断る（2回目の提出）
 *
 * ■ 保存は「全部まとめて」行う（D1 の batch ＝ 1つのトランザクション）
 *   受験の結果（AifAttempt）・問題ごとの記録（AifAnswerHistory）・セッションを「提出済み」にする書き換えを、
 *   1つの batch で実行します。途中で失敗したら全部取り消されるので、「提出済みなのに結果がない」状態になりません。
 *   トランザクション ＝ いくつかの書き込みを「全部成功するか、全部やめるか」のどちらかにするしくみ。
 *
 *   同時に2回提出された場合（2つのタブ・ボタンの連打）に備えて、どの文にも条件を付けます。
 *     1. AifAttempt … 「このセッションが本人のもので、まだ解答中なら」足す
 *     2. AifAnswerHistory … 「1. の AifAttempt が足されていれば」足す
 *     3. AifSession … 「まだ解答中なら」提出済みにする
 *   batch の中の文は順に、ほかの書き込みと混ざらずに実行されます。先に提出した方が 3. で「提出済み」にすると、
 *   あとの方は 1.〜3. のどれも条件に合わず、何も足されません（meta.changes が 0）。それを見て 409 で断ります。
 *   （今の DynamoDB の TransactWrite ＋ ConditionExpression の置きかえ。lib/db.ts の insertRow の説明）
 *   模擬試験（65問）でも 65 + 2 = 67 文で、D1 の batch に収まります。
 *
 * ■ 連続学習日数
 *   保存が成功したあとに、UserStats の連続学習日数を更新します（lib/streak.ts。試験をまたいで1つ。
 *   docs/spec/10-multi-exam.md 9-0）。batch に入れないのは、連続日数の更新に失敗しても、提出そのものは成功にしたいからです
 *   （連続日数はおまけの表示で、本体は受験の結果のため）。
 */
aifRoutes.post("/submitAifAttempt", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const now = new Date();

  const session = await getOwnAifSession(c.env.DB, body.sessionId, userId);
  if (!session) throw new ApiError(404, SESSION_NOT_FOUND);
  const set = requireAifSet(session.setId);

  const questions = aifQuestionsOf(set);
  const shape = shapeOf(questions);
  // 送られてきた解答も、途中保存の解答も、形を確かめてから使う（DB の値も、古い形が残っているかもしれないため）
  const sent = body.answers === null || body.answers === undefined ? undefined : parseAnswerMap(body.answers, shape);
  const decision = decideSubmission(
    { status: session.status, deadline: session.deadline, answers: parseAnswerMap(session.answers, shape) },
    sent,
    now,
  );
  const alreadySubmitted = "このセッションは提出済みです";
  if (!decision.ok) throw new ApiError(409, alreadySubmitted);

  // 採点のあとで初めて、動画解説の情報も足す（lib/lesson-movies.ts）
  const result = withLessonMovies("aif", gradeSet(questions, decision.answers));
  // 表に残す分野別の成績は、正解数と問題数だけ（正答率は読むときに計算できるので、今の Lambda と同じく入れない）
  const byDomain = result.byDomain.map(({ domain, correct, total }) => ({ domain, correct, total }));
  const spent = durationSec(session.startedAt, session.minutes, now);

  const attemptId = crypto.randomUUID();
  const at = nowIso(now);
  const db = c.env.DB;

  /*
    batch の文に付ける条件。EXISTS (SELECT 1 FROM … WHERE …) ＝ 「WHERE に合う行が1行でもあれば真」という SQL の書き方。
    上で読んだ session を信じるのではなく、batch を実行するその時点の表を見て決めるので、
    読んでから書くまでの間に別の提出が済んでいても、ここで止まります。
    attemptId は、この呼び出しで作ったばかりの UUID なので、「その AifAttempt がある」＝「1. で足された」と言えます。
  */
  const stillInProgress = "EXISTS (SELECT 1 FROM AifSession WHERE id = ? AND userId = ? AND status = 'in_progress')";
  const attemptAdded = "EXISTS (SELECT 1 FROM AifAttempt WHERE id = ?)";

  const results = await db.batch([
    // 1. 受験の結果。セッションがまだ解答中のときだけ足す
    insertRow(
      db,
      "AifAttempt",
      {
        id: attemptId,
        userId,
        setId: set.id,
        mode: set.mode,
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
      [session.id, userId],
    ),
    // 2. 問題ごとの記録。1. の AifAttempt が足されたときだけ足す（見直し・1問ずつのモードの出す順番で使う）
    ...result.items.map((item) =>
      insertRow(
        db,
        "AifAnswerHistory",
        {
          id: crypto.randomUUID(),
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
        `UPDATE AifSession SET status = 'submitted', answers = ?, updatedAt = ?
         WHERE id = ? AND userId = ? AND status = 'in_progress'`,
      )
      .bind(toSql(decision.answers), at, session.id, userId),
  ]);

  // 1. で何も足されなかった ＝ 読んだあとに、別の提出が先に済ませていた
  if (results[0].meta.changes !== 1) throw new ApiError(409, alreadySubmitted);

  // 今日学習したことを記録する（連続学習日数。上の保存が成功したときだけここまで来る）
  await recordStudyDaySafely(db, userId, now);

  return c.json({
    attemptId,
    late: decision.late,
    setId: set.id,
    title: set.title,
    durationSec: spent,
    correct: result.correct,
    total: result.total,
    rate: result.rate,
    byDomain: result.byDomain,
    items: result.items,
  });
});

// ---------------------------------------------------------------
// getAifResume：「続きから再開」できるセッションを返す（本人のみ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ setId }
 * 返す値：{ sessionId, startedAt, minutes, deadline, answers, questions } か null
 *         （その回の、本人の解答中のセッションのうち、いちばん新しく始めたもの）
 *
 * ■ 再開できるセッション
 *   「解答中（in_progress）」で、締め切り（終了時刻＋猶予30秒）を過ぎていないものだけです。
 *   締め切りを過ぎたセッションを再開させると、時間を延ばせてしまうためです（時間なしの練習には締め切りがない）。
 *   WHERE userId = 本人 で読むので、他人のセッションは候補にも入りません。
 *
 * ■ 正解は返さない
 *   返す問題は問題文だけです（toPublicQuestion。ルール1）。
 */
aifRoutes.post("/getAifResume", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const set = requireAifSet(body.setId);

  // ORDER BY startedAt DESC ＝ 始めた時刻の新しい順に並べる
  const { results } = await c.env.DB.prepare(
    `SELECT id, userId, setId, startedAt, minutes, deadline, answers, status FROM AifSession
     WHERE userId = ? AND setId = ? AND status = 'in_progress'
     ORDER BY startedAt DESC`,
  )
    .bind(userId, set.id)
    .all<Omit<AifSessionItem, "answers"> & { answers: string }>();

  const now = new Date();
  // 新しい順に見て、締め切りを過ぎていない最初の1件（find ＝ 条件に合う最初の要素を返す）
  const latest = results.find((s) => canSave(s.status, s.deadline ?? null, now));
  if (!latest) return c.json(null);

  const questions = aifQuestionsOf(set);
  return c.json({
    sessionId: latest.id,
    startedAt: latest.startedAt,
    minutes: latest.minutes ?? null,
    deadline: latest.deadline ?? null,
    // 保存してある解答も、形を確かめてから返す
    answers: parseAnswerMap(parseJson(latest.answers), shapeOf(questions)),
    questions: questions.map(toPublicQuestion),
  });
});

// ---------------------------------------------------------------
// listAifInProgress：本人の、解いている途中の回の一覧
// ---------------------------------------------------------------

/**
 * ホームの「あなたの欄」の「続きから」と、マイページの「解いている途中」に使います（2026-12-06）。
 * 前は画面が、模擬試験6回と苦手な分野の1回に getAifResume を1回ずつ聞いていました。
 * この操作は、本人の途中の回を1回でまとめて返します（どの回でも出せて、問い合わせも1回で済む）。
 *
 * 受け取る値：なし（だれの分かは、ログインの印で決める）
 * 返す値：InProgressItem の配列（apps/fe/shared/in-progress.ts。最後に触った日時の新しい順）
 *         選んだ答えの中身・正解・解説は返さず、答えた数と全部の数だけ（lib/in-progress.ts の説明）
 */
aifRoutes.post("/listAifInProgress", async (c) => {
  const userId = userIdOf(c); // ゲストはここで 401
  return c.json(await listAifInProgress(c.env.DB, userId));
});

// ---------------------------------------------------------------
// getAifReview：過去の受験の見直し（本人の受験のみ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ attemptId }
 * 返す値：{ attemptId, setId, title, mode, submittedAt, durationSec, late, questions,
 *           correct, total, rate, byDomain, items }
 *         （問題文と、問題ごとの「あなたの解答」・正解・解説・正誤）
 *
 * ■ 本人の受験だけ
 *   WHERE id = ? AND userId = 本人 で読みます。ほかの人の受験の ID を送られても「見つかりません」とし、
 *   あるかどうかも分からないようにします。本人の受験なので、正解・解説を返してよい（採点済みのため）。
 *
 * ■ 今の正解で採点し直す
 *   問題ごとの「あなたの解答」は記録（AifAnswerHistory）から読み、正誤は今の正解で付け直します
 *   （基本情報の getReview と同じ。問題の正解を直したあとは、提出したときの正答率と違って見えることがある）。
 */
aifRoutes.post("/getAifReview", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  if (typeof body.attemptId !== "string") throw new ApiError(404, ATTEMPT_NOT_FOUND);

  const attempt = await c.env.DB.prepare(
    "SELECT id, setId, durationSec, submittedAt, late FROM AifAttempt WHERE id = ? AND userId = ?",
  )
    .bind(body.attemptId, userId)
    .first<{ id: string; setId: string; durationSec: number; submittedAt: string; late: number | null }>();
  if (!attempt) throw new ApiError(404, ATTEMPT_NOT_FOUND);
  const set = requireAifSet(attempt.setId);

  // その受験の、問題ごとの記録（「あなたの解答」）。念のため本人の記録だけを読む（受験の ID は推測できないが、二重に確かめる）
  const { results: rows } = await c.env.DB.prepare(
    "SELECT questionId, chosen FROM AifAnswerHistory WHERE attemptId = ? AND userId = ?",
  )
    .bind(attempt.id, userId)
    .all<{ questionId: string; chosen: string | null }>();
  const chosen: Record<string, string[]> = {};
  for (const h of rows) if (typeof h.chosen === "string") chosen[h.questionId] = h.chosen.split(",");

  const questions = aifQuestionsOf(set);
  const answers = parseAnswerMap(chosen, shapeOf(questions));
  return c.json({
    attemptId: attempt.id,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    submittedAt: attempt.submittedAt,
    durationSec: attempt.durationSec,
    late: toBool(attempt.late) ?? false,
    questions: questions.map(toPublicQuestion),
    ...withLessonMovies("aif", gradeSet(questions, answers)),
  });
});

// ---------------------------------------------------------------
// getAifSingle：1問ずつのモードの問題を選ぶ（問題文だけ）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ domain?, domains?, order?, shuffle? }
 *   domain  … 分野の番号（1〜5）。古い画面のために残している。省略ならすべての分野
 *   domains … 分野の番号の一覧（例 [1, 3]。2026-12-01。チェックの枠で分野をいくつでも選べるようにしたため）
 *             domain と両方が来たら、両方に入る分野だけにする（「かつ」）
 *   order   … 出し方：recommended（未解答 → 間違えた → 正解した）・random・unanswered（未解答だけ）・wrong（間違えた問題だけ）。
 *             省略ならおすすめ順
 *   shuffle … 未解答の問題をランダムにするか（true・false。2026-12-06）。省略なら順番どおり。
 *             おすすめ順・未解答だけのときだけ使う（pickSingle の中で決める）
 * 返す値：{ counts, domainCounts, questions }
 *   counts       … 範囲の問題の数の内訳（まだ解いていない・前に間違えた・前に正解した）
 *   domainCounts … 分野ごとの問題の数（画面のチェックの枠の横に出す。数だけで、正解・解説には関係しない）
 *   questions    … 出す問題（最大10問。問題文だけ）
 *
 * 画面から届く値は書き換えられるので、分野・出し方は知っている値だけを受け付けます（ルール2）。
 * 出す順番は packages/aif-core/src/single.ts の pickSingle（純粋な関数。単体テストあり）が決めます。
 * 正解・解説は返しません（採点は submitAifSingle。ルール1）。
 */
aifRoutes.post("/getAifSingle", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const badDomain = "分野の指定が正しくありません";

  /*
    分野は 1〜5 の数だけ受け付ける（空ならすべての分野）。
    今は GraphQL の型（a.integer）が "1" のような文字を先に断っていましたが、この API には型の確かめがないので、
    数（number）であることもここで確かめます（parseDomain は文字の "1" も 1 と読むため）
  */
  const raw = body.domain;
  const hasDomain = raw !== null && raw !== undefined;
  const domain = hasDomain && typeof raw === "number" ? parseDomain(raw) : null;
  if (hasDomain && domain === null) throw new ApiError(400, badDomain);
  // 分野の一覧。省略ならすべて。空・知らない番号・長すぎる一覧は断る（parseDomainList が1つずつ確かめる）
  const rawList = body.domains;
  const hasList = rawList !== null && rawList !== undefined;
  const domainList = hasList ? parseDomainList(rawList) : null;
  if (hasList && domainList === null) throw new ApiError(400, badDomain);
  // 2つの条件を1つにまとめる（両方あれば、両方に入る分野だけ）
  const scope = domain === null ? domainList : domainList === null ? domain : domainList.filter((d) => d === domain);
  // 出し方も、知っている値だけを受け付ける
  const order = parseOrder(body.order);
  if (order === null) throw new ApiError(400, "出し方の指定が正しくありません");
  // 未解答の問題の順番（true・false。省略は順番どおり。2026-12-06）も、知っている値だけを受け付ける
  const shuffle = parseShuffle(body.shuffle);
  if (shuffle === null) throw new ApiError(400, "未解答の問題の順番の指定が正しくありません");

  const history = await listOwnAifHistory(c.env.DB, userId);
  // 出す問題を決めるのに要る項目（ID・分野）だけを渡す
  const pool = allAifQuestions().map((q) => ({ id: q.id, domain: q.domain }));
  const { ids, counts } = pickSingle(pool, history, scope, SINGLE_BATCH, order, shuffle);
  return c.json({
    counts,
    domainCounts: countByDomain(pool),
    // pickSingle は pool の中の ID だけを返すので、getAifQuestion が null になることはない
    questions: ids.map((id) => toPublicQuestion(getAifQuestion(id)!)),
  });
});

// ---------------------------------------------------------------
// submitAifSingle：1問ずつのモードの採点（記録を残す）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ questionId, answer }（answer は選んだ記号の並び。["A"] や ["B","D"]）
 * 返す値：{ id, correct, selected, answer, explanation, expl, choiceNotes }（正誤・あなたの解答・正解・解説）
 *
 * ■ 記録を残す
 *   解答の記録（AifAnswerHistory。mode は "single"、受験の回に属さないので attemptId はなし）を書き、
 *   そのあとで連続学習日数（UserStats。試験をまたいで1つ）を更新します。
 *   1問ずつのモードはいつでもどの問題でも解けるので、解く前に問題文を受け取ったかどうかは確かめません
 *   （どの問題の正解も、1問ずつ解けば分かるしくみのため。基本情報の submitSingle と同じ考え方）。
 */
aifRoutes.post("/submitAifSingle", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const q = getAifQuestion(body.questionId);
  if (!q) throw new ApiError(404, "問題が見つかりません");

  // 届いた解答は、形を確かめてから使う（選択肢の数を超える記号・重なりは捨てる）。
  // 文字列で届いたら（CF-6 までの互換）JSON として読む。読めなければ「選んでいない」とみなす
  let raw: unknown = body.answer;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      raw = [];
    }
  }
  const answers = parseAnswerMap({ [q.id]: raw }, [{ id: q.id, choiceCount: q.choices.length }]);
  if (!answers[q.id] || answers[q.id].length !== q.answerCount) {
    throw new ApiError(400, `選択肢を${q.answerCount}つ選んでください`);
  }
  const item = withLessonMovie("aif", gradeSet([q], answers).items[0]);

  const now = new Date();
  const at = nowIso(now);
  await insertRow(
    c.env.DB,
    "AifAnswerHistory",
    {
      id: crypto.randomUUID(),
      userId,
      questionId: q.id,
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
// getAifMyStats：マイページの成績（本人の分だけ）
// ---------------------------------------------------------------

/**
 * 受け取る値：なし（だれの分かは、本文から受け取らずにログインの印で決める）
 * 返す値：summarizeMyStats の結果（受験の履歴〈新しい順〉・分野別の正答率・苦手な分野・回ごとの最高の正答率）に、
 *         streak（連続学習日数）と single（1問ずつの記録）を足したもの
 *
 * 集計そのものは packages/aif-core/src/my-stats.ts の summarizeMyStats・summarizeSingleStats（純粋な関数。単体テストあり）に任せ、
 * ここは「DB から読む」だけを受け持ちます。連続学習日数は、基本情報と同じ UserStats から読みます（試験をまたいで1つ）。
 *
 * ■ 1問ずつの記録
 *   1問ずつのモードの解答は、受験（AifAttempt）にはならず、解答の記録（AifAnswerHistory）に mode: "single" で残ります。
 *   そこで本人の解答の記録を読み（WHERE userId = 本人）、1問ずつの分だけを数えます。
 *   正解・解説は使いません（正誤の記録だけで足りる。ルール1）。
 */
aifRoutes.post("/getAifMyStats", async (c) => {
  const userId = userIdOf(c);
  const db = c.env.DB;
  // 受験・連続学習日数・解答の記録を、同時に読む（Promise.all ＝ 全部が終わるのを待つ。順に待つより速い）
  const [attempts, streakState, history] = await Promise.all([
    listOwnAifAttempts(db, userId),
    readStreak(db, userId),
    listOwnAifHistory(db, userId),
  ]);
  // 同梱の問題から、集計に要る項目（ID・分野・題）だけを取り出す（正解・解説は渡さない）
  const pool = allAifQuestions().map((q) => ({ id: q.id, domain: q.domain, topic: q.topic }));
  return c.json({
    ...summarizeMyStats(attempts),
    streak: displayStreak(streakState, jstDate(new Date())),
    single: summarizeSingleStats(history, pool),
  });
});
