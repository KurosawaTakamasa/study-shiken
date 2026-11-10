/*
  ================================================================
  退会（アカウントの削除）の、純粋な判定と小さな道具 ── docs/spec/05-operations.md 5章
  ================================================================
  退会の Lambda（amplify/functions/delete-account/handler.ts）が使う、
  「AWS や Stripe に問い合わせずに決められること」をここにまとめています。
  純粋な関数（同じ入力なら必ず同じ結果を返し、外の世界を変えない関数）にしておくと、
  Vitest の単体テストで、決まった入力に対する答えを確かめられるからです（account-deletion.test.ts）。

  索引の名前の一覧（USER_ID_INDEX）もここに置きます。
  Lambda（amplify/functions/_lib/user-data-db.ts）と、権限を組み立てる amplify/backend.ts の両方が使うので、
  1か所にまとめておけば、片方だけ書き換えて「権限のない索引を検索して失敗する」ことを防げるためです。
  ただの値（定数）で、AWS の道具を読み込まないので、どちらからでも安全に import できます。
*/

/**
 * 「もう終わっている」subscription（Stripe の定期支払いの契約）の状態。
 *   canceled           … 解約済み
 *   incomplete_expired … 最初の支払いが終わらないまま期限が切れた（契約として始まらなかった）
 * この2つは、Stripe で解約（subscriptions.cancel）しようとするとエラーになるうえ、
 * そもそも今後お金が引き落とされることもないので、何もしなくてよい状態です。
 */
export const ENDED_SUBSCRIPTION_STATUSES: readonly string[] = ["canceled", "incomplete_expired"];

/**
 * 退会のときに、この subscription を Stripe で解約する必要があるかを判定する。
 *
 * 状態が分からない（null・undefined・知らない文字列）ときは「解約する」と答えます。
 * 解約し忘れると、退会した人から毎月お金を取り続けてしまうので、迷ったら解約する側に倒します。
 * 実はもう終わっていて、Stripe が「見つからない」（resource_missing）を返したときは、成功として先へ進みます。
 * それ以外のエラーが返ったときは、退会の処理はそこで止まります（本人がもう一度押せば、やり直せます）。
 * 止まるのは不便ですが、解約しないまま先へ進んで引き落としが続くよりは安全です。
 *
 * @param status Stripe から取り直した subscription の status（例："active"、"past_due"、"canceled"）
 * @returns 解約する必要があれば true
 */
export function shouldCancelSubscription(status: string | null | undefined): boolean {
  if (typeof status !== "string" || status === "") return true;
  return !ENDED_SUBSCRIPTION_STATUSES.includes(status);
}

/**
 * Checkout Session（Stripe の支払いフォーム1回分）が、もう閉じているかを判定する。
 *   open     … まだ支払える（退会のときに閉じる＝expire する相手）
 *   complete … 支払いが終わった
 *   expired  … 期限切れ、または閉じられた
 *
 * 退会では、開いている支払いフォームを閉じます（checkout.sessions.expire）。
 * 一覧を読んでから閉じるまでの間に、本人が別のタブで支払いを終えたり、期限が切れたりすると、
 * 閉じる命令はエラーになります。そのときは Session を読み直して、もう閉じていれば
 * 「閉じる目的は果たせている」ので成功として扱うために使います。
 * 状態が分からないときは false（閉じていない）と答え、エラーのまま止めます（迷ったら安全な側に倒す）。
 *
 * @param status Stripe から読み直した Checkout Session の status
 * @returns もう閉じていれば（complete か expired なら）true
 */
export function isCheckoutSessionClosed(status: string | null | undefined): boolean {
  return status === "complete" || status === "expired";
}

/**
 * Stripe のエラーが「その ID のものが見つからない」（resource_missing）かを調べる。
 *
 * 退会は「途中で失敗したら、もう一度呼べば残りが進む」作り（冪等＝何回やっても結果が同じ）にしています。
 * 1回目で Customer や subscription がすでに片付いていれば、2回目は「見つからない」になりますが、
 * それは「もう終わっている」という意味なので、失敗ではなく成功として扱うために使います。
 *
 * @param e catch で受け取ったもの（Stripe の SDK のエラーには code が入っている）
 * @returns 「見つからない」のエラーなら true
 */
export function isStripeResourceMissing(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === "resource_missing";
}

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
} as const;

/** userId の索引を持つモデルの名前（"ExamSession" | "Attempt" | …） */
export type UserIdIndexModel = keyof typeof USER_ID_INDEX;

/**
 * モデルの名前（PascalCase：単語の先頭を大文字にしてつなげた形）を、
 * ログの手順名に使う小文字のケバブケース（kebab-case：小文字の単語を - でつないだ形）にする。
 * 例："ExamSession" → "exam-session"、"UserStats" → "user-stats"
 *
 * 手順名（step）を "read-entitlement" "delete-cognito-user" のような同じ書き方にそろえると、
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
  /** Stripe でしたこと */
  stripe: {
    /** Customer に退会の印を付けたか（Customer がなければ false） */
    customerMarked: boolean;
    /** 今回閉じた、開いていた支払いフォーム（Checkout Session）の件数 */
    checkoutSessionsExpired: number;
    /** 今回解約した subscription の件数（なかった・すでに終わっていたものは数えない） */
    subscriptionsCanceled: number;
  };
  /** テーブル（モデルの名前）ごとの削除件数（最後の見直しで消した分も足した合計） */
  deletedCounts: Record<string, number>;
  /** 本人と結びつかないようにした誤り報告の件数 */
  anonymizedReports: number;
};
