/*
  ================================================================
  基本情報の「1問ずつ」「解き直し」「今日のおすすめ問題」の操作（Cloudflare 移行の CF-4）
  ================================================================
  今の AWS の Lambda を、D1（SQL のデータベース）と同梱の問題（lib/fe-content.ts）に書き直したものです。

    操作（POST /v1/<名前>）     だれが呼べるか        今の Lambda（apps/fe/amplify/functions/…）
    getQuestions               ログインしている人    get-questions          1問ずつモードの問題（最大10問）
    submitSingle               ログインしている人    submit-single          1問ずつ・解き直しの採点と記録
    getRetryQuestions          ログインしている人    get-retry-questions    間違えた問題の解き直し（最大10問）
    getDailyQuestion           ゲストも呼べる        get-daily-question     今日のおすすめ問題の本文
    submitDailyQuestion        ゲストも呼べる        submit-daily-question  今日のおすすめ問題の採点（記録しない）

  返す形は、今の Lambda が返していた値と同じです（画面の書き換え〈CF-6〉を小さくするため）。
  選び方・並べ方・形の確かめは、今までどおり apps/fe/shared の純粋な関数（単体テストあり）に任せ、
  このファイルは「材料を読む・記録を書く・結果を組み立てる」だけを受け持ちます。

  ■ 正解・解説を先に送らない（CLAUDE.md の「絶対に守るルール」1）
    問題を返す操作（getQuestions・getRetryQuestions・getDailyQuestion）は、本文（getBodies）だけを返し、
    正解・解説（getKeys）は読みもしません。正解・解説を読むのは、採点の操作が「答えを受け取り、形を確かめたあと」だけです。

  ■ だれの記録か（CLAUDE.md の「絶対に守るルール」2）
    だれの記録を読む・書くかは、ログインの印から取り出した ID（userIdOf(c)・c.get("user")）だけで決めます。
    本文に userId などが入っていても使いません（使うと、他人の ID を名乗って、その人の記録を読み書きできてしまうため）。

  ■ 問題 ID を画面から受け取ってよい理由
    セットの採点（submitAttempt）は、問題 ID の一覧を画面から受け取りません。受け取ると、解いてよくない問題の
    正解を聞き出せてしまうためです（docs/spec/02-data-model.md 2-4）。
    1問ずつモードは、プールのすべての問題が対象です（2026-11-16 に有料プランをやめ、すべて無料にした）。
    ログインしている人はどの問題の解説を見てもよいので、submitSingle は問題 ID を受け取ります。
    ゲストも呼べる submitDailyQuestion だけは、「今日のおすすめ問題か」をサーバーで確かめてから採点します（下の説明）。
*/

import { Hono } from "hono";

import { parseAnswers } from "../../../fe/shared/answers";
import {
  acceptedPoolQuestionIds,
  chooseDailyQuestion,
  DAILY_NOT_ACCEPTED_MESSAGE,
  dailyPool,
  dailyPoolSetIds,
  todayResultOf,
  type DailyQuestionResponse,
} from "../../../fe/shared/daily-question";
import { addDays, jstDate } from "../../../fe/shared/date";
import {
  applySingleOrder,
  countPool,
  matchesFilter,
  orderForSingle,
  parseFilter,
  parseShuffle,
  parseSingleOrder,
  retryQuestionIds,
  rowsToOvercome,
  SINGLE_BATCH_SIZE,
  type HistoryRow,
  type QuestionMeta,
} from "../../../fe/shared/single-mode";
import type { Choice, QuestionBody, QuestionKey } from "../../../fe/shared/types/question";
import type { AppEnv } from "../env";
import { userIdOf } from "../lib/auth";
import { insertRow, nowIso } from "../lib/db";
import { ApiError, userInput } from "../lib/errors";
import { getBodies, getExamSet, getKeys, listQuestionMetas, questionExists } from "../lib/fe-content";
import { listHistory, markOvercomeStatements } from "../lib/fe-records";
import { readBody } from "../lib/request";
import { recordStudyDaySafely } from "../lib/streak";

export const feSingleRoutes = new Hono<AppEnv>();

/** 採点の結果（submitSingle・submitDailyQuestion が返す形。今の Lambda と同じ） */
type SingleGraded = {
  questionId: string;
  correct: boolean;
  chosen: Choice;
  answer: Choice;
  /** 正解・解説（採点のあとにだけ返す） */
  key: QuestionKey;
  /** この解答で「克服済み」にした記録があったか（submitDailyQuestion ではいつも false） */
  overcame: boolean;
};

// ---------------------------------------------------------------
// 共通の部品
// ---------------------------------------------------------------

/**
 * 今日のおすすめ問題の「範囲の問題」を読む（今の _lib/daily-pool.ts の loadDailyPool を、同梱の問題から読む形に直したもの）。
 *
 * 範囲＝ゲストが解ける模擬試験の回（今は第1〜3回。shared/daily-question.ts の dailyPoolSetIds）に入っている問題。
 * getDailyQuestion（問題を選ぶ）と submitDailyQuestion（今日の問題かを確かめる）の両方が、同じ範囲を使う必要があるので、
 * 1か所にまとめています（2か所で書くと、片方だけ直して食い違うおそれがあるため）。
 * 同梱の問題から読むので、DB への問い合わせはなく、すぐに値が返ります（async にしていません）。
 *
 * @returns 範囲の問題 ID の一覧（ID の順。重なりなし）。同梱ファイルにないセットは飛ばす
 */
function loadDailyPool(): string[] {
  const sets = dailyPoolSetIds().map((id) => getExamSet(id));
  return dailyPool(sets.filter((s) => s !== undefined));
}

/**
 * 選んだ答え（「ア」〜「コ」）を確かめる。submitSingle・submitDailyQuestion で共通。
 *
 * 形の確かめは、今の Lambda と同じ shared/answers.ts の parseAnswers に任せます
 * （1問分の解答を、長さ1の配列として確かめる）。その問題の選択肢の数を超える記号（4択で「オ」など）は断ります。
 *
 * @param raw 画面から届いた答え（本文の chosen）
 * @param body 問題の本文（選択肢の数 optionCount を使う）
 * @returns 確かめた答え
 * @throws ApiError(400) 形が正しくない・選択肢の範囲の外・答えを選んでいない
 */
function parseChosen(raw: unknown, body: QuestionBody): Choice {
  const [chosen] = userInput(() => parseAnswers([raw], [body.optionCount]));
  if (chosen === null) throw new ApiError(400, "答えを選んでください");
  return chosen;
}

/**
 * 問題 ID を確かめ、その問題の本文を返す（submitSingle で使う）。
 * 今の Lambda は、ない問題 ID だと getBodies のエラー（中身は画面に出ない）になっていました。
 * ここでは「見つかりません」（404）と分かる形で返します。
 *
 * @param raw 画面から届いた問題 ID
 * @returns 問題 ID と本文
 * @throws ApiError(404) 文字列でない・プールにない
 */
function findQuestion(raw: unknown): { questionId: string; body: QuestionBody } {
  if (typeof raw !== "string" || !questionExists(raw)) throw new ApiError(404, "問題が見つかりません");
  const [body] = getBodies([raw]);
  return { questionId: raw, body };
}

// ---------------------------------------------------------------
// getQuestions：1問ずつモードの問題を返す（ログインしている人）
// ---------------------------------------------------------------

/*
  受け取るもの：絞り込みの条件（category・subCategory・difficulty・subCategories・difficulties。どれも省略できる）と、
    出し方（order。recommended＝おすすめ順・random＝ランダム・unanswered＝未解答だけ・wrong＝前回まちがえた問題だけ。省略はおすすめ順）
    未解答の問題の順番（shuffle。true＝ランダム・false＝順番どおり。省略は順番どおり。2026-12-06。
    おすすめ順・未解答だけのときだけ使い、ほかの出し方では使わない〈shared/single-mode.ts の applySingleOrder〉）
  返すもの：
    total     … 条件に合う問題の数
    counts    … そのうち、未解答・前回まちがえた・前回正解した の数
    questions … 出す順に、先頭から最大10問の { body: 本文, progress: その人の状況 }（正解・解説は含まない）
    pool      … プール全体の、細かい分野ごと・難易度ごとの問題の数（画面のチェックの枠の横に出す。分類の数だけ）

  ■ 出す順番
    その人の解答の記録（AnswerHistory）から、未解答 → 前回まちがえた → 前回正解した の順にします
    （計算は shared/single-mode.ts の orderForSingle）。10問を解き終えたら、画面がもう一度呼び、
    解いた結果を反映した順番で次の10問を受け取ります。

  ■ 条件をサーバーで確かめる
    条件は画面から自由に送れるので、決まった値（分野・細かい分野・難易度の一覧）かどうかを parseFilter が1つずつ確かめます
    （CLAUDE.md の「絶対に守るルール」2）。ここで使う値は、同梱の問題の絞り込みにだけ使い、SQL には入れません。
*/
feSingleRoutes.post("/getQuestions", async (c) => {
  // 最初にログインしているかを確かめる（ゲストなら、ここで 401 になり、何も読まない）
  const userId = userIdOf(c);
  const body = await readBody(c);

  // 条件は画面から届いた値なので、決まった値かどうかを確かめてから使う（違えば 400）
  const filter = userInput(() =>
    parseFilter({
      category: body.category,
      subCategory: body.subCategory,
      difficulty: body.difficulty,
      subCategories: body.subCategories,
      difficulties: body.difficulties,
    }),
  );
  const howToOrder = parseSingleOrder(body.order);
  if (howToOrder === null) throw new ApiError(400, "出し方の指定が正しくありません");
  // 未解答の問題の順番も、true・false（と省略）だけを受け付ける（画面から届く値は書き換えられるため）
  const shuffleUnanswered = parseShuffle(body.shuffle);
  if (shuffleUnanswered === null) throw new ApiError(400, "未解答の問題の順番の指定が正しくありません");

  // 問題の分類は同梱のファイルから（すぐ返る）、本人の記録は D1 から読む
  const metas = listQuestionMetas();
  const history = await listHistory(c.env.DB, userId);
  const order = orderForSingle(
    metas.filter((q) => matchesFilter(q, filter)),
    history,
  );

  // 数（total・counts）は条件に合う問題全体のまま、出す問題だけを出し方に合わせる
  const first = applySingleOrder(order, howToOrder, shuffleUnanswered).slice(0, SINGLE_BATCH_SIZE);
  const bodies = getBodies(first.map((x) => x.id));

  return c.json({
    total: order.length,
    counts: {
      unanswered: order.filter((x) => x.progress === "unanswered").length,
      wrong: order.filter((x) => x.progress === "wrong").length,
      correct: order.filter((x) => x.progress === "correct").length,
    },
    questions: bodies.map((b, i) => ({ body: b, progress: first[i].progress })),
    pool: countPool(metas),
  });
});

// ---------------------------------------------------------------
// submitSingle：1問ずつモード・解き直しの採点（ログインしている人）
// ---------------------------------------------------------------

/*
  受け取るもの：questionId（問題 ID）、chosen（選んだ答え「ア」〜「コ」）
  返すもの：{ questionId, correct, chosen, answer, key（正解・解説）, overcame（克服済みにした記録があったか） }

  ■ 保存するもの
    - 解答の記録（AnswerHistory）を1行。mode は "single"、受験（attemptId）はなし（NULL）
    - 正解したら、その問題の「まちがえたまま克服していない」記録を、すべて overcome = 1 にする
      （「間違えた問題の解き直し」の対象から外れる。docs/spec/03-features.md 3章）
    - 連続学習日数（UserStats）を更新する（lib/streak.ts。失敗しても採点の結果は返す）

  ■ 記録を足すのと、克服済みにするのを、1回の batch で
    D1 の batch（いくつかの SQL の文を、1つのトランザクション＝「全部成功するか、全部取り消すか」で実行するしくみ）に
    まとめます。今の Lambda は、記録を足したあとに別の書き込みで克服済みにしていたので、
    途中で失敗すると「正解の記録はあるのに、解き直しの対象から外れていない」ことがありました。batch ならそうなりません。
*/
feSingleRoutes.post("/submitSingle", async (c) => {
  const userId = userIdOf(c);
  const input = await readBody(c);

  // 1. 問題があるか、選んだ答えがその問題の選択肢の範囲か（どちらも、正解を読む前に確かめる）
  const { questionId, body } = findQuestion(input.questionId);
  const chosen = parseChosen(input.chosen, body);

  // 2. ここまで確かめてから、正解・解説を読んで採点する
  const [key] = getKeys([questionId]);
  const correct = chosen === key.answer;
  const now = new Date();
  const at = nowIso(now);

  // 3. 正解なら、克服済みにする記録を選ぶ（本人の記録だけを読むので、他人の記録は選ばれない）
  const overcomeIds = correct ? rowsToOvercome(await listHistory(c.env.DB, userId), questionId) : [];

  // 4. 解答の記録を足し、克服済みにする（1回の batch。上の説明）
  const db = c.env.DB;
  await db.batch([
    insertRow(
      db,
      "AnswerHistory",
      {
        id: crypto.randomUUID(), // 記録の ID（推測できない、ぶつからない ID。Workers に最初からある関数）
        userId, // ログインの印から取り出した ID（本文の userId は使わない）
        questionId,
        attemptId: null,
        mode: "single",
        chosen,
        correct,
        answeredAt: at,
        overcome: false,
      },
      at,
    ),
    ...markOvercomeStatements(db, overcomeIds, userId, at),
  ]);

  // 5. 今日学習したことを記録する（連続学習日数。解答の記録を保存したあとに行う）
  await recordStudyDaySafely(db, userId, now);

  const graded: SingleGraded = {
    questionId,
    correct,
    chosen,
    answer: key.answer,
    key,
    overcame: overcomeIds.length > 0,
  };
  return c.json(graded);
});

// ---------------------------------------------------------------
// getRetryQuestions：間違えた問題の解き直し（ログインしている人）
// ---------------------------------------------------------------

/*
  受け取るもの：なし（だれの記録かは、ログインの印で決める）
  返すもの：
    total     … 解き直しの対象（まちがえたまま、まだ克服していない問題）の数
    questions … 出す順に、先頭から最大10問の本文（正解・解説は含まない）

  対象の決め方は shared/single-mode.ts の retryQuestionIds です。
  採点は 1問ずつモードと同じ submitSingle で行い、正解すると「克服済み」になって対象から外れます。
*/
feSingleRoutes.post("/getRetryQuestions", async (c) => {
  const userId = userIdOf(c);
  const ids = retryQuestionIds(await listHistory(c.env.DB, userId));
  /*
    プールから外した問題（廃棄など）の記録が残っていることがあるので、見つからない問題は飛ばします（getBodies の allowMissing）。
    そのぶん10問より少なくなることがありますが、画面は「もう一度読む」で続きを受け取れます。
  */
  const bodies = getBodies(ids.slice(0, SINGLE_BATCH_SIZE), true);
  return c.json({ total: ids.length, questions: bodies });
});

// ---------------------------------------------------------------
// getDailyQuestion：今日のおすすめ問題の本文（ゲストも呼べる）
// ---------------------------------------------------------------

/*
  受け取るもの：なし（だれの分かは、ログインの印で決める。ゲストは null）
  返すもの：shared/daily-question.ts の DailyQuestionResponse
    （今日の日付、選んだ理由〈苦手分野から weak／範囲から daily〉、苦手分野の名前、問題の本文、今日すでに解いたか）

  ■ 選び方
    shared/daily-question.ts の chooseDailyQuestion に任せます（決まりはそちらの先頭の説明）。
    ここでは、そのための材料（範囲の問題・その人の解答の記録・全問題の分類）を読むだけです。

  ■ 正解・解説は返さない
    この操作では getKeys を呼びません。採点は、ログインした人は submitSingle、ゲストは submitDailyQuestion が行います
    （CLAUDE.md の「絶対に守るルール」1）。

  ■ 「今日」はサーバーの時計で決める
    画面から日付を受け取ると、日付を書き換えて別の日の問題（＝ゲストが採点できる問題）を探せてしまうので、
    日付はここで jstDate(new Date())（日本の日付）から求めます。
*/
feSingleRoutes.post("/getDailyQuestion", async (c) => {
  const userId = c.get("user")?.id ?? null; // ゲストなら null（ログインは必須にしない）
  const today = jstDate(new Date());

  /*
    材料を読む。ゲストは記録がないので、解答の記録と全問題の分類は読まない（範囲だけで決まるため）。
    範囲の問題は、ログインした人でも「記録が10問未満」「苦手分野に候補がない」ときに使うので、いつも読みます。
  */
  let history: HistoryRow[] = [];
  let metas: QuestionMeta[] = [];
  if (userId) {
    history = await listHistory(c.env.DB, userId);
    metas = listQuestionMetas();
  }
  const pool = loadDailyPool();

  const pick = chooseDailyQuestion({ today, sub: userId, history, metas, pool });
  // 範囲が空のときだけ起きる（同梱の問題にセットが入っていない＝データの誤り）。今の Lambda と同じ文言で返す
  if (!pick) throw new ApiError(404, "今日のおすすめ問題を用意できませんでした。時間をおいて、もう一度開いてください。");

  const [question] = getBodies([pick.questionId]);
  const response: DailyQuestionResponse = {
    date: today,
    reason: pick.reason,
    subCategory: pick.subCategory,
    question,
    todayResult: userId ? todayResultOf(history, pick.questionId, today) : null,
  };
  return c.json(response);
});

// ---------------------------------------------------------------
// submitDailyQuestion：今日のおすすめ問題の採点（ゲストも呼べる。記録しない）
// ---------------------------------------------------------------

/*
  受け取るもの：questionId（問題 ID）、chosen（選んだ答え「ア」〜「コ」）
  返すもの：submitSingle と同じ形（overcame はいつも false）
    ログインしている人は、ふだんは submitSingle で採点して記録を残します。この操作を呼んでもかまいませんが、記録は残りません。

  ■ なぜ「今日の問題か」を確かめるのか（セキュリティ）
    問題 ID を画面から受け取るので、確かめずに採点すると、ゲストが問題 ID を書き換えて呼ぶだけで、
    ログインしないと解けない回（模擬試験 第4回など）の正解・解説を1問ずつ聞き出せてしまいます。
    そこで、サーバーで「今日（または昨日）の範囲の問題」を求め直し、それ以外の問題は、
    本文も正解・解説も読む前に断ります（CLAUDE.md の「絶対に守るルール」1・2）。
    昨日の問題も受け付けるのは、日本の 0 時をまたいで解いた人の解答を断らないためです。
    範囲の問題は、ゲストがもともと模擬試験 第1〜3回で解説まで見られる問題なので、見せてよい問題です
    （2026-11-22 開発者の決定：ゲストにも解説を見せる）。

  ■ 保存しないもの
    ゲストはだれか分からないので、解答の記録・連続学習日数は保存しません（この操作は DB に書きません）。
*/
feSingleRoutes.post("/submitDailyQuestion", async (c) => {
  const input = await readBody(c);

  // 1. 今日（または昨日）のおすすめ問題か。違えば、正解・解説を読む前に断る（403 ＝ この問題は採点できない）
  const today = jstDate(new Date());
  const accepted = acceptedPoolQuestionIds(loadDailyPool(), today, addDays(today, -1));
  const questionId = input.questionId;
  if (typeof questionId !== "string" || !accepted.has(questionId)) throw new ApiError(403, DAILY_NOT_ACCEPTED_MESSAGE);

  // 2. 選んだ答えが、その問題の選択肢の範囲か
  const [body] = getBodies([questionId]);
  const chosen = parseChosen(input.chosen, body);

  // 3. ここまで確かめてから、正解・解説を読んで採点する
  const [key] = getKeys([questionId]);
  const graded: SingleGraded = {
    questionId,
    correct: chosen === key.answer,
    chosen,
    answer: key.answer,
    key,
    overcame: false,
  };
  return c.json(graded);
});
