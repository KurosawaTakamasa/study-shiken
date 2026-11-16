# 01 技術構成

> **2026-11-16 の変更**：有料プランをやめ、すべて無料にした。決済（Stripe）の Lambda・Webhook・権利判定（`shared/entitlement.ts`）は dev・main から削除し、ブランチ `paid-version` に残している（04-billing.md の冒頭）。
> 下の表の「決済」「Stripe」の列、セキュリティ方針の 2・5 は、また有料にするときのために残している。今のアプリでは、ログインが必要な機能だけを Lambda でログイン情報（sub）から確かめる。

## 技術スタック

| 層 | 使うもの | 理由 |
| --- | --- | --- |
| 言語 | TypeScript | フロント・バックエンド・Lambda を1つの言語でそろえ、型でデータのミスを防ぐ |
| フロント | Next.js 16（App Router、`src/`、Cache Components）、React 19、Tailwind CSS v4 | 画面の部品化、OGP 画像の生成、ページごとの URL |
| 認証 | Amazon Cognito（Amplify Auth） | 月のアクティブユーザー1万人程度まで無料枠の見込み |
| API・DB | Amplify Data（AppSync＋DynamoDB） | 認可ルールをコードで書ける。サーバーレスで VPC 不要 |
| サーバー処理 | Lambda（Node.js、TypeScript） | 採点・権利判定・決済・定期実行 |
| 決済 | Stripe | 手数料が約3.6%。アプリストア経由（15〜30%）より安い |
| メール | Amazon SES | 誤り報告の通知、パック期限のお知らせ |
| 定期実行 | EventBridge Scheduler | タイムゾーン（Asia/Tokyo）を指定できる |
| 秘密情報 | Amplify `secret()`（SSM Parameter Store） | Secrets Manager は1件ごとに月額がかかるため使わない |
| ホスティング | Amplify Hosting＋Route 53 | GitHub への push で自動デプロイ。SSL 証明書も自動 |
| 問題検証 | Python（uv） | 擬似言語を書き直して実際に動かすため |
| テスト | Vitest、Playwright | ロジックの単体テストと、画面の通し確認 |

### バージョンについて

- Next.js 16 は学習データと違う点があるため、`node_modules/next/dist/docs/` を確認してから書く（`AGENTS.md` 参照）。
- `@aws-amplify/adapter-nextjs` が Next.js 16 に対応しているか、M2 の最初に確認する。対応していなければ開発者に報告し、方針を相談する。

## 環境

| 環境 | 用途 | バックエンド | Stripe |
| --- | --- | --- | --- |
| ローカル | 開発 | `npx ampx sandbox`（開発者ごとの専用環境） | テストモード |
| dev ブランチ | 公開前の確認 | Amplify Hosting の dev ブランチ環境 | テストモード |
| main ブランチ | 本番 | Amplify Hosting の main ブランチ環境 | 本番モード（開発者が切り替え） |

- 開発は Mac（bash、Node.js は fnm で `.node-version` に固定）。Docker は使わない。
- Amplify Hosting と Next.js 16（2026-11-08 に dev ブランチで確認。旧・要確認事項 Q6）：公式の対応表は「Next.js 15 まで」だが、
  ビルド・サーバー側の表示・Suspense の流し込み（Cache Components）・ログイン・解答から採点まで動いた。
  ビルド環境の Node.js は v22（`.node-version` は読まれない）。Lambda は Node.js 24。
  ビルドでは `npm ci` ではなく `npm install` を使う（`amplify.yml` の説明。Amplify のパッケージの同梱の依存関係で `npm ci` が止まるため）。
- ブランチの使い方：ふだんの作業は `dev` で行い、Amplify Hosting の dev ブランチで確かめる。公開するとき（M7 ごろ）に `main` に合わせ、
  Amplify Hosting に `main` ブランチ（本番）をつなぐ（2026-11-08 開発者の決定。それまで `main` はつながない）。
- dev ブランチには、確認のため `verified` の問題も入れる（`npm run seed -- --target dev --outputs <dev の amplify_outputs.json>`）。
  本番（main）に入れるのは `reviewed`／`published` だけ（CLAUDE.md のルール6）。
- AWS リージョンは東京（`ap-northeast-1`）。
- AWS CLI は IAM Identity Center の作業用ユーザー（プロファイル名 `kamokub`）を使う。

## ディレクトリ構成

```
src/app/                  画面（ルート）
src/components/question/  問題文の表示部品（M0.5 で作る）
src/components/exam/      解答画面の部品
src/lib/                  画面側の関数（Amplify クライアントの用意、表示用の変換など）
src/types/                画面側の型（shared/types を再エクスポート）
shared/                   フロントと Lambda の両方で使う純粋なロジック・型
  types/question.ts       問題・セット・受験などの型（M0 で src/types から移す）
  grading.ts              採点・得点計算
  entitlement.ts          権利判定
  streak.ts               連続学習日数
  set-builder.ts          セットの構成チェック
  date.ts                 Asia/Tokyo の日付の扱い
  session-time.ts         解答の締め切り（猶予）の判定
amplify/                  Amplify Gen 2 のバックエンド定義
  auth/resource.ts
  data/resource.ts
  functions/<関数名>/handler.ts, resource.ts
  backend.ts
content/
  questions/{body,key,batches,work}/  問題プール（既存135問を取り込んだもの＋新規）
  questions/legacy-map.json           既存の問題ID（例 mini-06-q1）と新しい問題IDの対応表
  verify/<バッチ名>/                  検証結果
scripts/                  形式チェック・レビュー・セット生成・データ投入・Stripe 設定
tools/verify/             問題検証用の Python（compare.py など）
tests/e2e/                Playwright
docs/spec/                仕様書
docs/progress.md          進捗
```

## セキュリティの方針

1. **正解・解説はサーバー側だけに置く。** QuestionKey はクライアントから直接読めない認可にし、採点用の Lambda だけが読む。
2. **権利判定はサーバー側で行う。** 有料の本文・解説・機能は、Lambda が `shared/entitlement.ts` で判定してから返す。
3. **認証情報の扱い**：パスワードは Cognito が管理し、アプリでは持たない。
4. **秘密情報**：Stripe・X のキーは `secret()` で渡す。`.env*` と `amplify_outputs.json` は `.gitignore` に入れる。
5. **Webhook**：Stripe の署名を必ず検証する。同じイベントが2回届いても結果が変わらないようにする（処理済みイベントIDを記録）。
6. **入力値**：URL パラメータや投稿文は、形式・長さを検証してから使う。投稿文は文字として表示し、HTML として流し込まない。
7. **IAM**：Lambda には必要なテーブル・操作だけの権限を付ける。
8. **個人情報**：シェア用のカードや公開ページに、メールアドレスや名前を出さない。

## 費用の目安（利用者が数百人程度まで、概算）

| 項目 | 目安 |
| --- | --- |
| ドメイン（.com） | 年 2,000 円程度 |
| Route 53 ホストゾーン | 月 0.5 USD |
| Amplify Hosting | 月数 USD |
| Cognito、Lambda、DynamoDB、EventBridge、SES | この規模ならほぼ無料枠内 |
| 合計 | 月数百円〜1,000 円程度 |

予算アラートは月 20 USD（約3,000円）。最新の料金は各サービスのページで確認する。
