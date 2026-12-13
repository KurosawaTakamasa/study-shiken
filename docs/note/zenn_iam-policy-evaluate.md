# Zenn 記事：IAM ポリシーの評価の順番を TypeScript 60行で再現する（明示的な Deny → Allow → 暗黙的な拒否）

- 作成日：2026-12-13
- 状態：Zenn の下書きに保存（2026-12-13。https://zenn.dev/articles/ac151d65586ef9/edit 。Tech・トピック aws/iam/typescript/資格。公開は開発者）
- 出す先：Zenn（技術記事 tech）。題名は Zenn の上限70字以内
- 書き手の表示：肩書き「専門学校の教員（個人開発）」だけ
- 出典：AWS の公式ドキュメント「ポリシーの評価論理」「アカウント内のリクエストの許可または拒否の決定」「IAM エンティティのアクセス許可の境界」。まとめ記事は出典にしない
- 確かめ：記事のコードは 2026-12-13 に tsx で動かし、9つの例が本文の表のとおりになることを確かめた
- ねらい：SAA のサイト（saa.study-shiken.com）へのリンク。`/articles/saa-iam-policy` とトップ
- トピック：aws, iam, typescript, 資格
- 元の案：docs/research/seo-gsc-2026-12-13.md の5章の3

---

## 本文

# IAM ポリシーの評価の順番を TypeScript 60行で再現する

AWS の IAM ポリシーは、JSON を1つずつ読めば意味が分かります。
むずかしいのは、**ポリシーが何枚も重なったときに、最後に許可になるか拒否になるか**です。

AWS 認定 ソリューションアーキテクト アソシエイト（SAA-C03）でも、「この要求は通るか」を問う問題がよく出ます。
私は専門学校で情報系の授業を担当していて、この判断を学生に説明するときに、**判断の順番をそのままコードにしてみせる**のがいちばん伝わりました。

この記事では、評価の順番を TypeScript の小さな関数にして、例を流して確かめます。

## この記事で扱う範囲

本物の評価は、Condition・リソースベースのポリシー・セッションポリシー・アカウントをまたぐ要求などで、もっと複雑です。
ここでは、順番の骨組みが見えるように、次の3種類だけを扱います。

| 扱う | 扱わない |
| --- | --- |
| ID ベースのポリシー（ユーザー・ロールに付ける） | リソースベースのポリシー（バケットポリシーなど） |
| アクセス許可の境界（permissions boundary） | セッションポリシー |
| Organizations の SCP | Condition・NotAction・NotResource |
| 1つのアカウントの中の要求 | 別のアカウントからの要求 |

## 3つの決まり

先に、決まりを言葉で書きます。

1. **どこかに当てはまる Deny が1つでもあれば、拒否**（明示的な拒否）。ほかに Allow があっても変わりません
2. SCP や境界があるなら、**そのどれもが Allow している必要がある**。SCP と境界は「上限」を決めるだけで、それだけでは許可になりません
3. 最後に ID ベースのポリシーが Allow していれば許可。**どこにも書かれていなければ拒否**（暗黙的な拒否）

## コード

```ts
type Effect = "Allow" | "Deny";

type Statement = {
  Effect: Effect;
  Action: string | string[];
  Resource: string | string[];
};

type Policy = { Statement: Statement[] };

type Request = { action: string; resource: string };

type PolicySet = {
  scps?: Policy[]; // Organizations の SCP（なければ「SCP なし」）
  boundary?: Policy; // アクセス許可の境界（なければ「境界なし」）
  identity: Policy[]; // ユーザーやロールに付いた ID ベースのポリシー
};

type Decision = "明示的な拒否" | "許可" | "暗黙的な拒否";

/** 文字列か配列かを、いつも配列にそろえる */
const toArray = (v: string | string[]): string[] => (Array.isArray(v) ? v : [v]);

/** * は0文字以上、? は1文字に合う。ほかの文字はそのまま比べる */
function wildcardMatch(pattern: string, value: string, ignoreCase: boolean): boolean {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  const regex = "^" + escaped.replace(/\*/g, ".*").replace(/\?/g, ".") + "$";
  return new RegExp(regex, ignoreCase ? "i" : "").test(value);
}

/** 1つの Statement が、この要求に当てはまるか */
function matches(s: Statement, req: Request): boolean {
  const actionOk = toArray(s.Action).some((a) => wildcardMatch(a, req.action, true)); // アクション名は大文字小文字を区別しない
  const resourceOk = toArray(s.Resource).some((r) => wildcardMatch(r, req.resource, false)); // ARN は区別する
  return actionOk && resourceOk;
}

/** ポリシーの集まりの中に、この Effect で当てはまる Statement があるか */
function has(policies: Policy[], effect: Effect, req: Request): boolean {
  return policies.some((p) => p.Statement.some((s) => s.Effect === effect && matches(s, req)));
}

export function evaluate(set: PolicySet, req: Request): Decision {
  const all = [...(set.scps ?? []), ...(set.boundary ? [set.boundary] : []), ...set.identity];

  // 1. どこかに当てはまる Deny が1つでもあれば、ほかに何があっても拒否
  if (has(all, "Deny", req)) return "明示的な拒否";

  // 2. SCP があるなら、SCP でも Allow されている必要がある
  if (set.scps && !has(set.scps, "Allow", req)) return "暗黙的な拒否";

  // 3. 境界があるなら、境界でも Allow されている必要がある（境界は上限を決めるだけで、許可は与えない）
  if (set.boundary && !has([set.boundary], "Allow", req)) return "暗黙的な拒否";

  // 4. 最後に、ID ベースのポリシーが Allow していれば許可
  if (has(set.identity, "Allow", req)) return "許可";

  // 5. どれにも当てはまらなければ拒否（何も書かれていないことは、拒否と同じ）
  return "暗黙的な拒否";
}
```

ポイントは、**Deny を最初に、全部のポリシーから探す**ことです。
Allow を先に探して「見つかったら許可」と書くと、あとにある Deny を見落とします。学生のコードでいちばん多いまちがいでした。

## 例を流してみる

使うポリシーは4つです。

```ts
// reports/ の下を読むだけ
const readReports = {
  Statement: [{ Effect: "Allow", Action: "s3:GetObject", Resource: "arn:aws:s3:::example-bucket/reports/*" }],
};
// tmp/ の下は何でもできる。ただし、バケットのどこでも削除は禁止
const tmp = {
  Statement: [
    { Effect: "Allow", Action: "s3:*", Resource: "arn:aws:s3:::example-bucket/tmp/*" },
    { Effect: "Deny", Action: "s3:DeleteObject", Resource: "arn:aws:s3:::example-bucket/*" },
  ],
};
// すべてを許可
const admin = { Statement: [{ Effect: "Allow", Action: "*", Resource: "*" }] };
// S3 だけを許可（境界として使う）
const s3Only = { Statement: [{ Effect: "Allow", Action: "s3:*", Resource: "*" }] };
```

結果は次のとおりです（実際に動かして確かめました）。

| 例 | 付いているポリシー | 要求 | 結果 | 決め手 |
| --- | --- | --- | --- | --- |
| A | readReports | `reports/2026-11.csv` を GetObject | 許可 | Allow に合う |
| B | readReports | `images/logo.png` を GetObject | 暗黙的な拒否 | Resource が合わない |
| C | readReports | バケットを ListBucket | 暗黙的な拒否 | 一覧はバケットの ARN（`/*` なし）への別の権限 |
| D | tmp | `tmp/a.txt` を GetObject | 許可 | `s3:*` に合い、Deny は削除だけ |
| E | tmp | `tmp/a.txt` を DeleteObject | 明示的な拒否 | Allow にも合うが、Deny が勝つ |
| F | admin＋境界 s3Only | DynamoDB に PutItem | 暗黙的な拒否 | 境界の外 |
| G | admin＋境界 s3Only | S3 を GetObject | 許可 | 境界の中で、ID ベースも Allow |
| H | readReports＋SCP（EC2 だけ Allow） | `reports/a` を GetObject | 暗黙的な拒否 | SCP が S3 を許していない |
| I | readReports | `S3:getobject`（大文字小文字が違う） | 許可 | アクション名は大文字小文字を区別しない |

E と F・G が、試験でよくねらわれるところです。

- E：**Allow と Deny が両方当てはまったら、Deny**。順番や書いた位置は関係ありません
- F・G：**境界は「すべてを許可」を S3 だけに狭める**。でも、境界だけでは許可になりません（ID ベースの Allow も要る）

## 試験の問題を読むときの順番

コードの順番は、そのまま問題を読む順番になります。

1. 当てはまる Deny はあるか（ほかのポリシーも全部見る）
2. SCP・境界があるなら、その中に入っているか
3. ID ベースのポリシーの Allow に、Action と Resource の両方が合うか
4. どれにも合わなければ拒否

リソースベースのポリシー（バケットポリシーなど）や、別のアカウントからの要求が入ると、この順番に条件が足されます。
そこまで含めた読み方と、6つの例は、SAA の対策サイトの記事にまとめました。

- [SAA の IAM ポリシーの読み方：JSON の要素・評価の順序・SCP と境界（スタディしけん）](https://saa.study-shiken.com/articles/saa-iam-policy)

同じサイトで、IAM ポリシーなどの JSON を読む問題を、無料で練習できます（模擬試験の第1回と各分野の練習の第1回は登録なし）。

- [AWS SAA（SAA-C03）無料模試・問題集](https://saa.study-shiken.com/)

## 出典

- ポリシーの評価論理：https://docs.aws.amazon.com/ja_jp/IAM/latest/UserGuide/reference_policies_evaluation-logic.html
- アカウント内のリクエストの許可または拒否の決定：https://docs.aws.amazon.com/ja_jp/IAM/latest/UserGuide/reference_policies_evaluation-logic_policy-eval-denyallow.html
- IAM エンティティのアクセス許可の境界：https://docs.aws.amazon.com/ja_jp/IAM/latest/UserGuide/access_policies_boundaries.html
