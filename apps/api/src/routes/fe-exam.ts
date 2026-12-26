/*
  ================================================================
  基本情報の解答画面の操作（Cloudflare 移行の CF-4）
  ================================================================
  今の Lambda のうち、解答画面で使う5つと、画面が AppSync のモデルを直接読んでいた2つを、
  D1（SQL のデータベース）に書き直したものです。返す形は、今の Lambda と同じにしています
  （AWSJSON の項目は、文字列ではなく JSON の値のまま返します）。

  操作（POST /v1/<操作の名前>）：
    getSet                … セットの問題本文を返す（ゲストも可）              ← Lambda get-set
    startSession          … 解答セッションを作る（ログイン）                   ← Lambda start-session
    saveSession           … 解答中のセッションを途中保存する（ログイン・本人）  ← Lambda save-session
    submitAttempt         … 採点して結果を保存する（ログイン・本人）            ← Lambda submit-attempt
    submitGuestAttempt    … ゲストの解答を採点する（保存しない。ゲストも可）    ← Lambda submit-guest-attempt
    getUserSession        … 本人のセッションを1件読む（ログイン）              ← 画面の ExamSession.get の置きかえ
    findInProgressSession … このセットで解答中の本人のセッションを探す（ログイン）← 画面の ExamSession.list の置きかえ
    listInProgressSessions … 本人の、解いている途中の回の一覧（ログイン。数だけを返す。2026-12-06）

  ■ 正解・解説を先に送らない（CLAUDE.md の「絶対に守るルール」1）
    getSet・startSession は問題本文（getBodies）だけを返します。正解・解説（getKeys）を読むのは、
    submitAttempt・submitGuestAttempt で採点が終わったあとだけです。

  ■ だれの記録かは、ログインの印だけで決める（ルール2）
    本人の ID は userIdOf(c)（lib/auth.ts）からだけ取り出し、本文の userId などは使いません。
    セッションを読むときも書くときも、SQL の WHERE に「userId = 本人」を必ず付けます。
    他人のセッションの id を渡されたときは、「ない」ときと同じ答え（404 や null）にします。
    「他人のものです」と答え分けると、その id のセッションが存在することが分かってしまうためです。

  ■ 引数の JSON の項目（answers・flags）
    今の AppSync では JSON の文字列で受けていましたが、この API では配列のまま受け取ります。
    画面を書き換える（CF-6）までの互換のため、文字列で届いても受け付けます
    （shared/answers.ts の parseAnswers・parseFlags が、文字列なら JSON として読んでから確かめる）。
    形の確かめは今と同じ shared の関数で、サーバー側で必ず行います（API は画面を通さずにも呼べるため）。

  SQL には値をつなげて書かず、すべて「?」と bind で渡します（lib/db.ts の説明。SQL インジェクションを防ぐため）。
*/

import { Hono } from "hono";

import { parseAnswers, parseFlags } from "../../../fe/shared/answers";
import { TIME_OPTIONS } from "../../../fe/shared/exam-session";
import { grade, type ExamMode, type GradeResult } from "../../../fe/shared/grading";
import { GUEST_LOGIN_REQUIRED_MESSAGE, isGuestSet } from "../../../fe/shared/guest-access";
import { canSave, decideSubmission, serverDurationSec } from "../../../fe/shared/session-time";
import type { Choice, QuestionBody, QuestionKey } from "../../../fe/shared/types/question";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { insertRow, nowIso, toSql } from "../lib/db";
import { ApiError, userInput } from "../lib/errors";
import { getBodies, getExamSet, getKeys, type ExamSetItem } from "../lib/fe-content";
import { getOwnSession } from "../lib/fe-records";
import { listFeInProgress } from "../lib/in-progress";
import { readBody } from "../lib/request";
import { shareSecret, signShareToken } from "../lib/share-token";
import { recordStudyDaySafely } from "../lib/streak";

export const feExamRoutes = new Hono<AppEnv>();

/** ゲストの「かかった時間」（表示用）の上限。1日を超える値は1日にする */
const MAX_GUEST_DURATION_SEC = 24 * 60 * 60;

/**
 * セットを探す。なければ 404 で断る。
 *
 * @param setId セットの ID（画面から届いた値）
 * @returns 見つかったセット
 * @throws ApiError(404) 見つからない
 */
function requireSet(setId: unknown): ExamSetItem {
  const set = getExamSet(setId);
  if (!set) throw new ApiError(404, "セットが見つかりません");
  return set;
}

/**
 * ゲストが解けない回なら、403 で断る（shared/guest-access.ts の決まり）。
 * ログインしている人は、どの回も解けるので、何もしない。
 *
 * 画面でもログインの案内を出しますが、画面の表示は書き換えられるので、本当に止めるのはここです（ルール2）。
 * 文言は GUEST_LOGIN_REQUIRED_MESSAGE のまま返します。画面は、この文言かどうかでログインの案内を出すためです。
 *
 * @param isGuest ゲスト（ログインしていない）か
 * @param set セット
 */
function guardGuestSet(isGuest: boolean, set: ExamSetItem): void {
  if (isGuest && !isGuestSet(set)) throw new ApiError(403, GUEST_LOGIN_REQUIRED_MESSAGE);
}

/**
 * セットの解答を採点する（今の Lambda の部品 _lib/grading.ts の gradeSet を、そのまま移したもの）。
 * 採点の計算（得点・合格ライン・分野別）は shared/grading.ts の grade（単体テスト済み）に任せます。
 *
 * @param mode 採点の仕方（模擬試験は1000点換算、練習は正解数）
 * @param bodies 問題本文（出題順）
 * @param keys 正解・解説（出題順。bodies と同じ順）
 * @param answers 解答（出題順。形は確かめ済みのもの）
 * @returns 採点結果
 * @throws 本文と正解の順番がずれているとき（データの誤り。思いがけないエラーとして 500 になる）
 */
function gradeSet(
  mode: ExamMode,
  bodies: QuestionBody[],
  keys: QuestionKey[],
  answers: (Choice | null)[],
): GradeResult {
  const items = bodies.map((b, i) => {
    // 本文と正解の順番がずれていたら、まちがった正解で採点してしまうので、ここで止める
    if (keys[i].id !== b.id) throw new Error(`問${i + 1} の本文と正解が対応していません`);
    return { questionId: b.id, category: b.category, subCategory: b.subCategory, answer: keys[i].answer };
  });
  return grade(items, answers, mode);
}

/** 「ない」と「他人のもの」に同じ答えを返すための文言（ファイル先頭の「だれの記録かは…」） */
const SESSION_NOT_FOUND = "セッションが見つかりません";

// ---------------------------------------------------------------
// getSet：セットの問題本文を返す（ゲストも可）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ setId }
 * 返す値：{ id, title, mode, minutes, bodies }（bodies は出題順の問題本文。正解・解説は入っていない）
 *
 * ゲストに返すのは、模擬試験の第1〜3回と練習の第1〜5回だけです（shared/guest-access.ts。開発者の決定）。
 * それより後の回は、本文を読む前に 403 で断ります。
 */
feExamRoutes.post("/getSet", async (c) => {
  const body = await readBody(c);
  const set = requireSet(body.setId);
  // c.get("user") ＝ 呼んだ人。ゲストなら null（この操作はゲストも呼べるので、userIdOf は使わない）
  guardGuestSet(c.get("user") === null, set);

  return c.json({
    id: set.id,
    title: set.title,
    mode: set.mode,
    minutes: set.minutes,
    bodies: getBodies(set.questionIds),
  });
});

// ---------------------------------------------------------------
// startSession：解答セッションを作る（ログイン）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ setId, minutes }（minutes は試験時間〈分〉。null か省略なら制限なし）
 * 返す値：{ sessionId, setId, title, mode, startedAt, minutes, deadline, answers, flags, current, bodies }
 *
 * ■ 終了時刻（deadline）はサーバーの時刻で決める
 *   画面から受け取ると、利用者が終了時刻を好きなだけ先に延ばせてしまうためです（02-data-model.md 2-7）。
 *   本文に deadline や startedAt が入っていても、読みません。
 *
 * ■ id は crypto.randomUUID()
 *   推測されにくいランダムな ID（UUID ＝ 世界でほぼ重ならない 128 ビットの値）です。
 *   連番にすると、他人のセッションの id を当てやすくなるためです（当てても読めないようにはしていますが、二重の用心）。
 */
feExamRoutes.post("/startSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const set = requireSet(body.setId);
  const minutes = body.minutes ?? null; // 空（null・省略）なら制限なし

  // 試験時間は、開始画面の選択肢（セットの標準の時間か TIME_OPTIONS）にあるものだけ受け付ける
  const allowed = new Set<unknown>([set.minutes, ...TIME_OPTIONS]);
  if (!allowed.has(minutes)) throw new ApiError(400, "試験時間の指定が正しくありません");
  const limit = minutes as number | null;

  const now = new Date();
  const startedAt = nowIso(now);
  const deadline = limit === null ? null : nowIso(new Date(now.getTime() + limit * 60 * 1000));
  const session = {
    id: crypto.randomUUID(),
    userId,
    setId: set.id,
    mode: set.mode,
    startedAt,
    minutes: limit,
    deadline,
    answers: set.questionIds.map(() => null),
    flags: set.questionIds.map(() => false),
    current: 0,
    status: "in_progress",
  };
  /*
    insertRow（where なし）は、ふつうの INSERT です。id は PRIMARY KEY（重なりを許さない項目）なので、
    万一 id が重なっても上書きはされず、エラーになります（今の attribute_not_exists(id) と同じ守り）。
  */
  await insertRow(c.env.DB, "ExamSession", session, startedAt).run();

  return c.json({
    sessionId: session.id,
    setId: set.id,
    title: set.title,
    mode: set.mode,
    startedAt,
    minutes: limit,
    deadline,
    answers: session.answers,
    flags: session.flags,
    current: 0,
    bodies: body.includeBodies === false ? undefined : getBodies(set.questionIds),
  });
});

// ---------------------------------------------------------------
// saveSession：解答中のセッションを途中保存する（ログイン・本人）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ sessionId, answers, flags, current }（current は今開いている問題の番号。省略なら 0）
 * 返す値：{ savedAt }（保存した時刻）
 *
 * 締め切り（終了時刻＋猶予30秒）を過ぎたら保存を断ります（shared/session-time.ts の canSave）。
 * 画面は解答を選ぶたびにこれを呼ぶので、時間切れの直前までの解答がサーバーに残ります。
 */
feExamRoutes.post("/saveSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);

  // 本人のセッションだけを読む（他人のもの・ないものは、どちらも 404）
  const session = await getOwnSession(c.env.DB, body.sessionId, userId);
  if (!session) throw new ApiError(404, SESSION_NOT_FOUND);

  const now = new Date();
  const cannotSave = "このセッションは保存できません（提出済みか、時間切れです）";
  if (!canSave(session.status, session.deadline, now)) throw new ApiError(409, cannotSave);

  // 解答の形を、問題ごとの選択肢の数と照らし合わせて確かめる
  const set = requireSet(session.setId);
  const bodies = getBodies(set.questionIds);
  const answers = userInput(() => parseAnswers(body.answers, bodies.map((b) => b.optionCount)));
  const flags = userInput(() => parseFlags(body.flags, bodies.length));
  const current = body.current ?? 0;
  if (typeof current !== "number" || !Number.isInteger(current) || current < 0 || current >= bodies.length) {
    throw new ApiError(400, "問題番号が正しくありません");
  }

  /*
    WHERE に「本人のもので、まだ解答中」を付けて書き換えます（今の UpdateCommand の ConditionExpression と同じ考え）。
    上で読んでから、ここで書くまでの間に、別のタブから提出されていた場合に、
    提出済みのセッションを書き換えないためです。条件に合わなければ1行も変わらない（meta.changes が 0）ので、断ります。
    current は SQL の中で特別な意味を持つことがある言葉なので、"current" と引用符で囲んで、項目の名前だと示します。
  */
  const savedAt = nowIso(now);
  const res = await c.env.DB.prepare(
    `UPDATE ExamSession SET answers = ?, flags = ?, "current" = ?, updatedAt = ?
     WHERE id = ? AND userId = ? AND status = 'in_progress'`,
  )
    .bind(toSql(answers), toSql(flags), current, savedAt, session.id, userId)
    .run();
  if (res.meta.changes !== 1) throw new ApiError(409, cannotSave);

  return c.json({ savedAt });
});

// ---------------------------------------------------------------
// submitAttempt：採点して、結果を保存する（ログイン・本人）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ sessionId, answers?, flags? }（answers・flags は省略できる。再開したときの自動提出など）
 * 返す値：{ attemptId, late, setId, title, result, bodies, keys, durationSec, submittedAt }
 *
 * ■ どの問題を採点するか
 *   画面から問題 ID の一覧は受け取らず、セッションに保存されたセット ID から決めます。
 *   受け取ってしまうと、好きな問題の正解を聞き出せてしまうためです（02-data-model.md 2-4）。
 *
 * ■ 締め切り（shared/session-time.ts の decideSubmission）
 *   締め切り（終了時刻＋猶予30秒）までに届いた → 送られた解答で採点する
 *   過ぎてから届いた → 拒否はせず、送られた解答は使わずに、保存済みの解答で採点する
 *                       （時間切れのあとに解答を書き換えられないようにするため）
 *   すでに提出済み → 409 で断る（2回目の提出）
 *
 * ■ 保存は「全部まとめて」行う（D1 の batch ＝ 1つのトランザクション）
 *   受験の結果（Attempt）・問題ごとの記録（AnswerHistory）・セッションを「提出済み」にする書き換えを、
 *   1つの batch で実行します。途中で失敗したら全部取り消されるので、「提出済みなのに結果がない」状態になりません。
 *   トランザクション ＝ いくつかの書き込みを「全部成功するか、全部やめるか」のどちらかにするしくみ。
 *
 *   さらに、同時に2回提出された場合（2つのタブ・ボタンの連打）に備えて、どの文にも条件を付けます。
 *     1. Attempt … 「このセッションが本人のもので、まだ解答中なら」足す
 *     2. AnswerHistory … 「1. の Attempt が足されていれば」足す
 *     3. ExamSession … 「まだ解答中なら」提出済みにする
 *   batch の中の文は順に、ほかの書き込みと混ざらずに実行されます。先に提出した方が 3. で「提出済み」にすると、
 *   あとの方は 1.〜3. のどれも条件に合わず、何も足されません（meta.changes が 0）。それを見て 409 で断ります。
 *   （今の DynamoDB の TransactWrite ＋ ConditionExpression の置きかえ。lib/db.ts の insertRow の説明）
 *
 * ■ 連続学習日数（M11）
 *   保存が成功したあとに、UserStats の連続学習日数を更新します（lib/streak.ts）。
 *   batch に入れないのは、連続日数の更新に失敗しても、提出そのものは成功にしたいからです
 *   （連続日数はおまけの表示で、本体は受験の結果のため）。
 */
feExamRoutes.post("/submitAttempt", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const now = new Date();

  const session = await getOwnSession(c.env.DB, body.sessionId, userId);
  if (!session) throw new ApiError(404, SESSION_NOT_FOUND);

  const set = requireSet(session.setId);
  const bodies = getBodies(set.questionIds);
  const optionCounts = bodies.map((b) => b.optionCount);

  // 送られてきた解答は、形を確かめてから使う（省略されたら undefined のまま）
  const sentAnswers =
    body.answers === null || body.answers === undefined
      ? undefined
      : userInput(() => parseAnswers(body.answers, optionCounts));
  const decision = decideSubmission(session, sentAnswers, now);
  const alreadySubmitted = "このセッションは提出済みです";
  if (!decision.ok) throw new ApiError(409, alreadySubmitted);

  // 見直しチェックは採点に使わない。締め切り前に送られてきたときだけ、記録として保存する
  const flags =
    !decision.late && body.flags !== null && body.flags !== undefined
      ? userInput(() => parseFlags(body.flags, bodies.length))
      : session.flags;

  // ここで初めて正解・解説を読む（採点のため。返すのは採点のあと）
  const keys = getKeys(set.questionIds);
  const result = gradeSet(set.mode, bodies, keys, decision.answers);
  const durationSec = serverDurationSec(session.startedAt, session.minutes, now);

  const attemptId = crypto.randomUUID();
  const at = nowIso(now);
  const db = c.env.DB;

  /*
    batch の文に付ける条件。EXISTS (SELECT 1 FROM … WHERE …) ＝ 「WHERE に合う行が1行でもあれば真」という SQL の書き方。
    上で読んだ session を信じるのではなく、batch を実行するその時点の表を見て決めるので、
    読んでから書くまでの間に別の提出が済んでいても、ここで止まります。
    attemptId は、この呼び出しで作ったばかりの UUID なので、「その Attempt がある」＝「1. で足された」と言えます。
  */
  const stillInProgress =
    "EXISTS (SELECT 1 FROM ExamSession WHERE id = ? AND userId = ? AND status = 'in_progress')";
  const attemptAdded = "EXISTS (SELECT 1 FROM Attempt WHERE id = ?)";

  const results = await db.batch([
    // 1. 受験の結果。セッションがまだ解答中のときだけ足す
    insertRow(
      db,
      "Attempt",
      {
        id: attemptId,
        userId,
        setId: set.id,
        mode: set.mode,
        correctCount: result.correctCount,
        total: result.total,
        score: result.score,
        durationSec,
        byCategory: result.byCategory,
        late: decision.late,
        submittedAt: at,
      },
      at,
      stillInProgress,
      [session.id, userId],
    ),
    // 2. 問題ごとの記録。1. の Attempt が足されたときだけ足す（解答の記録の画面・解き直しで使う）
    ...result.questions.map((q) =>
      insertRow(
        db,
        "AnswerHistory",
        {
          id: crypto.randomUUID(),
          userId,
          questionId: q.questionId,
          attemptId,
          mode: set.mode,
          chosen: q.chosen,
          correct: q.correct,
          answeredAt: at,
          overcome: false,
        },
        at,
        attemptAdded,
        [attemptId],
      ),
    ),
    // 3. セッションを「提出済み」にする。まだ解答中のときだけ（2回目の提出は、ここでも何も変わらない）
    db
      .prepare(
        `UPDATE ExamSession SET status = 'submitted', answers = ?, flags = ?, updatedAt = ?
         WHERE id = ? AND userId = ? AND status = 'in_progress'`,
      )
      .bind(toSql(decision.answers), toSql(flags), at, session.id, userId),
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
    result,
    bodies,
    keys,
    durationSec,
    submittedAt: at,
  });
});

// ---------------------------------------------------------------
// submitGuestAttempt：ゲストの解答を採点する（保存しない。ゲストも可）
// ---------------------------------------------------------------

/**
 * 受け取る値：{ setId, answers, durationSec? }（durationSec はかかった時間〈秒〉。表示に使うだけ）
 * 返す値：{ setId, title, result, bodies, keys, durationSec, submittedAt, shareToken }
 *
 * ゲストが解けない回は、正解・解説を読む前に断ります。getSet で本文を断っていても、
 * この操作は直接呼べるので、ここでも確かめます（ルール2）。ログインしている人は、どの回も採点します。
 *
 * ゲストの時間の管理はブラウザで行い、結果も保存しないので、ここでは締め切りを確かめません（02-data-model.md 2-7）。
 *
 * ■ シェア用の署名つきトークン（M12。02-data-model.md 2-5）
 *   ゲストの結果はサーバーに保存しないので、あとで結果カード（createShareCard）を作るときに
 *   「本当にその点数だったか」を確かめられません。そこで、採点した結果の数値に秘密の鍵で署名したトークンを一緒に返し、
 *   createShareCard はその署名を確かめてからカードを作ります（lib/share-token.ts）。
 */
feExamRoutes.post("/submitGuestAttempt", async (c) => {
  const body = await readBody(c);
  const set = requireSet(body.setId);
  guardGuestSet(c.get("user") === null, set);

  const bodies = getBodies(set.questionIds);
  const answers = userInput(() => parseAnswers(body.answers, bodies.map((b) => b.optionCount)));
  const keys = getKeys(set.questionIds);
  const result = gradeSet(set.mode, bodies, keys, answers);

  /*
    かかった時間は表示に使うだけ。数でなければ 0 にし、極端な値は上限までにする。
    今の AppSync は整数しか通さなかったので、小数で届いたら四捨五入して、返す形を今と同じ（整数）にする
  */
  const sec = body.durationSec;
  const durationSec =
    typeof sec === "number" && Number.isFinite(sec) ? Math.min(Math.max(0, Math.round(sec)), MAX_GUEST_DURATION_SEC) : 0;

  const now = new Date();
  // 結果の数値（採点したこの操作が求めた値）に署名する。鍵は Worker の secret（コード・ログに書かない）
  const shareToken = signShareToken(
    { setId: set.id, mode: result.mode, score: result.score, correctCount: result.correctCount, total: result.total },
    shareSecret(c.env),
    now,
  );

  return c.json({
    setId: set.id,
    title: set.title,
    result,
    bodies,
    keys,
    durationSec,
    submittedAt: nowIso(now),
    shareToken,
  });
});

// ---------------------------------------------------------------
// getUserSession：本人のセッションを1件読む（ログイン）
// ---------------------------------------------------------------

/**
 * 今は画面が AppSync のモデル（client.models.ExamSession.get）を直接読んでいるので、その置きかえです
 * （apps/fe/src/lib/api.ts の getUserSession。解答画面を開き直したときの再開に使う）。
 *
 * 受け取る値：{ sessionId }
 * 返す値：{ id, setId, startedAt, deadline, answers, flags, current, status }。
 *         ないとき・他人のセッションのときは、どちらも null（状態番号は 200）。
 *         今の画面の getUserSession が「なければ null」なので、それに合わせています。
 */
feExamRoutes.post("/getUserSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  const s = await getOwnSession(c.env.DB, body.sessionId, userId);
  if (!s) return c.json(null);
  // 本人の未提出セッションだけ、再開に必要な本文を一緒に返す。
  const set = body.includeSet === true && s.status === "in_progress" ? requireSet(s.setId) : null;
  return c.json({
    set: set ? {
      id: set.id,
      title: set.title,
      minutes: set.minutes,
      mode: set.mode,
      bodies: getBodies(set.questionIds),
    } : undefined,
    id: s.id,
    setId: s.setId,
    startedAt: s.startedAt,
    deadline: s.deadline,
    answers: s.answers,
    flags: s.flags,
    current: s.current,
    status: s.status,
  });
});

// ---------------------------------------------------------------
// findInProgressSession：このセットで解答中の本人のセッションを探す（ログイン）
// ---------------------------------------------------------------

/**
 * 今は画面が AppSync のモデル（client.models.ExamSession.list）を直接読んでいるので、その置きかえです
 * （apps/fe/src/lib/api.ts の findInProgressSession。開始画面の「続きから再開」に使う）。
 *
 * 受け取る値：{ setId }
 * 返す値：{ id }（いちばん新しく始めたもの）か null
 *
 * 今の AppSync の list は、どれが先頭に来るか決まっていませんでした。ここでは startedAt の新しい順に並べて、
 * いちばん新しいもの（＝直前まで解いていたもの）を返します。
 */
feExamRoutes.post("/findInProgressSession", async (c) => {
  const userId = userIdOf(c);
  const body = await readBody(c);
  if (typeof body.setId !== "string") throw new ApiError(400, "セットの指定が正しくありません");

  // ORDER BY startedAt DESC ＝ 始めた時刻の新しい順に並べる。LIMIT 1 ＝ その先頭の1行だけを読む
  const row = await c.env.DB.prepare(
    `SELECT id FROM ExamSession
     WHERE userId = ? AND setId = ? AND status = 'in_progress'
     ORDER BY startedAt DESC LIMIT 1`,
  )
    .bind(userId, body.setId)
    .first<{ id: string }>();
  return c.json(row ? { id: row.id } : null);
});

// ---------------------------------------------------------------
// listInProgressSessions：本人の、解いている途中の回の一覧（ログイン）
// ---------------------------------------------------------------

/**
 * ホームの「あなたの欄」の「続きから」と、マイページの「解いている途中」に使います（2026-12-06）。
 * 前は画面が「次の模擬試験」など決めた回だけを findInProgressSession で聞いていたので、
 * ほかの回を途中まで解いていても出せませんでした。この操作は、本人の途中の回を全部まとめて返します。
 *
 * 受け取る値：なし（だれの分かは、ログインの印で決める。本文は読まない）
 * 返す値：InProgressItem の配列（apps/fe/shared/in-progress.ts。最後に触った日時の新しい順）
 *
 * ■ 返すのは数だけ
 *   答えた問題の数と全部の問題の数だけで、選んだ答えの中身・正解・解説は返しません（lib/in-progress.ts の説明）。
 */
feExamRoutes.post("/listInProgressSessions", async (c) => {
  // ゲストはここで 401（userIdOf がログインの印を確かめる）
  const userId = userIdOf(c);
  return c.json(await listFeInProgress(c.env.DB, userId));
});
