-- ================================================================
-- D1 の表を作る（Cloudflare 移行の CF-2。docs/spec/14-cloudflare-migration.md の4章）
-- ================================================================
-- 今の Amplify のモデル（apps/fe/amplify/data/resource.ts）を、SQL の表に1つずつ写します。
-- このファイルは wrangler d1 migrations apply で1回だけ流れます（流したことは D1 の中の d1_migrations の表に残る）。
-- 一度流したファイルは書き換えません。表を変えるときは 0002_….sql のように新しいファイルを足します。
--
-- 写し方の決まり：
--   - 表の名前・項目の名前は、今のモデルと同じにする（記録を移すときに、名前を読みかえずに済むように。CF-9）
--   - id … 今の DynamoDB の id をそのまま入れる（UUID か、"<sub>#<日付>" などの決まった形）
--   - userId … 今の Cognito の sub。新しい認証（CF-3。Better Auth）でも、利用者の ID は同じ sub にする
--   - 日時 … ISO 8601 の文字列（"2026-12-02T09:30:00.000Z"）。文字列のまま並べても時刻の順になる
--   - 真偽値 … SQLite には真偽の型がないので INTEGER の 0・1（CHECK で 0・1 以外を断る）
--   - JSON の項目（answers・byDomain など）… TEXT に JSON の文字列で入れる（CHECK の json_valid で形の崩れを断る）
--   - 決まった値だけの項目（status・mode など）… CHECK で、知らない値を断る
--   - createdAt・updatedAt … Amplify が自動で付けていた項目。移した記録にもあるので残す
--
-- 「本人の行だけを読む・書く」の決まりは、表ではなく API の中で守ります（WHERE userId = ? に、
-- ログインの情報から取り出した ID だけを入れる。画面から届いた ID は使わない。今の requireSub と同じ）。
--
-- 写さないモデル：
--   - Question・QuestionKey・ExamSet … 基本情報の問題も、AWS AI・CLF・SAA と同じく API の Worker に同梱する
--     （投入の手順が要らず、問題を直したら出し直すだけになる。CF-4 で作る）
--   - Entitlement・ProcessedStripeEvent・PassPurchase … 有料のころの表。2026-11-16 から使っておらず、
--     Stripe のコードも今は書き直さない（計画書の D8）。また有料にするときに表を足す
--   - 利用者の表（user・session など）… CF-3 で、Better Auth の表として 0002 で足す

-- ----------------------------------------------------------------
-- 基本情報 科目B
-- ----------------------------------------------------------------

-- 解答中のセッション。書くのは API だけ（本人が deadline や setId を書き換えて、時間を延ばせないように）
CREATE TABLE ExamSession (
  id        TEXT PRIMARY KEY,
  userId    TEXT NOT NULL,
  setId     TEXT NOT NULL,
  mode      TEXT CHECK (mode IN ('mock', 'practice')),
  startedAt TEXT NOT NULL,
  minutes   INTEGER,                                   -- 選んだ試験時間（分）。制限なしなら NULL
  deadline  TEXT,                                      -- 終了時刻。制限なしなら NULL
  answers   TEXT NOT NULL CHECK (json_valid(answers)), -- 出題順の解答の配列の JSON（例：["ア", null, …]）
  flags     TEXT NOT NULL CHECK (json_valid(flags)),   -- 出題順の見直しチェックの配列の JSON（例：[false, true, …]）
  current   INTEGER,                                   -- 今開いている問題の番号
  status    TEXT CHECK (status IN ('in_progress', 'submitted')),
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX examSessionsByUserId ON ExamSession (userId);

-- 受験1回分の結果
CREATE TABLE Attempt (
  id           TEXT PRIMARY KEY,
  userId       TEXT NOT NULL,
  setId        TEXT NOT NULL,
  mode         TEXT CHECK (mode IN ('mock', 'practice')),
  correctCount INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  score        INTEGER,
  durationSec  INTEGER NOT NULL,
  byCategory   TEXT NOT NULL CHECK (json_valid(byCategory)),
  late         INTEGER CHECK (late IN (0, 1)),          -- 締め切りを過ぎて届き、保存済みの解答で採点したか
  submittedAt  TEXT NOT NULL,
  createdAt    TEXT NOT NULL,
  updatedAt    TEXT NOT NULL
);
CREATE INDEX attemptsByUserIdAndSubmittedAt ON Attempt (userId, submittedAt);

-- 問題ごとの解答の記録（苦手分野・間違えた問題の復習・学習日記に使う）
CREATE TABLE AnswerHistory (
  id         TEXT PRIMARY KEY,
  userId     TEXT NOT NULL,
  questionId TEXT NOT NULL,
  attemptId  TEXT,                                     -- 1問ずつのモードの記録には、受験の回がないので NULL
  mode       TEXT NOT NULL,
  chosen     TEXT,
  correct    INTEGER NOT NULL CHECK (correct IN (0, 1)),
  timeSec    INTEGER,
  answeredAt TEXT NOT NULL,
  overcome   INTEGER CHECK (overcome IN (0, 1)),
  createdAt  TEXT NOT NULL,
  updatedAt  TEXT NOT NULL
);
CREATE INDEX answerHistoriesByUserIdAndAnsweredAt ON AnswerHistory (userId, answeredAt);
CREATE INDEX answerHistoriesByAttemptId ON AnswerHistory (attemptId);

-- ----------------------------------------------------------------
-- 利用者ごとの設定・連続学習日数・学習日記（試験をまたいで1つ）
-- ----------------------------------------------------------------

-- 利用者の設定。id は利用者の ID（sub）と同じ（1人1件）
CREATE TABLE UserSettings (
  id        TEXT PRIMARY KEY,
  userId    TEXT NOT NULL UNIQUE,
  examDate  TEXT,                                      -- 受験日 "YYYY-MM-DD"
  fontScale INTEGER,                                   -- 問題文の文字の大きさ（%）
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

-- 連続学習日数と、誤り報告の連続投稿の制限に使う値。id は利用者の ID（sub）と同じ（1人1件）
CREATE TABLE UserStats (
  id            TEXT PRIMARY KEY,
  userId        TEXT NOT NULL UNIQUE,
  currentStreak INTEGER,
  longestStreak INTEGER,
  lastStudyDate TEXT,                                  -- 最後に学習した日（日本の日付）
  lastReportAt  TEXT,                                  -- 最後に誤り報告をした時刻
  reportDay     TEXT,                                  -- reportCount を数えている日（日本の日付）
  reportCount   INTEGER,
  createdAt     TEXT NOT NULL,
  updatedAt     TEXT NOT NULL
);

-- 学習日記。id は "<sub>#<日付>"。1人1日1件（UNIQUE で、同じ日の2件めを断る）
CREATE TABLE StudyDiary (
  id        TEXT PRIMARY KEY,
  userId    TEXT NOT NULL,
  date      TEXT NOT NULL,                             -- 日本の日付 "YYYY-MM-DD"
  minutes   INTEGER,
  mood      TEXT CHECK (mood IN ('good', 'normal', 'hard')),
  memo      TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  UNIQUE (userId, date)
);

-- ----------------------------------------------------------------
-- 誤り報告・評価・シェア・SNS の投稿
-- ----------------------------------------------------------------

-- 誤り報告。退会しても消さず、userId を "deleted" に置きかえて内容だけ残す（05-operations.md 5章）
CREATE TABLE Report (
  id         TEXT PRIMARY KEY,
  userId     TEXT NOT NULL,
  questionId TEXT NOT NULL,
  category   TEXT CHECK (category IN ('wrong_answer', 'unclear', 'typo', 'other')),
  comment    TEXT,
  status     TEXT CHECK (status IN ('open', 'in_progress', 'done')),
  createdAt  TEXT NOT NULL,
  updatedAt  TEXT NOT NULL
);
CREATE INDEX reportsByUserId ON Report (userId);
CREATE INDEX reportsByCreatedAt ON Report (createdAt);  -- 管理画面で新しい順に並べるため

-- 問題の評価。id は "<sub>#<問題ID>"（1人1問1件）
CREATE TABLE Rating (
  id         TEXT PRIMARY KEY,
  userId     TEXT NOT NULL,
  questionId TEXT NOT NULL,
  score      INTEGER NOT NULL,
  createdAt  TEXT NOT NULL,
  updatedAt  TEXT NOT NULL,
  UNIQUE (userId, questionId)
);
CREATE INDEX ratingsByQuestionId ON Rating (questionId); -- 管理画面で問題ごとの平均を出すため

-- シェア用のカード。だれでも id で1件だけ読める（一覧は作らない）。userId は公開されるので持たない
CREATE TABLE ShareCard (
  id           TEXT PRIMARY KEY,
  mode         TEXT NOT NULL,
  score        INTEGER,
  correctCount INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  streak       INTEGER,
  daysToExam   INTEGER,
  ttl          INTEGER,                                -- この時刻（UNIX 時間の秒）を過ぎたら、定期実行（CF-7）が消す
  createdAt    TEXT NOT NULL,
  updatedAt    TEXT NOT NULL
);
CREATE INDEX shareCardsByTtl ON ShareCard (ttl);

-- SNS への投稿の記録。id は "<platform>#<問題ID>"
CREATE TABLE SnsPostLog (
  id         TEXT PRIMARY KEY,
  platform   TEXT CHECK (platform IN ('x', 'instagram')),
  questionId TEXT NOT NULL,
  postedAt   TEXT NOT NULL,
  postId     TEXT,
  type       TEXT CHECK (type IN ('question', 'answer')),
  createdAt  TEXT NOT NULL,
  updatedAt  TEXT NOT NULL
);

-- ----------------------------------------------------------------
-- AWS 認定 AI プラクティショナー（AWS AI）
-- ----------------------------------------------------------------

CREATE TABLE AifSession (
  id        TEXT PRIMARY KEY,
  userId    TEXT NOT NULL,
  setId     TEXT NOT NULL,
  startedAt TEXT NOT NULL,
  minutes   INTEGER,
  deadline  TEXT,
  answers   TEXT NOT NULL CHECK (json_valid(answers)), -- { 問題ID: ["A", "C"] } の JSON
  status    TEXT CHECK (status IN ('in_progress', 'submitted')),
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX aifSessionsByUserId ON AifSession (userId);

CREATE TABLE AifAttempt (
  id           TEXT PRIMARY KEY,
  userId       TEXT NOT NULL,
  setId        TEXT NOT NULL,
  mode         TEXT CHECK (mode IN ('mock', 'practice')),
  correctCount INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  rate         INTEGER NOT NULL,                       -- 正答率（0〜100）
  durationSec  INTEGER NOT NULL,
  byDomain     TEXT NOT NULL CHECK (json_valid(byDomain)),
  late         INTEGER CHECK (late IN (0, 1)),
  submittedAt  TEXT NOT NULL,
  createdAt    TEXT NOT NULL,
  updatedAt    TEXT NOT NULL
);
CREATE INDEX aifAttemptsByUserIdAndSubmittedAt ON AifAttempt (userId, submittedAt);

CREATE TABLE AifAnswerHistory (
  id         TEXT PRIMARY KEY,
  userId     TEXT NOT NULL,
  questionId TEXT NOT NULL,
  attemptId  TEXT,
  mode       TEXT NOT NULL,                            -- "mock" / "practice" / "single"
  chosen     TEXT,                                     -- "A" や "A,C"
  correct    INTEGER NOT NULL CHECK (correct IN (0, 1)),
  answeredAt TEXT NOT NULL,
  createdAt  TEXT NOT NULL,
  updatedAt  TEXT NOT NULL
);
CREATE INDEX aifAnswerHistoriesByUserIdAndAnsweredAt ON AifAnswerHistory (userId, answeredAt);
CREATE INDEX aifAnswerHistoriesByAttemptId ON AifAnswerHistory (attemptId);

-- ----------------------------------------------------------------
-- AWS 認定（CLF・SAA）。1つの表に複数の試験の記録が入るので、どの行にも試験の ID（exam）を持たせる。
-- 索引は (userId, exam, …) にして、「その人の、その試験の記録」をすぐに読めるようにする
-- ----------------------------------------------------------------

CREATE TABLE CertSession (
  id        TEXT PRIMARY KEY,
  exam      TEXT NOT NULL,                             -- "clf" | "saa"（受け付ける値は API が cert-core で確かめる）
  userId    TEXT NOT NULL,
  setId     TEXT NOT NULL,
  startedAt TEXT NOT NULL,
  minutes   INTEGER,
  deadline  TEXT,
  answers   TEXT NOT NULL CHECK (json_valid(answers)),
  status    TEXT CHECK (status IN ('in_progress', 'submitted')),
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE INDEX certSessionsByUserIdAndExam ON CertSession (userId, exam);

CREATE TABLE CertAttempt (
  id           TEXT PRIMARY KEY,
  exam         TEXT NOT NULL,
  userId       TEXT NOT NULL,
  setId        TEXT NOT NULL,
  mode         TEXT CHECK (mode IN ('mock', 'practice')),
  correctCount INTEGER NOT NULL,
  total        INTEGER NOT NULL,
  rate         INTEGER NOT NULL,
  durationSec  INTEGER NOT NULL,
  byDomain     TEXT NOT NULL CHECK (json_valid(byDomain)),
  late         INTEGER CHECK (late IN (0, 1)),
  submittedAt  TEXT NOT NULL,
  createdAt    TEXT NOT NULL,
  updatedAt    TEXT NOT NULL
);
CREATE INDEX certAttemptsByUserIdExamAndSubmittedAt ON CertAttempt (userId, exam, submittedAt);

CREATE TABLE CertAnswerHistory (
  id         TEXT PRIMARY KEY,
  exam       TEXT NOT NULL,
  userId     TEXT NOT NULL,
  questionId TEXT NOT NULL,
  attemptId  TEXT,
  mode       TEXT NOT NULL,
  chosen     TEXT,
  correct    INTEGER NOT NULL CHECK (correct IN (0, 1)),
  answeredAt TEXT NOT NULL,
  createdAt  TEXT NOT NULL,
  updatedAt  TEXT NOT NULL
);
CREATE INDEX certAnswerHistoriesByUserIdExamAndAnsweredAt ON CertAnswerHistory (userId, exam, answeredAt);
CREATE INDEX certAnswerHistoriesByAttemptId ON CertAnswerHistory (attemptId);
