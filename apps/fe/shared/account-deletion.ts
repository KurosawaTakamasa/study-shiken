/*
  ================================================================
  退会（アカウントの削除）の、純粋な判定と小さな道具 ── docs/spec/05-operations.md 5章
  ================================================================
  退会の Lambda（amplify/functions/delete-account/handler.ts）が使う、
  「AWS に問い合わせずに決められること」をここにまとめています。
  純粋な関数（同じ入力なら必ず同じ結果を返し、外の世界を変えない関数）にしておくと、
  Vitest の単体テストで、決まった入力に対する答えを確かめられるからです（account-deletion.test.ts）。

  索引の名前の一覧（USER_ID_INDEX）もここに置きます。
  Lambda（amplify/functions/_lib/user-data-db.ts）と、権限を組み立てる amplify/backend.ts の両方が使うので、
  1か所にまとめておけば、片方だけ書き換えて「権限のない索引を検索して失敗する」ことを防げるためです。
  ただの値（定数）で、AWS の道具を読み込まないので、どちらからでも安全に import できます。
*/

/**
 * 配列を、決まった件数ずつの小分けにする。
 * DynamoDB の BatchWrite（まとめて書く・消す命令）は、1回に25件までしか受け付けないので、
 * 消す項目の一覧を25件ずつに分けるのに使います。
 *
 * @param items 元の配列（変更しない）
 * @param size 1つの小分けの件数（1以上）
 * @returns 小分けにした配列の配列。items が空なら空の配列
 */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (!Number.isInteger(size) || size < 1) throw new Error("chunk の size は1以上の整数にしてください");
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

/**
 * userId の索引（GSI）の名前（モデルの名前 → 索引の名前）。
 * GSI（グローバルセカンダリインデックス）＝ id 以外の項目（ここでは userId）で検索できるようにする、テーブルの索引。
 *
 * 名前は、Amplify が amplify/data/resource.ts の secondaryIndexes から自動で付けたものです。
 * 付け方は「モデル名の複数形（先頭は小文字）＋ By ＋ 項目名（＋ And ＋ 並べ替えの項目名）」
 * （@aws-amplify/graphql-index-transformer の generateKeyAndQueryNameForConfig で確認）。
 *
 * 使う場所：
 *   - amplify/functions/_lib/user-data-db.ts … 退会のときに、この索引で本人の項目を探す
 *   - amplify/backend.ts … deleteAccount に、この索引への検索（Query）の権限を付ける
 * `as const` ＝ 値を「ただの文字列」ではなく、書いたとおりの文字列の型として扱う指定。
 * これで、モデルの名前を書きまちがえると型チェックで気づけます。
 */
export const USER_ID_INDEX = {
  ExamSession: "examSessionsByUserId",
  Attempt: "attemptsByUserIdAndSubmittedAt",
  AnswerHistory: "answerHistoriesByUserIdAndAnsweredAt",
  Rating: "ratingsByUserId",
  Report: "reportsByUserId",
  PassPurchase: "passPurchasesByUserId",
  /*
    学習日記（M15）。userId ＋ date の索引で、1か月分を読む（getStudyDiary）のにも使う。
    "Diary" の複数形は "Diaries"（Amplify は英語の複数形の決まりで名前を付ける）
  */
  StudyDiary: "studyDiariesByUserIdAndDate",
  /*
    AWS AI プラクティショナーの記録（MX-7 後半。2026-11-29）。退会のときに、AWS AI の記録も消す。
    AifAttempt の索引は、AWS AI のマイページ（getAifMyStats）が本人の受験を新しい順に読むのにも使う
  */
  AifSession: "aifSessionsByUserId",
  AifAttempt: "aifAttemptsByUserIdAndSubmittedAt",
  AifAnswerHistory: "aifAnswerHistoriesByUserIdAndAnsweredAt",
  /*
    AWS 認定（CLF・SAA）の記録（AWS-7。2026-12-02）。退会のときに消す。
    続きから再開（CertSession）・マイページ（CertAttempt）・1問ずつ（CertAnswerHistory）が本人の行を探すのにも使う
  */
  CertSession: "certSessionsByUserId",
  CertAttempt: "certAttemptsByUserIdAndSubmittedAt",
  CertAnswerHistory: "certAnswerHistoriesByUserIdAndAnsweredAt",
} as const;

/**
 * CertAnswerHistory の attemptId の索引の名前（1回の受験の記録をまとめて読む。見直しの getCertReview が使う）。
 * userId の索引ではないので USER_ID_INDEX には入れず、Lambda と amplify/backend.ts の権限で同じこの値を使います
 * （名前を2か所に手で書くと、片方だけ直したときに「権限のない索引を検索して失敗する」おそれがあるため）。
 */
export const CERT_HISTORY_BY_ATTEMPT_INDEX = "certAnswerHistoriesByAttemptId";

/** userId の索引を持つモデルの名前（"ExamSession" | "Attempt" | …） */
export type UserIdIndexModel = keyof typeof USER_ID_INDEX;

/**
 * モデルの名前（PascalCase：単語の先頭を大文字にしてつなげた形）を、
 * ログの手順名に使う小文字のケバブケース（kebab-case：小文字の単語を - でつないだ形）にする。
 * 例："ExamSession" → "exam-session"、"UserStats" → "user-stats"
 *
 * 手順名（step）を "delete-exam-session" "delete-cognito-user" のような同じ書き方にそろえると、
 * CloudWatch Logs で検索したり、見比べたりしやすくなるためです。
 *
 * @param name モデルの名前（英字だけの PascalCase）
 * @returns 小文字のケバブケースにした名前
 */
export function toKebabCase(name: string): string {
  // 「小文字か数字」のすぐあとに「大文字」が来たところに - を入れてから、全部を小文字にする
  return name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

/**
 * 退会の処理が途中で止まったときに、画面に出すメッセージ。
 *
 * どの手順（step）で止まったかは、画面には出しません。利用者には意味が分からないうえ、
 * 内部のしくみを外に見せる必要もないためです。手順名とエラーの中身は、Lambda のログ（CloudWatch Logs）に残します。
 * どの手順も「終わっていたら何もしない」作り（冪等）なので、もう一度押せば残りだけが進む、と伝えます。
 */
export const DELETE_ACCOUNT_FAILED_MESSAGE =
  "退会の処理を最後まで終えられませんでした。もう一度「退会する」を押すと、残りのデータが消えます。";

/**
 * 退会した人の誤り報告（Report）の userId に入れる値。
 *
 * 仕様（05-operations.md 5章）では「Report の内容を問題の修正に使いたい場合は、userId を消して内容だけ残す」
 * としています。ただし Report の userId は必須の項目（required）なので、空にはできません。
 * そこで、だれのものでもない決まった文字列に置き換えます。
 * Cognito の sub は UUID（"xxxxxxxx-xxxx-…" という形）なので、"deleted" という sub の利用者は存在せず、
 * 置き換えたあとの報告が、だれかの「本人のデータ」として見えてしまうことはありません。
 */
export const DELETED_USER_ID = "deleted";

/** 退会の Lambda が返す結果（画面は戻り値を使わない。件数はログ・テストでの確認用） */
export type DeleteAccountResult = {
  deleted: true;
  /** テーブル（モデルの名前）ごとの削除件数（最後の見直しで消した分も足した合計） */
  deletedCounts: Record<string, number>;
  /** 本人と結びつかないようにした誤り報告の件数 */
  anonymizedReports: number;
};
