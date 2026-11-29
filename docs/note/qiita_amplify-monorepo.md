# Qiita 記事：Amplify Gen 2 の1つのバックエンドを、npm workspaces のモノレポの3つの Next.js アプリで共有する

- 作成日：2026-11-29
- 状態：公開済み（2026-11-29。https://qiita.com/akisawa_takashi_0002/items/26dcd682047f2619c1ea ）
- 出す先：Qiita（開発者のアカウント）
- ねらい：SEO の被リンクと話題づくり（study-shiken.com・aif.study-shiken.com・fe.study-shiken.com へのリンク）
- 材料：docs/spec/10-multi-exam.md（2章・9-1〜9-10）、amplify.yml、apps/fe/amplify/backend.ts・data/resource.ts・functions/_lib/aif.ts・functions/aif-submit-attempt/handler.ts、apps/aif/src/components/AmplifyClient.tsx・src/lib/aif-backend.ts・next.config.ts、apps/portal/next.config.ts、packages/aif-core・packages/ui の package.json。バージョンは 2026-11-29 に node_modules の package.json で確かめた
- 伏せたもの：Amplify のアプリの ID（d2xxxxxxxx などに置き換え）、サービスロールの名前、アカウント番号。サンドボックスの名前も書いていない

## 人気記事の分析（2026-11-29。Qiita API v2 の likes_count・stocks_count で選んだ）

| # | 題名 | URL | LGTM / ストック |
| --- | --- | --- | --- |
| 1 | npm workspace の使い方 | https://qiita.com/frozenbonito/items/8230d4a3cb5ea1b32802 | 171 / 71 |
| 2 | Amplify ＆ AgentCoreで維持費激安！ 王道フルスタックなAIエージェントを簡単構築しよう | https://qiita.com/minorun365/items/11be2c3565923b96ab54 | 152 / 100 |
| 3 | 手を動かして0から理解するAmplify Gen2 | https://qiita.com/moritalous/items/76a05676a564960ac974 | 97 / 69 |
| 4 | 「Next.js + AWS」を使用して、Webサイトを爆速で公開する | https://qiita.com/mayu_AJ/items/6743be31300d6630c1d5 | 90 / 88 |
| 5 | 今モノレポやるならどのツール使うのがいいのん?? | https://qiita.com/john-Q/items/ef7c433a5f441ff89ffb | 77 / 50 |
| 6 | 「カード作りが面倒すぎる」問題をAIで解決したら、資格勉強が続くようになった（個人開発・Amplify Gen2） | https://qiita.com/CoboLabo/items/de40a122980628bc61e7 | 37 / 48 |

| 観点 | 共通点（この記事での当て方） |
| --- | --- |
| 題名 | 使う技術の名前を先頭か【】に入れ、「何ができるか」を具体的に（「維持費激安」「爆速で公開」「0から理解」）。疑問形・体験談形も読まれている → 技術名＋「1つのバックエンドを3つのアプリで共有」という具体的な形にする |
| 冒頭 | 1〜3段落で「何を作るか・完成形」を先に見せる（2・4）。「この記事でできること」「前提」を箇条書き（4）、TL;DR（5）、バージョンを最初に書く（1）→ 対象読者・分かること・環境の表を最初に置く |
| 見出し | 手順の記事は「1. 〜」「2. 〜」の番号付きの大見出し＋小見出し（2・3・4）。解説の記事は「〜とは」→「作る」→「Tips」（1） → 番号付きの手順と、最後にハマりどころをまとめる |
| コードの量 | 本文 7,000〜28,000 字に、コードのかたまり 7〜38 個（1つの見出しに1〜2個）。設定ファイルはファイル名付き（```yaml:.github/dependabot.yml）→ 抜粋を短く、ファイル名付きで |
| ハマりどころ | `:::note warn` や `:::note` で目立たせる（2・3・4 で 3〜16 回）。「なぜそうなるか」と「どう直したか」をセットで書く（1 の「依存関係の落とし穴に対処する」） → 起きたこと・原因・対策の3点で書く |
| まとめ | 箇条書きで要点を短く＋次に読むもの・参考リンク（2・4）。個人開発の記事は、最後に作ったものへのリンクを控えめに置く（6）→ まとめの表と参考リンク、サイトへのリンクは本文の流れの中と最後に1回ずつ |

## 題名案

1. 【Amplify Gen 2】1つのバックエンド（Cognito・AppSync・DynamoDB・Lambda）を、npm workspaces のモノレポの3つの Next.js アプリで共有する（第一候補）
2. Amplify Gen 2 で「バックエンドは1つ、フロントは3つ」にした手順と、ビルドが落ちた4つのハマりどころ
3. 既存の Amplify Gen 2 アプリを壊さずにモノレポ化して、2つ目・3つ目の Next.js サイトを同じログインで動かすまで

## タグ案（5つ）

AWS, amplify, Next.js, monorepo, 個人開発

## 本文

---

## はじめに

資格試験の無料の演習サイト「[スタディしけん](https://study-shiken.com)」を個人で作っています。最初は基本情報技術者試験 科目B の演習アプリ1つだけでしたが、AWS 認定 AI プラクティショナーの演習を足すことになり、次の3つのサイトになりました。

- 入口（試験を選ぶページ）：https://study-shiken.com
- 基本情報 科目B：https://fe.study-shiken.com
- AWS 認定 AI プラクティショナー：https://aif.study-shiken.com

このとき、**ログインのアカウント（Cognito）や記録の DB は、試験ごとに作り直さずに1つのまま使いたい**、と考えました。そこで、すでに本番で動いている Amplify Gen 2 のバックエンドはそのままにして、リポジトリを npm workspaces のモノレポに変え、3つの Next.js アプリから同じバックエンドを使う形にしました。

この記事では、その構成と手順、途中でビルドが落ちたところ（4つ）を、実際の設定ファイルを使って説明します。

書き手は専門学校の教員で、このサイトは個人開発です。

### 対象読者

- Amplify Gen 2 でアプリを1つ動かしていて、**2つ目のフロントエンドを同じバックエンドにつなぎたい**人
- npm workspaces で Next.js のモノレポを組みたい人
- Amplify Hosting の `amplify.yml` の `applications:` の書き方を知りたい人

### この記事で分かること

- 3つの Amplify Hosting アプリのうち、**1つだけがバックエンドをデプロイし、残りは接続先だけをもらう**構成
- `npx ampx generate outputs --branch $AWS_BRANCH --app-id ...` で、別のアプリのバックエンドを使う方法
- `AMPLIFY_MONOREPO_APP_ROOT`・サービスロール・ビルドの順番などのハマりどころ
- 2つ目のアプリ用の Lambda と表を、既存のバックエンドに足すときの考え方（最小権限・表を分ける・データを Lambda に同梱する）

### 環境

| もの | バージョン |
| --- | --- |
| Next.js | 16.4.6（App Router） |
| React | 19.3.0 |
| @aws-amplify/backend | 1.25.1 |
| @aws-amplify/backend-cli（ampx） | 1.10.0 |
| aws-amplify | 6.22.2 |
| @aws-amplify/adapter-nextjs | 1.8.1 |
| Tailwind CSS | 4.3.3 |
| npm | 11.20.0（workspaces を使う。Turborepo・pnpm は使わない） |
| Lambda のランタイム | Node.js 24 |

:::note warn
Amplify Hosting の公式の対応表に載っている Next.js は、この記事を書いた時点で 15 までです。このサイトは Next.js 16 で、試しのデプロイで動くことを確かめてから使っています。
:::

## 全体の構成

```text
study-shiken.com            ← 入口（apps/portal）。画面だけ
 ├ fe.study-shiken.com      ← 基本情報（apps/fe）。バックエンドのデプロイ＋画面
 └ aif.study-shiken.com     ← AWS AI（apps/aif）。画面だけ

バックエンド（Cognito・AppSync・DynamoDB・Lambda）は1つ。
基本情報の Amplify アプリが持ち続け、AWS AI のアプリは同じ名前のブランチ（dev → dev、main → main）のものを使う。
```

フォルダはこうなっています。

```text
study-shiken/
 ├ apps/
 │  ├ portal/   入口（Next.js）
 │  ├ fe/       基本情報（Next.js）。amplify/ もこの中
 │  └ aif/      AWS AI（Next.js）
 ├ packages/
 │  ├ ui/       共通の画面部品（ボタン・カード）
 │  └ aif-core/ AWS AI の純粋なロジック（採点・回の組み方など）。画面と Lambda の両方で使う
 ├ package.json  npm workspaces の設定
 └ amplify.yml   Amplify Hosting のビルド手順（3つのアプリ分）
```

### なぜバックエンドを「専用のアプリ」に分けなかったのか

Amplify の公式のモノレポの説明では、バックエンドを専用の Amplify アプリとしてデプロイし、各フロントエンドがそこから接続先を作る形が紹介されています。

ただ、このサイトでは、**本番の利用者（Cognito のユーザープール）と記録（DynamoDB）を、すでに基本情報のアプリが持っていました**。バックエンドを新しいアプリに移すと、別のリソースが新しく作られ、利用者と記録の移し替えが必要になります。そこで、バックエンドは基本情報のアプリに残し、ほかの2つのアプリはそれを「借りる」形にしました。

## 1. npm workspaces のモノレポにする

いちばん上の `package.json` に `workspaces` を書きます。

```json:package.json
{
  "name": "study-shiken",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev": "npm run dev -w fe",
    "build": "npm run build -w fe",
    "lint": "npm run lint -w fe",
    "test": "npm run test -w fe",
    "e2e": "npm run e2e -w fe"
  }
}
```

`npm run build -w fe` は「workspace の fe（apps/fe）の build を動かす」という意味です。パッケージは、いちばん上の `node_modules` にまとめて入ります。

最初の移動では、**中身を変えずに、今のアプリ一式を `apps/fe` に移すだけ**にしました。`amplify/` も `apps/fe` の中に置いたままです。`amplify/` と、フロントと Lambda で共有しているロジックのフォルダ（`shared/`）の間に相対パスの読み込みがあり、いっしょに動かすほうが安全だったためです。

### 共通のパッケージを Next.js で読む

共通の部品は `packages/` に置き、`exports` で入口を決めています。中身は TypeScript のままで、ビルドの成果物は作っていません。

```json:packages/aif-core/package.json（抜粋）
{
  "name": "@study-shiken/aif-core",
  "private": true,
  "type": "module",
  "exports": {
    "./types": "./src/types.ts",
    "./grading": "./src/grading.ts",
    "./sets": "./src/sets.ts"
  }
}
```

`"type": "module"` は、Amplify のバックエンドの組み立て（ESM）からも読めるようにするためです。

使う側のアプリでは、`package.json` の `dependencies` に `"@study-shiken/aif-core": "*"` を書き、`next.config.ts` で `transpilePackages` に入れます。workspaces のパッケージは `node_modules` からリンクされるだけなので、指定しないと Next.js が TypeScript を変換しません。

```ts:apps/aif/next.config.ts（抜粋）
const nextConfig: NextConfig = {
  transpilePackages: ["@study-shiken/ui", "@study-shiken/aif-core"],
  cacheComponents: true,
};
```

Tailwind CSS v4 を使っている場合は、パッケージの中のクラス名も探すように `@source` を足します。これを忘れると、共通のボタンの色などが CSS に入りません。

```css:apps/aif/src/app/globals.css（抜粋）
@import "tailwindcss";
@source "../../../../packages/ui/src";
```

## 2. Amplify Hosting のアプリを3つにする

GitHub の1つのリポジトリに、Amplify Hosting のアプリを3つつなぎます。

| Amplify アプリ | appRoot | 役割 |
| --- | --- | --- |
| 基本情報（d2xxxxxxxx） | `apps/fe` | バックエンドのデプロイ（`ampx pipeline-deploy`）＋画面 |
| 入口（d2yyyyyyyy） | `apps/portal` | 画面だけ |
| AWS AI（d3zzzzzzzz） | `apps/aif` | 画面だけ。バックエンドは基本情報のアプリのものを使う |

新しい2つのアプリは、コンソールで「My app is a monorepo」にチェックを入れ、アプリのフォルダ（`apps/portal` など）を入れて作りました。

## 3. amplify.yml を `applications:` の形で書く

モノレポでは、`amplify.yml` の `applications:` に、アプリ1つ分ずつ手順を並べます。各アプリが、自分の `appRoot` と同じ項目を使います。

```yaml:amplify.yml（コメントを除いた形）
version: 1
applications:
  # 基本情報：バックエンドをデプロイしてから画面をビルドする
  - appRoot: apps/fe
    backend:
      buildPath: /
      phases:
        build:
          commands:
            - node --version
            - npm install --cache .npm --prefer-offline --no-audit --no-fund
            - cd apps/fe && npx ampx pipeline-deploy --branch $AWS_BRANCH --app-id $AWS_APP_ID
    frontend:
      buildPath: /
      phases:
        build:
          commands:
            - npm run build -w fe
      artifacts:
        baseDirectory: apps/fe/.next
        files:
          - "**/*"
      cache:
        paths:
          - apps/fe/.next/cache/**/*
          - .npm/**/*
          - node_modules/**/*

  # 入口：画面だけ
  - appRoot: apps/portal
    frontend:
      buildPath: /
      phases:
        preBuild:
          commands:
            - npm install --cache .npm --prefer-offline --no-audit --no-fund
        build:
          commands:
            - npm run build -w portal
      artifacts:
        baseDirectory: apps/portal/.next
        files:
          - "**/*"

  # AWS AI：画面だけ。バックエンドは基本情報のアプリの、同じ名前のブランチのものを使う
  - appRoot: apps/aif
    frontend:
      buildPath: /
      phases:
        preBuild:
          commands:
            - npm install --cache .npm --prefer-offline --no-audit --no-fund
            - (cd apps/aif && npx ampx generate outputs --branch $AWS_BRANCH --app-id d2xxxxxxxx)
        build:
          commands:
            - npm run build -w aif
      artifacts:
        baseDirectory: apps/aif/.next
        files:
          - "**/*"
```

ポイントは3つです。

- **`buildPath: /`**：コマンドをリポジトリのいちばん上で動かす指定です。npm workspaces では、パッケージをいちばん上の `node_modules` に入れるためです。`baseDirectory` は、そこから数えたパス（`apps/fe/.next`）になります。
- **`ampx pipeline-deploy` は基本情報だけ**：バックエンドをデプロイするのは1つのアプリだけにします。終わると `apps/fe/amplify_outputs.json` ができ、画面のビルドがそれを読みます。
- **AWS AI は `ampx generate outputs`**：すでにあるバックエンドの接続先（`amplify_outputs.json`）を作るだけの命令で、デプロイはしません。`--branch $AWS_BRANCH` にしているので、dev ブランチのビルドは dev のバックエンドに、main は main のバックエンドにつながります。`$AWS_APP_ID` は自分（AWS AI）のアプリの ID になってしまうので、基本情報のアプリの ID を直接書いています。

`cd` を `( )` で囲んでいるのは、サブシェルの中だけで移動して、次の命令の場所（リポジトリのいちばん上）に影響させないためです。

:::note info
記事の中のアプリの ID（d2xxxxxxxx など）は伏せ字です。`amplify_outputs.json` の中身はテーブル名やログインのしくみの ID で、ブラウザに渡しても問題ないものですが、Git には入れていません。
:::

## 4. ハマりどころ

ここからは、実際にビルドが落ちたところです。

### ハマりどころ1：`AMPLIFY_MONOREPO_APP_ROOT` をブランチだけに設定しても読まれない

**起きたこと**：もとからある基本情報のアプリをモノレポに変えたとき、まず dev ブランチだけに環境変数 `AMPLIFY_MONOREPO_APP_ROOT=apps/fe` を設定して dev をビルドしました。すると、次のエラーで失敗しました。

```text
Cannot read 'next' version in package.json
```

**原因**：コンソールでモノレポとして新しく作ったアプリでは、この環境変数は自動で入ります。しかし、**すでにあるアプリは手で設定する必要があります**（公式の Monorepo build settings の説明）。このとき、ブランチごとの環境変数では、ビルドのこの段階で読まれませんでした。Amplify は、いちばん上の `package.json` を見て Next.js のバージョンを探し、そこに `next` がないので止まっていました。

**対策**：アプリ全体の環境変数として設定し直したら、ビルドが通りました。

:::note warn
アプリ全体に設定すると、**まだモノレポになっていないブランチ（このときは main）がビルドできなくなります**。動いている本番のサイトはそのままですが、本番に急ぎの直しが必要になったら、一時的に環境変数を外す必要があります。dev で確かめたら、早めに main にもモノレポを入れるのがおすすめです。
:::

あわせて、モノレポに移したあとの dev のデプロイで、**バックエンドのスタックに削除・作り直しが1件もなかったこと**を CloudFormation の記録で確かめました。`amplify/` の場所が変わってもリソースが作り直されないことは公式に書かれていなかったので、利用者と記録が消えないかを先に dev で見ています。

### ハマりどころ2：`npm ci` が止まる

**起きたこと**：本当は、ロックファイルとずれていたら止まる `npm ci` を使いたかったのですが、最初のビルドで止まりました。

**原因**：Amplify のパッケージ（`@aws-amplify/data-construct` など）は、zod などを自分の中に同梱しています（bundled dependencies）。`npm ci` は、その同梱の版をロックファイルとの食い違いと判断していました。ロックファイルを作り直しても直りませんでした。

**対策**：`npm install` にしています。ロックファイルどおりの版がほぼそのまま入ります。

### ハマりどころ3：画面だけのアプリで `ampx generate outputs` が権限エラーになる

**起きたこと**：AWS AI のアプリの最初のビルドで、`ampx generate outputs` が失敗しました。

**原因**：コンソールが AWS AI のアプリ用に作ったサービスロール（Amplify Hosting がビルドのときに使う IAM ロール）には、`cloudformation:GetTemplateSummary` が許されていませんでした。`generate outputs` は、基本情報のアプリのバックエンド（CloudFormation のスタック）の情報を読みに行くので、この権限が要ります。

**対策**：AWS AI のアプリのサービスロールを、**基本情報のアプリと同じもの**（バックエンドをデプロイするための `AmplifyBackendDeployFullAccess` が付いたロール）にしました。IAM のポリシーそのものは変えていません。

:::note
権限を足した新しいロールを作る方法もありますが、「同じバックエンドを読むアプリは、同じロールを使う」とそろえておくと、どのロールに何を足したかを追わずに済みます。必要な権限を細かく絞りたい場合は、エラーに出た操作を1つずつ足していく形になります。
:::

### ハマりどころ4：バックエンドに API を足したら、ビルドの順番に気をつける

**起きたこと**（起きる前に気づいたこと）：AWS AI の画面のビルドは、`generate outputs` で**そのときの**基本情報のバックエンドの接続先を読みます。

**原因**：基本情報のバックエンドに新しい API（Lambda とカスタムの操作）を足して push すると、3つのアプリのビルドがほぼ同時に始まります。AWS AI のビルドが、基本情報のバックエンドのデプロイより先に `generate outputs` を終えると、**新しい API が入っていない接続先**で画面ができあがります。

**対策**：今は手順で決めています。バックエンドに API を足したときは、**基本情報のビルドが終わってから、AWS AI のアプリをビルドし直す**。

:::note warn
ここはまだ自動になっていません。アプリが増えるなら、基本情報のビルドの最後に、Amplify の API（StartJob）で AWS AI のビルドを始めるなどの方法を考えたいところです。
:::

## 5. 2つ目のアプリから、同じバックエンドを呼ぶ

### 接続先の設定

AWS AI のアプリの中でも、やることは基本情報と同じで、`amplify_outputs.json` を `Amplify.configure` に渡すだけです。

```tsx:apps/aif/src/components/AmplifyClient.tsx（抜粋）
"use client";
import { Amplify } from "aws-amplify";
import type { ReactNode } from "react";

import outputs from "../../amplify_outputs.json";

Amplify.configure(outputs, { ssr: true });

export function AmplifyClient({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
```

手元で開発するときは、基本情報の sandbox（`npx ampx sandbox` で作る自分専用の開発環境）が作った `apps/fe/amplify_outputs.json` を、`npm run outputs:sandbox`（中身は `cp ../fe/amplify_outputs.json ./amplify_outputs.json`）でコピーして使っています。`amplify_outputs.json` は Git に入れません。

### スキーマの型を、別のアプリから読む

型付きの API クライアントは、バックエンドの定義（`apps/fe/amplify/data/resource.ts`）の `Schema` 型から作ります。モノレポなので、相対パスでそのまま読めます。

```ts:apps/aif/src/lib/aif-backend.ts（抜粋）
import { generateClient } from "aws-amplify/data";

import type { Schema } from "../../../fe/amplify/data/resource";

let client: ReturnType<typeof generateClient<Schema>> | null = null;
const api = () => (client ??= generateClient<Schema>());

export async function startSession(setId: string) {
  return unwrap(await api().mutations.startAifSession({ setId }, { authMode: "userPool" }));
}
```

`import type` にしているので、読み込むのは型だけで、バックエンドのコードがブラウザに送られることはありません。`client` を最初に使うときに作っているのは、ファイルを読み込んだ時点で作ると、`Amplify.configure` より前に作られることがあるためです。

ログインは同じ Cognito のユーザープールなので、**基本情報で登録した人は、登録し直さずに AWS AI でもログインできます**。

:::note info
サブドメインをまたいで「ログインしたまま」にする（cookie の Domain を `.study-shiken.com` にする）設定は、adapter-nextjs の公式の説明で試験的な扱いでした。今は「アカウントは共通、ログインはサイトごと」にしていて、dev 用のサブドメインで試してから決める予定です。
:::

## 6. 既存のバックエンドに、2つ目のアプリ用の Lambda と表を足す

### 表は試験ごとに分けた

最初は、基本情報の記録の表に `exam`（"fe" / "aif"）の項目を足す案でした。しかし、それだと**基本情報のマイページ・解き直し・学習日記などの Lambda すべてに「基本情報だけ」の絞り込みを足す**必要があります。本番で動いている基本情報の動きを変えたくなかったので、AWS AI 専用の表を足しました。

```ts:apps/fe/amplify/data/resource.ts（抜粋）
AifAttempt: a
  .model({
    userId: a.string().required(),
    setId: a.string().required(),
    correctCount: a.integer().required(),
    total: a.integer().required(),
    rate: a.integer().required(),
    byDomain: a.json().required(),
    submittedAt: a.datetime().required(),
  })
  // マイページで本人の受験を新しい順に読む・退会で消すための索引
  .secondaryIndexes((index) => [index("userId").sortKeys(["submittedAt"])])
  .disableOperations(READ_ONLY)
  .authorization((allow) => [allow.ownerDefinedIn("userId").identityClaim("sub").to(["read"])]),
```

本人は読むだけ、書くのは Lambda だけにしています。ブラウザから直接書けると、時間や結果を書き換えられてしまうためです。

API は、Lambda を呼ぶカスタムの操作にしています。

```ts:apps/fe/amplify/data/resource.ts（抜粋）
startAifSession: a
  .mutation()
  .arguments({ setId: a.string().required() })
  .returns(a.json())
  .handler(a.handler.function(startAifSession))
  .authorization((allow) => [allow.authenticated()]),
```

AppSync の認可ルールでログインしている人だけに絞ったうえで、Lambda の最初でも、もう一度確かめています。

```ts:apps/fe/amplify/functions/aif-submit-attempt/handler.ts（抜粋）
export const handler: Schema["submitAifAttempt"]["functionHandler"] = async (event) => {
  const sub = requireSub(event.identity); // ゲストなら「ログインが必要です」で止める
  // ...
};
```

### Lambda の権限は「関数ごとに、使う表だけ」

`backend.ts` では、関数ごとに「読むだけの表」「読み書きする表」を一覧にして、そこから権限と環境変数（表の名前）を付けています。AWS AI 用の関数を足すときも、この一覧に行を足すだけです。

```ts:apps/fe/amplify/backend.ts（抜粋）
const ACCESS: [typeof backend.getSet, Access][] = [
  // ……基本情報の関数……
  [backend.startAifSession, { read: [], write: ["TABLE_AIF_SESSION"] }],
  [backend.saveAifSession, { read: [], write: ["TABLE_AIF_SESSION"] }],
  [
    backend.submitAifAttempt,
    { read: [], write: ["TABLE_AIF_SESSION", "TABLE_AIF_ATTEMPT", "TABLE_AIF_ANSWER_HISTORY", "TABLE_USER_STATS"] },
  ],
  [backend.getAifMyStats, { read: ["TABLE_AIF_ATTEMPT", "TABLE_USER_STATS"], write: [] }],
];

for (const [fn, access] of ACCESS) {
  const lambda = fn.resources.lambda;
  const grant = (env: TableEnv, table: ITable, canWrite: boolean) => {
    if (canWrite) table.grantReadWriteData(lambda);
    else table.grantReadData(lambda);
    fn.addEnvironment(env, table.tableName);
  };
  for (const env of access.read) grant(env, tables[TABLE_ENV[env]], false);
  for (const env of access.write) grant(env, tables[TABLE_ENV[env]], true);
}
```

AWS AI の関数は、基本情報の表（受験の記録など）には触れません。例外は連続学習日数の表（`UserStats`）で、これは「試験をまたいで1つ」と決めたので、両方の試験から書きます。

:::note warn
Amplify のテーブルに `grantReadData` を付けても、索引（GSI）への Query の権限は付きませんでした。索引は「テーブルの ARN/index/索引名」という別の場所として扱われるためです。索引を使う関数には、その1つの索引への `dynamodb:Query` だけを `addToRolePolicy` で足しています。

```ts
backend.getAifMyStats.resources.lambda.addToRolePolicy(
  new PolicyStatement({
    actions: ["dynamodb:Query"],
    resources: [`${tables.AifAttempt.tableArn}/index/${USER_ID_INDEX.AifAttempt}`],
  }),
);
```
:::

退会の Lambda（`deleteAccount`）の一覧にも、AWS AI の表を足しました。アカウントが共通なので、**新しい試験の表を足したら、退会で消す表も必ず増やす**必要があります。

## 7. 問題のデータは DB に入れず、Lambda に同梱した

AWS AI の問題（問題文・正解・解説）439問は、DynamoDB に入れていません。スクリプトで1つの JSON（約1.7MB）にして、Lambda のフォルダに置いています。Lambda をビルドするとき（esbuild）に、JSON の中身がプログラムに取り込まれます。

```ts:apps/fe/amplify/functions/_lib/aif.ts（抜粋）
import poolJson from "./aif-pool.json";

const pool = poolJson as unknown as { sets: AifSet[]; questions: Record<string, AifPoolQuestion> };

/** 画面に送ってよい項目だけを取り出す（正解・解説を入れない） */
export function toPublicQuestion(q: AifPoolQuestion): PublicQuestion {
  return { id: q.id, domain: q.domain, topic: q.topic, question: q.question, choices: q.choices, answerCount: q.answerCount };
}
```

DB に入れなかった理由は2つです。

- **投入の手間がない**：sandbox・dev・本番の3つの環境に、それぞれ問題を入れる必要がありません。push すれば、そのブランチの Lambda に問題が入ります。
- **画面とずれない**：同じスクリプトが、画面用のファイル（正解なし）と Lambda 用のファイル（正解・解説あり）を同時に書くので、片方だけ古いということが起きません。2つのファイルが今の問題と合っているかは、単体テストでも確かめています。

正解・解説はブラウザに先に送らず、提出して採点したあとにだけ返します。画面から「この問題を採点して」という問題の ID の一覧は受け取らず、サーバーに保存したセッションの回の ID から、採点する問題を決めています。受け取ってしまうと、好きな問題の正解を聞き出せてしまうためです。

:::note
基本情報のほうは、問題を DynamoDB に入れています（問題文と正解を別の表にして、正解の表を読める Lambda を絞る形）。問題の数や更新の多さ、管理画面の有無などで、どちらが合うかは変わると思います。
:::

## 8. 純粋なロジックを packages に置き、画面と Lambda の両方で使う

採点や回の組み方は `packages/aif-core` に置き、Next.js の画面と Lambda の両方から読んでいます。

```ts:apps/fe/amplify/functions/aif-submit-attempt/handler.ts（抜粋）
import { chosenText, gradeSet, parseAnswerMap } from "@study-shiken/aif-core/grading";
import { decideSubmission, durationSec } from "@study-shiken/aif-core/session";
```

AWS AI では、ログインしていない人（ゲスト）も一部の回を解けます。ゲストの採点は Next.js のサーバーアクション、ログインした人の採点は Lambda で行いますが、**どちらも同じ `gradeSet` を使う**ので、採点の決まり（複数選択は、選んだ組が正解の組とちょうど同じときだけ正解）が食い違いません。DB や画面に触れない純粋な関数にしているので、単体テストもしやすくなります。

逆に、**基本情報と AWS AI で共通の採点のパッケージは作りませんでした**。基本情報は正解が1つで記号がア〜コ、AWS AI は複数選択があり記号が A〜E と形が違い、まとめると本番で動いている基本情報の採点にも手が入るためです。共通にしたのは、ボタンやカードなど、3つのアプリで中身が同じだった画面の部品（`packages/ui`）だけです。

## おまけ：www からの転送は next.config.ts の redirects で

入口のアプリには `study-shiken.com` と `www.study-shiken.com` の2つのドメインをつなぎ、www をトップへ転送するルールを Amplify のアプリに設定しました。ところが、**サーバーで動く Next.js のアプリの下のページ（/about など）が転送されません**でした。

そこで、Next.js の `redirects` で、アクセスしてきたドメインが www のときだけ転送しています。

```ts:apps/portal/next.config.ts（抜粋）
async redirects() {
  return [
    {
      source: "/:path*",
      has: [{ type: "host", value: "www.study-shiken.com" }],
      destination: "https://study-shiken.com/:path*",
      permanent: true, // 308
    },
  ];
},
```

同じページが2つの URL で見えると、検索エンジンが別のページと数えてしまうので、早めに直しておくと安心です。

## まとめ

| やったこと | ポイント |
| --- | --- |
| モノレポにする | npm workspaces だけ。最初は「今のアプリを apps/fe に移すだけ」にして、本番の動きが変わらないことを先に確かめる |
| Amplify アプリを3つに | バックエンドをデプロイするのは1つだけ。ほかは `ampx generate outputs --branch $AWS_BRANCH --app-id <バックエンドのアプリ>` |
| ハマりどころ | `AMPLIFY_MONOREPO_APP_ROOT` はアプリ全体に／`npm ci` は止まる／画面だけのアプリのサービスロールに `cloudformation:GetTemplateSummary` が要る／API を足したらビルドの順番に注意 |
| バックエンドに足す | 表はアプリごとに分ける、Lambda の権限は関数ごとに使う表だけ、退会の対象も忘れずに |
| データ | 更新が少ない読み取り専用のデータは、Lambda に同梱すると環境ごとの投入が要らない |

「アプリは増やしたいけれど、ログインと DB は1つにしたい」という個人開発には、合っている形だと感じています。同じように Amplify Gen 2 でアプリを増やそうとしている方の参考になればうれしいです。

できあがったサイトは https://study-shiken.com から見られます（すべて無料です）。

## 参考

- [Configuring monorepo build settings（Amplify Hosting のユーザーガイド）](https://docs.aws.amazon.com/amplify/latest/userguide/monorepo-configuration.html)
- [Monorepo setup（Amplify Gen 2 のドキュメント）](https://docs.amplify.aws/vue/deploy-and-host/fullstack-branching/monorepos)
- [npm workspace の使い方（Qiita）](https://qiita.com/frozenbonito/items/8230d4a3cb5ea1b32802)
- [手を動かして0から理解するAmplify Gen2（Qiita）](https://qiita.com/moritalous/items/76a05676a564960ac974)
