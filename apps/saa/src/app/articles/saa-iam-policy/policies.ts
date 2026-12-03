/*
  ================================================================
  記事「SAA の IAM ポリシーの読み方」で読む、例のポリシー（2026-12-03）
  ================================================================
  記事の練習で使う IAM ポリシーの JSON を、ここに JavaScript のオブジェクトとしてまとめます。
  画面には JSON.stringify（オブジェクトを JSON の文字に直す関数）で出すので、カンマの付け忘れなどの「形のまちがい」が起きません。
  policies.test.ts で、出した文字を JSON.parse（JSON の文字をオブジェクトに戻す関数）にかけ、正しい JSON であることも確かめます。

  ■ 例の値について
    - アカウント ID（111122223333・444455556666）は、AWS の文書が例に使う形の値です。実在のアカウントを指しません。
    - バケット名 example-bucket・ロール名・IP アドレスの範囲（203.0.113.0/24・198.51.100.0/24 は、文書の例のために取ってある範囲）も例示用です。
    - どれも記事のために考えた例で、問題プール（content/questions/）の問題とは関係がありません。
*/

/** ポリシーの1文（Statement）の形。記事の例で使う要素だけを書く */
type Statement = {
  Sid?: string;
  Effect: "Allow" | "Deny";
  Principal?: "*" | { AWS: string | string[] };
  Action: string | string[];
  Resource: string | string[];
  Condition?: Record<string, Record<string, string | string[]>>;
};

/** ポリシー全体の形（Version は、今の言語の版 2012-10-17 にする） */
export type Policy = { Version: "2012-10-17"; Statement: Statement[] };

/** 例1：ロールに付ける ID ベースのポリシー（reports/ の下のオブジェクトを読むだけ） */
export const POLICY_READ_REPORTS: Policy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "ReadReports",
      Effect: "Allow",
      Action: "s3:GetObject",
      Resource: "arn:aws:s3:::example-bucket/reports/*",
    },
  ],
};

/** 例2：広く Allow して、削除だけを Deny する ID ベースのポリシー */
export const POLICY_ALLOW_ALL_DENY_DELETE: Policy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "AllowBucketWork",
      Effect: "Allow",
      Action: "s3:*",
      Resource: ["arn:aws:s3:::example-bucket", "arn:aws:s3:::example-bucket/*"],
    },
    {
      Sid: "DenyDelete",
      Effect: "Deny",
      Action: "s3:DeleteObject",
      Resource: "arn:aws:s3:::example-bucket/*",
    },
  ],
};

/** 例3：HTTPS でない要求を拒否するバケットポリシー（リソースベースのポリシー） */
export const POLICY_DENY_HTTP: Policy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "DenyInsecureTransport",
      Effect: "Deny",
      Principal: "*",
      Action: "s3:*",
      Resource: ["arn:aws:s3:::example-bucket", "arn:aws:s3:::example-bucket/*"],
      Condition: { Bool: { "aws:SecureTransport": "false" } },
    },
  ],
};

/** 例4：送信元の IP アドレスの範囲を条件にした ID ベースのポリシー */
export const POLICY_SOURCE_IP: Policy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "ReadFromOfficeOnly",
      Effect: "Allow",
      Action: "s3:GetObject",
      Resource: "arn:aws:s3:::example-bucket/*",
      Condition: { IpAddress: { "aws:SourceIp": ["203.0.113.0/24", "198.51.100.0/24"] } },
    },
  ],
};

/** 例5：別のアカウント（444455556666）のロールに読み取りを許すバケットポリシー */
export const POLICY_CROSS_ACCOUNT: Policy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "AllowPartnerRead",
      Effect: "Allow",
      Principal: { AWS: "arn:aws:iam::444455556666:role/analytics-role" },
      Action: "s3:GetObject",
      Resource: "arn:aws:s3:::example-bucket/*",
    },
  ],
};

/** 例6-a：ロールに付ける ID ベースのポリシー（すべてを許可） */
export const POLICY_ALLOW_EVERYTHING: Policy = {
  Version: "2012-10-17",
  Statement: [{ Effect: "Allow", Action: "*", Resource: "*" }],
};

/** 例6-b：同じロールに設定したアクセス許可の境界（S3 と CloudWatch だけ） */
export const POLICY_BOUNDARY: Policy = {
  Version: "2012-10-17",
  Statement: [
    {
      Sid: "BoundaryS3AndCloudWatch",
      Effect: "Allow",
      Action: ["s3:*", "cloudwatch:*"],
      Resource: "*",
    },
  ],
};

/** 記事に出す例の一覧（テストで、すべてが正しい JSON になるかを確かめるのに使う） */
export const ALL_POLICIES: readonly Policy[] = [
  POLICY_READ_REPORTS,
  POLICY_ALLOW_ALL_DENY_DELETE,
  POLICY_DENY_HTTP,
  POLICY_SOURCE_IP,
  POLICY_CROSS_ACCOUNT,
  POLICY_ALLOW_EVERYTHING,
  POLICY_BOUNDARY,
];

/**
 * ポリシーを、画面に出す JSON の文字にする（2文字の字下げ）。
 *
 * @param policy ポリシー
 * @returns 字下げした JSON の文字
 */
export function policyJson(policy: Policy): string {
  return JSON.stringify(policy, null, 2);
}
