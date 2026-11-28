# CLAUDE.md — 科目B演習アプリ（kamokub-app）

このファイルは Claude Code がこのリポジトリで作業するときに、毎回最初に読む「共通ルール」です。
詳しい仕様は `docs/spec/` にあります。作業の進め方はスキル `kamokub-dev` に従ってください。

## リポジトリの形（2026-11-28 からモノレポ。最初に読む）

- このリポジトリは、複数の試験のアプリをまとめた1つのリポジトリ（モノレポ。npm workspaces）。計画は `docs/spec/10-multi-exam.md`。
  - `apps/fe/` … 基本情報 科目B のアプリ（fe.study-shiken.com）。**この下の説明に出てくる `src/`・`shared/`・`amplify/`・`content/`・`scripts/`・`tests/`・`tools/` は、すべて `apps/fe/` の中のこと。**
  - `apps/portal/`（入口）・`apps/aif/`（AWS AI プラクティショナー）・`packages/ui`（共通の画面部品）・`packages/aif-core`（AWS AI の採点などの純粋なロジック）がある。
  - AWS AI のログイン・記録の Lambda と表も、共通のバックエンド `apps/fe/amplify` にある（`aif-*` の Lambda、`Aif*` の表。`docs/spec/10-multi-exam.md` 9-7）。AWS AI の問題を直したら `cd apps/aif && npm run content:build-sets` で回と Lambda 同梱のファイルを作り直す。
  - `docs/` と `.claude/`（スキル）は、リポジトリのいちばん上に置く。
- **コマンドは `apps/fe` で実行する**（`cd apps/fe && npm run test` など）。コードのパスは「コマンドを実行したフォルダ」から数えているため。
  リポジトリのいちばん上の `npm run dev`・`build`・`lint`・`test`・`e2e` は、`apps/fe` のものを呼ぶ近道。
- パッケージはリポジトリのいちばん上の `node_modules` にまとめて入る（`npm install` もいちばん上で）。Next.js の説明は `node_modules/next/dist/docs/`（いちばん上）にある。

## プロジェクトの概要

- 基本情報技術者試験 **科目B** の演習Webアプリ。本番のCBTに近い画面で問題を解ける。
- 個人（黒澤）の副業プロジェクトとして一般公開している。**2026-11-16 から、有料プランをやめてすべて無料**（いずれまた有料にする予定。有料プランがあったころのコードはブランチ `paid-version`。`docs/spec/04-billing.md` の冒頭）。
- もとになった学校用アプリ（`2026_ymg_fe`、HTML1ファイル構成。`~/dev/2026_ymg_fe` に置いてある）の機能を、下記の技術スタックで作り直し、機能を追加する。問題135問もここから取り込む。
- 開発者（黒澤）は専門学校の教員で、このコードを読んで学習し、学生にも見せる。**コードは「読んで分かる」ことを最優先**にする。

## 技術スタック

| 層 | 使うもの |
| --- | --- |
| 言語 | TypeScript（フロント・バックエンド・Lambda）。問題検証スクリプトのみ Python（uv で管理） |
| フロント | Next.js 16（App Router、`src/` ディレクトリ、Cache Components 有効）、React 19、Tailwind CSS v4 |
| バックエンド | AWS Amplify Gen 2（Cognito 認証、Amplify Data＝AppSync＋DynamoDB、Lambda 関数） |
| 決済 | なし（2026-11-16 から）。有料にしていたころは Stripe（Checkout の埋め込みフォーム、Customer Portal、Webhook。API バージョン `2026-03-25.dahlia`）。そのコードはブランチ `paid-version` |
| メール | Amazon SES |
| 定期実行 | Amazon EventBridge Scheduler |
| 秘密情報 | Amplify の `secret()`（裏側は SSM Parameter Store）。Secrets Manager は使わない（費用のため） |
| ホスティング | Amplify Hosting（GitHub 連携）、Route 53 の独自ドメイン |
| テスト | Vitest（ロジック）、Playwright（画面の通し確認） |

### Next.js 16 の注意

- `AGENTS.md` にあるとおり、このバージョンは学習データと違う点がある。**書く前に `node_modules/next/dist/docs/` の該当ページを読む。**
- Cache Components が有効。キャッシュされていないデータ読み込みは、`"use cache"` を付けるか `<Suspense>` で囲まないと、ビルド時のプリレンダリングでエラーになる。
  - `"use cache"` は**だれが見ても同じデータ**（セットの一覧、無料セットの本文など）にだけ使う。
  - ログイン情報や利用者ごとのデータ（`cookies()` を使う Amplify のサーバー側処理、マイページの履歴など）は `"use cache"` の中で読まず、`<Suspense>` で囲む。そうしないと、ある人のデータが別の人に表示されるおそれがある。
- 動的ルートの `params` は Promise。ページの型は `PageProps<"/path/[id]">`、レイアウトは `LayoutProps<"/">` を使う。
- 導入時（M2）に次の対応状況を確認する。対応していない場合は作業を止めて報告する。
  - `@aws-amplify/adapter-nextjs` が Next.js 16 に対応しているか
  - Amplify Hosting のサーバーサイドレンダリングが Next.js 16 に対応しているか
  - 手元の Node.js（`.node-version` は v26）と、Amplify Hosting のビルド環境・Lambda の実行環境の Node.js のバージョンの違い（必要なら `.node-version` を合わせる）

## よく使うコマンド

```bash
npm run dev            # 開発サーバー（http://localhost:3000）
npm run build          # 本番用ビルド（型チェックを含む）
npm run lint           # ESLint
npm run test           # Vitest（単体テスト）
npm run e2e            # Playwright（画面の通し確認）
npm run content:check  # 問題プールの形式チェックと、分野・難易度の表
npm run content:review -- <バッチ名>   # バッチの verified の問題をまとめて reviewed にする
npx ampx sandbox       # 自分専用の AWS 開発環境（Cognito・DynamoDB など）を起動
uv run --project tools/verify tools/verify/compare.py content/verify/<バッチ名>   # 問題の検証結果の照合（M8）
```


## ディレクトリ構成（目標）

```
src/
  app/                 画面（ルート）。docs/spec/03-features.md の画面一覧に対応
  components/
    question/          問題文の表示部品（InlineText / BlockView / QuestionView：M0.5 で作る）
    exam/              解答画面の部品（問題一覧・タイマー・付箋・文字サイズなど）
  lib/                 画面側で使う関数（データ取得・表示用の変換など）
  types/               画面側の型（shared/types を再エクスポート）
shared/                フロントと Lambda の両方で使う「純粋な」ロジックと型（採点・権利判定・連続日数など）
amplify/
  auth/resource.ts     Cognito の設定
  data/resource.ts     データモデルと認可ルール
  functions/<名前>/     Lambda 関数（1機能1フォルダ）
  backend.ts           バックエンド全体の組み立て
content/
  questions/           公開用の問題プール（本文 body と 正解 key を別ファイル）。
                       既存リポジトリ 2026_ymg_fe の135問を取り込んだものと、新しく作る65問
  verify/              AI 検証の結果
scripts/               変換・投入・セット生成などのスクリプト
tools/verify/          問題検証用の Python
docs/spec/             仕様書
docs/progress.md       進捗チェックリスト（作業のたびに更新）
```

## 絶対に守るルール（セキュリティ）

1. **正解と解説はブラウザに先に送らない。** 問題本文（QuestionBody）と正解・解説（QuestionKey）は常に分けて扱い、採点はサーバー側（Lambda）で行う。解説は採点後に、見てよい人にだけ返す。
2. **ログインしているか・使ってよいかの判定は必ずサーバー側でも行う。** 画面でボタンを隠すだけにしない（また有料にしたときは、有料かどうかの判定も同じ）。
3. **秘密情報（X API キー、Stripe キーなど）をコード・ログ・コミットに書かない。** `.env*` と `amplify_outputs.json` は Git に入れない。
4. **Stripe はテストモードのキーだけを使う**（また有料にするとき）。本番キーへの切り替えは開発者が手作業で行う。
5. AWS の操作は **sandbox（開発環境）内** で行う。本番環境の削除・上書き、IAM の権限変更、課金に関わる操作は実行前に必ず確認を取る。
6. 本番に投入するのは `status` が `reviewed` か `published` の問題だけ。投入スクリプトでこの条件を必ず確認する。
7. ユーザーが入力した文字列（誤り報告のコメントなど）を `dangerouslySetInnerHTML` で表示しない。

## コメントの書き方（このプロジェクトで最重要）

開発者が読んで学び、学生にも見せるコードです。次を必ず守ってください。

- **ファイルの先頭**に、そのファイルが何をするものかを日本語で書く（ブロックコメント）。
- **関数・コンポーネントごと**に、役割・受け取る値・返す値を書く。
- 「何をしているか」だけでなく **「なぜそうするのか」** を書く。
- **初めて出てくる用語やしくみ**（useState、async/await、認可ルール、Webhook、冪等性など）は、ひとことで意味を説明する。前提知識が必要なら、それも補足する。
- **セキュリティ上の理由がある箇所**は、その理由を必ず書く。
- コメントは日本語。専門用語は英語のまま使ってよいが、初出で説明する。
- `scripts/lib/seed-plan.ts` や `amplify/functions/delete-account/handler.ts` のコメントの細かさを基準にする（以前の基準だった `scripts/convert-legacy.mjs`・`scripts/import-legacy.ts` は、取り込みが済んだので削除した）。

例：

```ts
/*
  権利の判定はサーバー側（この Lambda）で行います。
  画面側の「有料会員です」という表示は、開発者ツールで簡単に書き換えられるため、
  それを信じてデータを返すと、無料ユーザーに有料問題が見えてしまうからです。
*/
```

## 作業の進め方（概要）

- 実装は `docs/spec/08-roadmap.md` のマイルストーン（M0〜M14。M0.5・M1.5 を含む）の順に進める。**1回の作業は1マイルストーン以内**。
- 詳しい手順はスキル `kamokub-dev` を使う。問題の作成・検証はスキル `kamokub-question-author` と `kamokub-question-verify`、SNS の配信の企画はスキル `kamokub-marketing` を使う。会計・試験分析・サポートの担当もある（`docs/team.md`）。
- 各マイルストーンの終わりに、`build`・`lint`・`test` が通ることを確認し、`docs/progress.md` を更新してからコミットする。
- 仕様にないことを決める必要が出たら、勝手に決めずに `docs/spec/00-overview.md` の「要確認事項」に追記して、開発者に質問する。
- 開発者が手作業でやるべきこと（アカウント作成、本人確認、ドメイン購入など）は代わりにやろうとせず、手順を示して待つ。

## 文章の書き方（画面に出す文言・問題文）

- 句読点は問題文・解説では「，」「。」（IPA の試験問題に合わせる）。画面の UI 文言は「、」「。」。
- 画面の文言はやさしい日本語で、命令口調にしない。
