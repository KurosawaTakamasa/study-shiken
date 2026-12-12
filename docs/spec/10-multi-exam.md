# 10 複数の試験に広げる計画（スタディしけん：入口・基本情報・AWS AI プラクティショナー）

> 2026-11-28 作成（開発者の依頼）。**この文書は計画です。開発者の確認のあとで実装に入ります。**
> 決まっていないことは、最後の「要確認事項」に書いています。

## 1. 決まったこと（2026-11-28 開発者の決定）

| 項目 | 決定 |
| --- | --- |
| 入口のページ | `study-shiken.com`（ルートのドメイン）に、試験を選ぶ入口を置く |
| 基本情報 科目B | `fe.study-shiken.com` のまま（URL を変えない。検索の順位を保つ） |
| AWS AI プラクティショナー | 新しいサブドメイン `aif.study-shiken.com` |
| ログイン | 試験どうしで共通の1つのアカウント（今の Cognito を使い回す） |
| 開発用フォルダ | 1つのリポジトリ（モノレポ）`study-shiken` にまとめる（`apps/` と `packages/`） |
| 今回の範囲 | 計画と仕様書まで → 開発者の確認後に実装に入る |
| AWS AI の問題の元 | artifact のストック380問（基本250＋応用130）と、別ファイルの35問（ブラッシュアップして足す） |

## 2. 全体の形

```
study-shiken.com            ← 入口（apps/portal）。試験を選ぶ・お知らせ・運営者・規約
 ├ fe.study-shiken.com      ← 基本情報 科目B（apps/fe。今のアプリ）
 └ aif.study-shiken.com     ← AWS AI プラクティショナー（apps/aif。新規）

バックエンド（Cognito・Amplify Data・Lambda）は1つ。今の基本情報の Amplify アプリが持ち続ける。
```

### 2-1. フォルダの構成（モノレポ）

```
02_dev/study-shiken/                 ← 1つの Git リポジトリ（今の kamokub-app を改名）
 ├ apps/
 │  ├ portal/    入口（Next.js。静的なページが中心）
 │  ├ fe/        基本情報 科目B（今の src/・content/・scripts/・tests/ をここへ移す）
 │  └ aif/       AWS AI プラクティショナー（Next.js）
 ├ packages/
 │  ├ backend/   amplify/（Cognito・データ・Lambda）。今の amplify/ をここへ移す
 │  ├ exam-core/ 試験に共通の純粋な部品：採点・時間・セッション・連続日数・次の回 など（今の shared/ の大部分）
 │  └ ui/        共通の画面部品：ボタン・カード・ヘッダーの枠・解答画面の部品 など
 ├ docs/         全体の計画・運用。試験ごとの仕様は docs/fe/・docs/aif/
 ├ package.json  npm workspaces（1つのリポジトリで複数のパッケージを扱うしくみ）の設定
 └ amplify.yml   Amplify Hosting のビルド手順（applications: に3つのアプリ）
```

- **npm workspaces** を使う（Amplify Hosting が自動で対応する形。公式：monorepo-configuration）。Turborepo・pnpm は入れない（設定が増えるため）。
- `shared/` は、試験に関係ない部分を `packages/exam-core` へ、基本情報だけの部分（擬似言語・科目Bの採点の決まりなど）を `apps/fe` に残す。どれをどちらに置くかは、移すときに1ファイルずつ決めて記録する。
- 一度に全部を動かさない。**最初は「今のアプリをそのまま apps/fe に移す」だけ**にして、本番の動きが変わらないことを確かめてから、共通部品を少しずつ切り出す（4章の順番）。

### 2-2. Amplify Hosting（3つのアプリ）

| Amplify アプリ | appRoot | 役割 | ドメイン |
| --- | --- | --- | --- |
| 今のアプリ（`d2qyfr6ai85ouq`） | `apps/fe` | バックエンドのデプロイ（`ampx pipeline-deploy`）＋基本情報の画面 | fe.study-shiken.com |
| `study-shiken-portal`（`d2f4zmq2cxqz5u`。2026-11-29 作成） | `apps/portal` | 入口の画面だけ | study-shiken.com |
| `study-shiken-aif`（`d3n44yb3qo54g2`。2026-11-29 作成） | `apps/aif` | AWS AI の画面だけ。バックエンドは `npx ampx generate outputs --branch main --app-id d2qyfr6ai85ouq` で今のものを使う | aif.study-shiken.com |

- 公式のおすすめは「バックエンドを専用の Amplify アプリでデプロイ」だが、**今の本番の利用者（Cognito）と記録（DynamoDB）は今のアプリが持っている**。新しいアプリに移すと別のリソースが作られ、利用者と記録の移し替えが必要になるので、バックエンドは今のアプリに残す。
- 今のアプリは、appRoot を変えるときに環境変数 `AMPLIFY_MONOREPO_APP_ROOT=apps/fe` を**手で設定する必要がある**（公式）。**本番に関わる設定なので、変える前に開発者に確認する**（CLAUDE.md のルール5）。dev ブランチだけに先に当てて確かめる。
- `amplify/` を `packages/backend` へ移しても、デプロイは同じアプリ・同じブランチなので、リソースが作り直されないはず。**ただし公式に書かれていないので、dev で差分（CloudFormation の変更セット）を見てから main に進める**。作り直しが出るなら、`amplify/` は `apps/fe` の中に残す。

### 2-3. 共通のログイン

- 利用者は1つの Cognito ユーザープールにいる。AWS AI のアプリも同じプールを使うので、**今の利用者は登録し直さずに AWS AI を使える**。
- **サブドメインをまたいでログインしたままにする**（fe でログインしたら aif でもログイン済み）には、ログインの cookie の Domain を `.study-shiken.com` にする必要がある。adapter-nextjs のこの設定は、公式で「Experimental（試験的）」とされている。
  - **dev で試してから決める**。うまくいかない・不安定なら、「アカウントは共通、サイトごとにログインし直す」にする（それでも登録は1回で済む）。
- 記録のデータには `exam`（"fe" / "aif"）の項目を足して、マイページ・連続日数・学習日記を試験ごとに分ける。**連続学習日数は試験をまたいで数えるか**は要確認（9章）。

## 3. AWS AI プラクティショナー（AIF-C01）の仕様（たたき台）

### 3-1. 試験の事実（2026-11-28 に AWS 公式で確認）

| 項目 | 内容 | 出典 |
| --- | --- | --- |
| 問題数 | 65問（採点される50問＋採点されない15問。どれが採点外かは分からない） | 試験ガイド |
| 形式 | 単一選択（4択で正解1つ）と、複数選択（5つ以上から正解2つ以上） | 試験ガイド |
| 時間 | 90分 | 認定のページ |
| 採点 | 100〜1,000 のスケールスコア、700 で合格。分野ごとの足切りはない（補償型） | 試験ガイド |
| 分野と配点 | 1 AI と ML の基礎 20%／2 生成AIの基礎 24%／3 基盤モデルの応用 28%／4 責任ある AI のガイドライン 14%／5 AI ソリューションのセキュリティ・コンプライアンス・ガバナンス 14% | 試験ガイド |
| 受験 | ピアソン VUE のテストセンターかオンライン。日本語あり。15,000円（税が別にかかる場合あり） | 認定のページ・受験料のページ |
| 有効期間 | 3年 | 認定のページ |

- 分野の日本語名は、公式の日本語の試験ガイドで確かめてから画面に使う（まだ確かめていない）。
- 「スケールスコア」の計算方法は公開されていない。**このアプリでは「700点相当」のような換算をしない**。正答率と分野別の正答率で示し、「本番の合格の目安は 700/1000（換算方法は非公開）」と説明だけする。

### 3-2. 画面と機能（基本情報のアプリの形をそのまま使う）

| 基本情報 | AWS AI | 違い |
| --- | --- | --- |
| 模擬試験（20問・100分） | 模擬試験（**65問・90分**。分野の配点どおりに出す） | 複数選択に対応する |
| 練習（5問） | 分野別の練習（10問など。分野を選ぶ） | |
| 1問ずつ | 1問ずつ（分野・テーマ・基本/応用で選ぶ） | |
| 結果画面・次にやること・解説の開け閉め | 同じ。分野別の正答率を5分野で | |
| マイページ | 同じ（AWS AI の記録だけを出す） | |
| 擬似言語を動かす | なし | |
| 解説記事 | あと回し（公開後に SEO として） | |

- **複数選択**：正解を複数持てるようにする（今の基本情報の正解は `answer: Choice` の1つだけ）。採点は「選んだものが正解の組と完全に一致したときだけ正解」（本番と同じく部分点なし）。画面は、正解の数を「（2つ選択）」と出し、選んだ数が足りないときは解答できないようにする。
- **正解と解説はブラウザに先に送らない**（CLAUDE.md のルール1）。問題文と正解・解説を別のファイルに分け、採点はサーバー側で行う。基本情報と同じしくみを使う。
- **ゲストの範囲**（ログインしなくても使える範囲）は要確認（9章）。

### 3-3. 問題（ストックの取り込み）

| ストック | 数 | 形 | 特徴 |
| --- | --- | --- | --- |
| artifact「AWS認定 AIプラクティショナー 練習問題」 | 380問（基本250・応用130）。分野1〜5：76・91・107・53・53問（配点の比とほぼ同じ）。複数選択47問 | 問題文・選択肢・正解・解説・分野・テーマ（応用は難易度も） | 解説は1つの文章。オリジナル問題 |
| 別ファイル「未出題論点 コンプリート演習」 | 35問（13・6・6・5・5問） | 選択肢ごとの正誤の理由・まとめ | Amazon Nova、プロンプトキャッシュ、Bedrock Flows、自動推論チェックなど、新しい論点が中心 |

**取り込みの手順**（基本情報の問題と同じ流れ。docs/spec/06-question-pool.md）

1. **変換**：2つのストックを、問題文（body）と正解・解説（key）を分けた1問1ファイルの形にする。ID は `aif-0001` から。元の ID（`D1-001`・`H5-018`・35問の番号）は対応表に残す。状態はすべて `draft`。
2. **ブラッシュアップ（35問）**：書き方を380問にそろえる（「どれでしょうか」→「最も適切なものはどれか。」、複数選択は「（2つ選択）」）。選択肢ごとの理由は、解説の「選択肢ごとの解説」に入れる。380問と論点が重なる問題（半教師あり学習・Canvas・Ground Truth など）は、角度を変えて書き直すか、重なりとして印を付けて開発者が選ぶ。
3. **事実の確認**：AWS のサービス名・機能・上限は変わりやすい。とくに新しい機能（Nova のモデルの種類、プロンプトキャッシュ、Intelligent Prompt Routing、クロスリージョン推論、Q Apps、Bedrock Flows、Guardrails の自動推論チェックなど）は、AWS の公式ドキュメントで確かめ、問題ごとに「確認日」と出典を残す。
4. **検証**：問題を作ったのとは別のセッションで、正解を見ずに解いて確かめる（基本情報のスキル kamokub-question-verify と同じ考え方。AWS AI 用のスキルを作る）。合ったものを `reviewed` にする。
5. **公開できるのは `reviewed` か `published` の問題だけ**（CLAUDE.md のルール6。投入スクリプトで必ず確かめる）。
6. **著作権・表記**：オリジナル問題であることを確かめる（AWS の実際の試験問題や他社の問題集を写していないこと）。サイトには「AWS とは関係のない非公式の学習サイト」であることと、商標の表記を出す。

## 4. 進める順番（マイルストーン案）

1回の作業は1マイルストーン以内。各マイルストーンの最後に lint・test・build・E2E、progress.md の更新、コミット。**本番への反映は、これまでどおり開発者の指示があったときだけ。**

| # | 名前 | やること | 本番への影響 |
| --- | --- | --- | --- |
| MX-0 | 計画の確認 | この文書の確認と、9章の要確認事項の決定 | なし |
| MX-1 | モノレポに移す | ブランチ `monorepo` で、今のアプリを `apps/fe` に、`amplify/` を `packages/backend`（または apps/fe の中）に移し、npm workspaces にする。**中身は変えない**。lint・test・build・E2E がすべて通ることを確かめる | なし（別ブランチ） |
| MX-2 | dev で確かめる | Amplify の dev ブランチだけに `AMPLIFY_MONOREPO_APP_ROOT` を設定（**開発者の確認のあと**）し、dev に入れてビルド。バックエンドの変更セットに作り直しがないこと、dev のサイトで E2E が通ることを確かめる。そのあと main（開発者の指示） | dev → 指示のあと本番 |
| MX-3 | ローカルのフォルダの改名 | `02_dev/kamokub-app` → `02_dev/study-shiken`。Dropbox の同期から重いフォルダを外し直す。Claude Code は新しいフォルダで開き直す（作業の記録〈メモリー〉を移す） | なし |
| MX-4 | 共通部品の切り出し | `packages/exam-core`（採点・時間・セッション など）と `packages/ui` に、基本情報で使っている部品を移す。**複数選択の採点**をここで足す。基本情報の E2E がすべて通ることを確かめる | 基本情報の見た目・動きは変えない |
| MX-5 | 入口（portal） | `apps/portal` を作る（試験のカード・運営者・規約・お知らせ）。Amplify アプリを作り、`study-shiken.com` につなぐ（**ドメインの設定は開発者の確認のあと**） | 新しいページの公開 |
| MX-6 | 問題の取り込み | 3-3 の手順1〜3（変換・35問のブラッシュアップ・事実の確認）。`content:check` の AWS AI 版 | なし |
| MX-7 | AWS AI のアプリ（最小限） | `apps/aif`：模擬試験・分野別の練習・1問ずつ・結果画面。ゲストの範囲。共通のログイン（cookie の Domain を dev で試す） | なし（公開は次） |
| MX-8 | 問題の検証 | 3-3 の手順4（別のセッションで解いて確かめる） | なし |
| MX-9 | AWS AI の公開 | Amplify アプリを作り `aif.study-shiken.com` につなぐ。reviewed の問題だけを入れる。マイページの試験ごとの切り替え | 新しいサイトの公開 |

## 5. 守ること（今のルールをそのまま広げる）

- 正解と解説はブラウザに先に送らない。使ってよいかの判定はサーバー側でも行う（どの試験でも同じ）。
- 本番の削除・上書き、IAM の変更、課金に関わる操作（新しい Amplify アプリ・ドメインの設定を含む）は、実行の前に開発者に確認する。
- 基本情報の URL は変えない（検索の順位を守る）。
- コメントの書き方（CLAUDE.md）は、すべてのアプリと packages で同じ。

## 6. 気をつけること（リスク）

| リスク | 対策 |
| --- | --- |
| モノレポに移したときに、本番のビルドが壊れる | 別ブランチ → dev の環境変数だけ先に変える → dev で E2E → main、の順。戻すときは環境変数を戻して前のコミットに |
| バックエンドのリソースが作り直される（利用者・記録が消える） | dev で CloudFormation の変更セットを見て、作り直し（Replacement）がないことを確かめてから進める。あれば amplify/ を動かさない |
| サブドメインをまたぐログインが不安定（公式で試験的） | dev で試す。だめならサイトごとにログイン（アカウントは共通） |
| AWS の情報が古くなる | 問題ごとに確認日と出典。サービスの名前の変更（例：SageMaker → SageMaker AI）に注意 |
| 作業の場所（フォルダ）が変わり、Claude Code の記録が引き継がれない | MX-3 で記録（メモリー）を新しい場所に移す。改名は、ほかの作業が止まっているときに行う |

## 7. 費用（目安）

- Amplify アプリが3つになる。Amplify Hosting の料金はビルドの時間と配信の量によるので、アプリが増えるだけでは大きくは増えない見込み。バックエンドは1つのまま。
- ドメインは今の `study-shiken.com` のサブドメインを使うので、追加の購入はない。

## 8. この計画で変わる仕様書

- `docs/spec/00-overview.md`（全体の構成図・用語）、`01-architecture.md`（モノレポ・3つのアプリ）、`02-data-model.md`（`exam` の項目・複数の正解）、`08-roadmap.md`（MX の追加）。基本情報だけの仕様は、MX-1 のときに `docs/fe/` へ移す。

## 9-0. 決まったこと（2026-11-28 開発者の決定。計画を了承）

- この計画で進める（MX-1 から）。本番の Amplify の設定を変える MX-2 の前に、もう一度確認を取る。
- AWS AI のゲストの範囲：基本情報と同じ考え方（模擬試験の最初の数回と、分野別の練習の一部だけログインなし。結果は記録しない。数は MX-7 で決める）。
- 連続学習日数：試験をまたいで1つ（どちらの試験を解いても「学習した日」）。
- GitHub のリポジトリ名：今は変えない（手元のフォルダ名だけ study-shiken にする）。

## 9-1. MX-1 の記録（2026-11-28）

- ブランチ `monorepo` で、今のアプリ一式（src・shared・amplify・content・scripts・tests・tools・設定ファイル）を、**中身を変えずに** `apps/fe` へ移した。
  `amplify/` と `shared/` の間に相対パスの読み込みがあるので、MX-1 では `amplify/` も `apps/fe` の中に置いたまま（`packages/backend` への切り出しは MX-4 で決める）。
- いちばん上の `package.json` を npm workspaces にし、`package-lock.json` を作り直した。`.gitignore` は、どのフォルダの node_modules・.next なども無視する形に。
- `amplify.yml` を `applications:`（appRoot: apps/fe、buildPath: /）の形に書き換えた。**本当に動くかは MX-2 の dev のビルドで確かめる。**
- CLAUDE.md の最初に「リポジトリの形」の節を足し、README を書き直した。
- 確認：`apps/fe` で lint・単体テスト 932本・build・E2E 221本がすべて通過。

## 9-2. MX-2 の記録（2026-11-28）

- 開発者の確認のあと、dev ブランチだけに `AMPLIFY_MONOREPO_APP_ROOT=apps/fe` を設定して dev に入れた → ジョブ99が「Cannot read 'next' version in package.json」で失敗。
  **ブランチの環境変数は、この段階では読まれない**（アプリ全体の環境変数が必要）。dev のサイトは前のビルドのまま動いていた。
- 開発者の決定（「すぐにアプリ全体に設定」）で、アプリ全体の環境変数に設定し直した（今ある `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` は残した）→ ジョブ100が成功。
- dev のバックエンドの21個のスタックで、更新の間に削除・作り直し・失敗が0件だったことを CloudFormation の記録で確かめた。
- dev のサイトでゲストの E2E 117本が通過（スキップ1本はログインを使うテスト）。SSR で問題・記事のファイル（process.cwd() から数えるパス）も読めている。
- **注意：アプリ全体に設定したので、main にモノレポを入れるまでは main をビルドできない**（今の本番サイトはそのまま動く）。本番に急ぎの直しが要るときは、環境変数を一時的に外す。
- 次：main への反映（開発者の指示）。そのあと MX-3（手元のフォルダの改名）。

## 9-3. MX-6・MX-7（前半）の記録（2026-11-28）

- 開発者の指示「MX-6 も並行して進めて」「アプリ本体の作成も進めておいて」「100人まで人数を増やしてOK」で、ワークフローと分身で並行して進めた。
- **取り込み**：ストック2つを `apps/aif/content/stock/` に保存し、`apps/aif/scripts/import-stock.mjs` で body・key に分けて415問（aif-0001〜0415、全問 draft）に。
- **35問のブラッシュアップ**：380問の文体にそろえ、正解の位置の偏り（元はほとんど A）を直し、380問との重なりを `key.overlapWith` に記録（19問）。
- **全問の事実確認**（52人）：AWS 公式ドキュメントで確かめ、`key.factCheck` に出典を記録。直した66問、正解が変わった問題0問。
- **大きな発見**：2026-07-30 から、Amazon Kendra・Amazon Q Business・Amazon Bedrock Agents（今は Agents Classic）・SageMaker AI の A2I・Clarify・Ground Truth・Model Monitor が新しい利用者を受け付けていない（保守モード。AWS の告知 2026-06-30）。今の試験ガイドの出題範囲にもこれらはなく、かわりに Amazon Quick（今は AWS Quick）・Kiro・Amazon Bedrock AgentCore・Strands Agents が入っている。Nova Canvas・Nova Reel は 2026-09-30 に提供終了。
- **開発者の決定**（選択式の質問）：保守モードのサービスを正解にした問題は、今の範囲のサービスで書き直す（書き直せないものは `key.exclude` で出題から外す）／新しく範囲に入ったサービスの問題を作る／似た問題は両方残す（同じ回には一緒に入れない）。
- **書き直しと新作**（54人）：36問を書き直し（外した問題は0問）、AgentCore・Strands Agents・Kiro・Quick・Bedrock のナレッジベース・評価・ガードレールの新しい問題を24問（aif-0416〜0439）。書き直しと新作の60問は、別のエージェントが正解を見ずに解き、60問すべて一致。
- 全439問：形の確認でエラー0件、保守モードのサービスを正解にした問題0問。分野別 89・101・130・59・60問。1つ選ぶ問題の正解の位置は A〜D にほぼ均等。
- **画面（MX-7 前半）**：`apps/aif` に Next.js の最小版（ゲストだけ。模擬試験65問・90分、分野別の練習、結果画面、複数選択）。正解・解説は提出後にサーバーから返す。`exclude` の問題は出さず、似た問題は同じ回に入れない。lint・単体テスト17本・build・E2E 4本が通過。
- 残り：問題の検証（MX-8。全問を正解を見ずに解く）→ reviewed にする。ログイン・記録（MX-7 後半）。AWS AI 用の Amplify アプリと公開（MX-9）。分野の日本語名を公式の日本語ガイドで確かめる。

## 9-4. MX-8・MX-5 の記録（2026-11-28）

- **MX-8 検証**（82人）：書き直し・新作の60問に続き、残りの379問も、作った人とは別のエージェントが正解（key）を見ずに解いた。379問すべて一致（書き方を直した4問は、別の人がもう一度解いて一致）。人の判断が要る問題0問。
- 全439問を reviewed にした。自動の権限の判定で一度止められたので、開発者に確認し、「私に任せる」（2026-11-28）の指示で実行した。`apps/aif` は `AIF_ALLOW_DRAFT` なしで build・E2E が通る。
- **MX-5 入口**：`apps/portal`（ポート 3002）に study-shiken.com の入口を作った。トップ（試験のカード：基本情報＝公開中で fe.study-shiken.com へ、AWS AI＝準備中。`src/lib/exams.ts` の status を "open" にすると公開に切り替わる）、お知らせ、運営者（肩書きだけ）、規約とプライバシーは fe のページへのリンク、非公式の表記、SEO（canonical・OGP・構造化データ・robots・sitemap）。lint・単体テスト7本・build・E2E 4本が通過。
- 残り：portal と aif の Amplify アプリを作り、study-shiken.com・aif.study-shiken.com につなぐこと（**本番に関わるので開発者の確認のあと**）。AWS AI のログイン・記録（MX-7 後半）。MX-3（手元のフォルダの改名）。MX-4（共通部品のまとめ）。入口専用の SNS カードの画像。

## 9-5. MX-4 の記録（2026-11-28）

- 開発者の指示「MX-3 と 4 を実行して本日の作業を終了する」。
- 3つのアプリにコピーで重なっていた画面の部品（Button・Card〈Card・Notice・PageHeader〉）を `packages/ui`（パッケージ名 `@study-shiken/ui`）にまとめた。3つのコピーは、先頭の説明を除いて中身が同じだった。
- 各アプリの `src/components/ui/Button.tsx`・`Card.tsx` は、`@study-shiken/ui` を読み込み直す（再エクスポートする）だけの短いファイルにした（今ある `@/components/ui/…` の読み込みを書き換えずに済むように）。
- 各アプリに、`next.config.ts` の `transpilePackages: ["@study-shiken/ui"]`（パッケージの TypeScript を Next.js に変換させる）と、`globals.css` の `@source "../../../../packages/ui/src"`（Tailwind にパッケージの中のクラス名も探させる）を足した。
- 確認：3つのアプリで lint・単体テスト（932・17・7本）・build が通過し、作られた CSS にパッケージの中のクラスが入っていることを確かめた。E2E は基本情報220本・AWS AI 4本・入口4本が通過（時間切れのテスト1本は、パソコンの負荷が高い時間帯に落ち、1本だけで流すと通過）。
- **今回まとめなかったもの**：採点・時間・セッションなどのロジック（`packages/exam-core`）。基本情報（正解1つ・記号はア〜コ）と AWS AI（複数選択・記号は A〜E）で形が違い、まとめると基本情報の採点にも手が入るため。AWS AI のログイン・記録（MX-7 後半）を作るときに、あわせて決める。

## 9-6. MX-3 の記録（2026-11-28）

- 開発サーバーを止めてから、`02_dev/kamokub-app` を `02_dev/study-shiken` に改名した（GitHub のリポジトリ名は kamokub-app のまま）。
- 重いフォルダの Dropbox の同期から外す印は、改名のあとも残っていた（test-results だけ、Playwright が作り直すたびに消えるので付け直した）。
- Claude Code のメモリーを、新しいパスの側（-02-dev-study-shiken）へコピーし、開発の場所のメモリーを書き換えた。
- 新しい場所で、3つのアプリの単体テスト（932・17・7本）が通ることを確かめた。MX-4 の版の dev のビルド（ジョブ107）が成功し、dev のサイトでゲストの E2E 117本が通過。
- **開発者の手作業**：Claude Code を新しいフォルダ（~/Dropbox/02_dev/study-shiken）で開き直す。手元の `再生成手順.txt`（コミットしていない直し）の中のパスを `02_dev/study-shiken` に直す。

## 9-7. MX-7 後半（ログイン・記録・マイページ）の決定（2026-11-29）

- 開発者の決定（選択式の質問）：
  - **出題の形**：基本情報と同じく「決まった回」にする（模擬試験 第1回〜、分野別の練習 分野ごとに第1回〜）。毎回ランダムに選ぶ形はやめる。
  - **ゲストの範囲**：模擬試験の第1回と、分野別の練習の各分野の第1回だけ。結果は記録しない。
  - **記録の表**：AWS AI 専用の表（AifSession・AifAttempt・AifAnswerHistory）を作る。基本情報の表に `exam` の項目を足す案（2-3）はとらない。
    基本情報のマイページ・解き直し・学習日記の Lambda に手を入れずに済み、本番の基本情報の動きが変わらないため。
- Claude の判断（開発者に計画を示したもの）：
  - 採点と保存は、共通のバックエンド（apps/fe/amplify）の Lambda で行う。ログインしているかは Lambda の最初に requireSub で確かめる。
  - Lambda が使う問題（reviewed・published だけ）と回の組は、スクリプトで1つの JSON にして Lambda に同梱する（DB に投入しない）。
    sandbox・dev・本番の3か所への投入が要らず、画面とサーバーで中身がずれないため。
  - AWS AI のロジック（複数選択の採点・分野・回の組み方・ゲストの範囲）は `packages/aif-core` に置き、画面と Lambda の両方から使う。
    `packages/exam-core`（基本情報と共通の採点）は作らない（正解の形が違い、まとめると基本情報の採点にも手が入るため。9-5）。
  - 連続学習日数は今の UserStats に記録する（試験をまたいで1つ。9-0）。退会のときは AWS AI の記録も消す。
  - サブドメインをまたいでログインしたままにする設定（cookie の Domain）は、aif の Amplify アプリができてから dev で試す（localhost では確かめられないため）。それまでは「アカウントは共通、ログインはサイトごと」。

## 9-8. MX-7 後半の記録（2026-11-29）

- **回の組**：`apps/aif/scripts/build-sets.ts`（`npm run content:build-sets`。`--check` で最新かだけ確かめる）が、reviewed の439問から、模擬試験6回（65問ずつ、回どうしで問題が重ならない）と、分野別の練習（分野1〜5で 8・10・13・5・6回。10問ずつ）を組み、
  `apps/aif/content/sets/sets.json`（画面用。正解なし）と `apps/fe/amplify/functions/_lib/aif-pool.json`（Lambda に同梱。正解・解説あり）を書く。すでにある回は変えずに、新しい問題だけで回を足す（前に解いた人の記録と合わなくならないように）。
  2つのファイルが今の問題と合っているかは、apps/aif の単体テスト（`scripts/build-sets.test.ts`）でも確かめる。
- **packages/aif-core**：AWS AI の純粋なロジック（型・分野・採点 `gradeSet`・解答の形の確認 `parseAnswerMap`・回の組み方 `buildSets`・ゲストの範囲 `canGuestTake`・締め切り `decideSubmission`・マイページの集計 `summarizeMyStats`）。画面と Lambda の両方から使う。単体テストは apps/aif の `npm run test` で一緒に動く。
  下書きを手元で出すための `AIF_ALLOW_DRAFT` はなくした（回は reviewed・published の問題だけで組むため）。
- **バックエンド**（apps/fe/amplify）：表 `AifSession`・`AifAttempt`・`AifAnswerHistory`、Lambda `startAifSession`・`saveAifSession`・`submitAifAttempt`・`getAifMyStats`。問題のテーブルは読まない。退会（`deleteAccount`）で AWS AI の記録も消す。
- **画面**（apps/aif）：`/mock`・`/practice` は回の一覧（「登録なしで解けます」「ログインすると解けます」の印）、`/sets/[setId]` が開始と解答。ログイン中は Lambda で解いて記録に残し、ゲストはサーバーアクション（`startGuestExam`・`submitGuestExam`。範囲の外の回は断る）で解く。
  `/login`（基本情報のログイン画面をコピー。規約・プライバシーは fe のページへのリンク）、`/mypage`（概要・連続学習日数・次にやること・分野別の正答率・受験の履歴）、ヘッダーの「ログイン／マイページ・ログアウト」。
  ログインまわりの部品（use-auth-status・AmplifyClient・LoginScreen・SignUpConsent・NewTabLink）は、基本情報からのコピー（共通部品にすると基本情報の画面にも手が入るため。片方を直すときは両方）。
- 手元の apps/aif は、基本情報の sandbox の `amplify_outputs.json` を `npm run outputs:sandbox` でコピーして使う。
- 確認：packages/aif-core と apps/aif の単体テスト43本、lint・build（3アプリ）、基本情報の単体テスト932本。sandbox で AWS AI の結合テスト（`apps/fe/tests/integration/aif.test.ts`。ゲストは使えない・正解を先に返さない・AWS AI の表にだけ記録・他人のセッションに触れない・締め切りのあとは途中保存の解答・2回目の提出は拒否）と、退会のテスト（AWS AI の記録も消える）を含む基本情報の結合テスト109本がすべて通過。
  AWS AI の E2E 6本（ゲスト5本・ログインして解いてマイページに出る1本）が通過。375px と 1280px のスクリーンショットで見た目を確かめた。ブラウザ用のファイルに正解・解説が入っていないことをビルドの出力で確かめた。
- **sandbox の作り直し**：フォルダの改名（MX-3）で sandbox の名前が変わり、新しい sandbox（`amplify-fe-…-sandbox-da46891dff`）ができた。基本情報の問題320問・46セットを投入し直した。古い sandbox（`amplify-kamokubapp-…-sandbox-9e998d0032`）は残っている（消すかは開発者が決める）。
- **残り**（2026-11-29 の続きで、下の3つは作った）：サブドメインをまたぐログイン（MX-9 で dev で試す）。

### 9-8-1. 続きから再開・過去の受験の見直し・1問ずつのモード（2026-11-29 開発者の依頼）

- **続きから再開**：ログイン中に回の開始画面を開くと、その回の解答中のセッション（締め切りの前のもの）があれば「続きから再開する」を出す（Lambda `getAifResume`）。残り時間は、サーバーが始めたときに決めた終了時刻から数える（再開しても延びない）。ゲストは途中の解答を保存しないので再開できない。
- **過去の受験の見直し**：マイページの受験の履歴の回の名前から `/result/[attemptId]` を開く（Lambda `getAifReview`。本人の受験だけ）。解いた直後と同じ結果画面の部品で、正誤は今の正解で付け直す。
- **1問ずつのモード**：`/single`（ログインした人だけ。ヘッダーに「1問ずつ」）。分野で絞り、まだ解いていない → 前に間違えた → 前に正解した問題の順に10問ずつ（Lambda `getAifSingle`・`submitAifSingle`）。1問ごとに正解・解説を出し、記録（`AifAnswerHistory` の `mode: "single"`）と連続学習日数を残す。
  どの回にも入っていない問題も出せるように、Lambda に同梱する問題を「出してよい問題すべて」（439問）に広げた（回の組は変えていない）。
  出し方を選べる（2026-11-29 開発者の依頼）：おすすめ順・ランダム・未解答の問題だけ・間違えた問題だけ（`packages/aif-core/src/single.ts` の `SINGLE_ORDERS`。`getAifSingle` の `order`）。基本情報の1問ずつモードも同じ4つ。
  流れ（2026-11-29 開発者の依頼「デザインが崩れている。範囲とパターンを選んで開始、終了で解いた問題や正答率を表示」）：はじめ（出題範囲・出し方を選んで「開始する」。開いただけでは読み込まない）→ 解く（上に条件と解いた数・正解数、いつでも「終了する」）→ 結果（解いた数・正解数・正答率〈`summarizeSingle`〉と解いた問題の一覧。「同じ条件で続ける」「条件を変える」「マイページへ」）。この回の記録は画面の state だけ（1問ごとにサーバーへ保存済みのため）。
  UI の見直し（2026-12-01。参考：過去問道場。基本情報と同じ3つ）：① 分野をチェックの枠（`@study-shiken/ui/CheckTiles`）でいくつでも選ぶ。はじめは全部。各分野に問題数（`getAifSingle` が返す `domainCounts`。開いたときに一度だけ受け取る）。何も選んでいないと開始できず、理由を文で出す。`getAifSingle` に引数 `domains`（数の一覧）を足し、`parseDomainList`（`packages/aif-core/src/single.ts`）が 1〜5・空でない・5個以下を確かめる（`domain` も残す。両方なら「かつ」）。`pickSingle` は番号の一覧も受け取る。② トップに「出題モード」の欄を足し、タブ（`@study-shiken/ui/Tabs`）で「模擬試験」「分野別の練習」「1問ずつ」（説明・回の最初の数件・一覧への大きなボタン）。③ 答えたあと（1問ずつ・結果画面）を「分類」（分野・テーマ）「正解」（正解とあなたの答えの ◯×）「解説」（薄い色の枠）の見出しで区切る（`ExplanationView.tsx` の `AnswerSections`）。
- 規約・プライバシーポリシーは、すべてのサイトで共通の文書にした（07-legal.md の冒頭。2026-11-29）。


## 9-9. MX-5・MX-9 の記録：入口と AWS AI の公開（2026-11-29）

- 開発者が Amplify のコンソールで、入口（`study-shiken-portal`・`d2f4zmq2cxqz5u`）と AWS AI（`study-shiken-aif`・`d3n44yb3qo54g2`）のアプリを作った（GitHub の連携の承認が要るため）。ブランチは dev から。
- `amplify.yml` に `apps/portal`・`apps/aif` の手順を足した。AWS AI はバックエンドを持たず、`ampx generate outputs --branch $AWS_BRANCH --app-id d2qyfr6ai85ouq` で基本情報の同じ名前のブランチのバックエンドを使う。
- AWS AI のアプリのサービスロールを、基本情報のアプリと同じもの（AmplifySSRLoggingRole-b1d9e147…。AmplifyBackendDeployFullAccess つき）にした。コンソールが作ったロールでは `cloudformation:GetTemplateSummary` が許されておらず、最初のビルドが失敗したため（IAM の変更はしていない）。
- dev で確かめた：3つのアプリのビルドが成功。dev のサイトで入口の E2E 4本・AWS AI のゲストの E2E 7本が通過。dev の AWS AI の Lambda 8つに、必要な表の名前だけが渡っている。
- 開発者の決定：dev の確認のあとに main まで進める／AWS AI は検索に載せて、入口のカードを公開中にする。AWS AI の noindex を外し、正規の URL・robots.txt・sitemap.xml を足した（ログイン・マイページ・見直し・1問ずつは noindex）。入口のお知らせに公開を書いた。
- main を 72bd02c に早送り。入口・AWS AI のアプリに main ブランチ（本番）を作り、dev ブランチの区分を「開発」にした。
- ドメイン：入口に `study-shiken.com` と `www.study-shiken.com`（www はトップへ 301 で転送するルール）、AWS AI に `aif.study-shiken.com` をつないだ（Route 53 の同じアカウントのゾーン。メールの MX・TXT はそのまま）。
- www の転送：Amplify のアプリの転送ルールでは、サーバーで動くアプリの下のページ（/about など）が転送されなかったので、入口の `next.config.ts` の `redirects`（アクセスしてきたドメインが www のとき）で `study-shiken.com` へ 308 で転送する。
- 開発者の指示（2026-11-29）：各試験のアプリのフッターに、入口（試験を選ぶページ）へのリンクを足した。利用規約・プライバシーポリシーを入口のアプリへ移した（07-legal.md の冒頭）。
- **気をつけること**：AWS AI の画面のビルドは、基本情報のバックエンドの接続先を読む。基本情報のバックエンドに API を足したときは、基本情報のビルドが終わってから AWS AI をビルドし直す（先にビルドすると、新しい API が入っていない接続先になる）。

## 9-10. サイト全体の SEO の対策（2026-11-29 開発者の依頼。A・B・C すべて）

- **A 技術的な土台**
  - AWS AI：SNS 用の画像（`opengraph-image`・`twitter-image`。`src/lib/og-image.tsx`）、ファビコン、構造化データ（トップに WebSite・FAQPage、各ページに BreadcrumbList、記事に Article）、ページごとの題名・説明・正規の URL。
  - 入口：専用の SNS 用の画像（それまでは基本情報の画像を借りていた）。公開中の試験の名前を `exams.ts` から並べる。
  - 全体：構造化データの運営者（Organization）の @id を、3つのサイトで入口のもの（`https://study-shiken.com/#organization`）にそろえた。
    IndexNow の鍵のファイルを3つのアプリの public/ に置き、`cd apps/fe && npm run seo:indexnow -- --all` で3つのサイトを送れるようにした。
  - SNS 用の画像のフォント（Noto Sans JP の小さな版。JIS 第1水準の漢字とかな）は、各アプリの `src/assets/fonts/` にコピーした（2026-12-02 の Cloudflare 移行〈CF-8〉で `public/og-fonts/` に移した。Workers にはディスクがないため）。「✓」などフォントにない記号は図形で描く。
- **B AWS AI のページの中身**：回のページ（48ページ）に、回ごとの説明文・パンくず・「この回で出るテーマ」（問題の topic。正解は含まない）。トップに「よくある質問」（`src/lib/faq.ts`。画面と FAQPage を同じ配列から）。
- **C AWS AI の解説記事**：しくみ（`src/lib/articles.ts`・`src/components/article/ArticlePage.tsx`・`/articles`）を基本情報から移植し、4本を公開
  （試験の概要 `aif-overview`・出題範囲の5分野 `aif-domains`・合格点 700 の意味 `aif-passing-score`・勉強の進め方 `aif-study-method`）。
  事実は 2026-11-29 に AWS の公式（認定のページ・試験ガイドの日本語と英語）で確かめ、出典は `src/lib/aws-sources.ts` にまとめた。
- **事実の確認で直したこと**：分野の日本語名を、日本語の公式の試験ガイドの名前にした（`packages/aif-core/src/domains.ts`。「GenAI の基礎」「責任ある AI に関するガイドライン」など。3-1 の宿題）。
  問題の形式は、英語の試験ガイドは択一選択・複数選択の2つ、日本語の試験ガイドは並べ替え・内容一致を加えた4つで食い違っているので、言い切らない書き方にした。
  受験料は、認定のページの表記（100 USD）にした（日本円の額は公式のページで確かめられなかった）。再受験の決まりは確かめられなかったので書いていない。
- 確認：lint・単体テスト（aif 51本・fe 932本・portal 7本）・build（3アプリ）、E2E（AWS AI のゲスト 9本・入口 5本・基本情報の smoke・articles・legal 54本）。SNS 用の画像は目で確かめた。
- 残り：Search Console に study-shiken.com をドメインの形で登録（開発者が TXT の値を取り、Route 53 への登録はこちらで）。表示の速さの点検（Lighthouse）。AWS のサービスごとの記事など、記事の追加。

### 9-10-1. 入口（study-shiken.com）の SEO の決まり（2026-11-29 の点検。開発者の依頼「全てのページに対してSEO対策を万全に」）

- 公開ページ（トップ・`/about`・`/legal/terms`・`/legal/privacy`）は `src/lib/seo.ts` の `publicPage` で作る。題名は「ページの名前｜スタディしけん」で全角約30字以内、説明は約120字以内でページごとに変える。正規の URL・og:url は本番（`https://study-shiken.com`）。トップの題名は `HOME_TITLE`（試験の名前を前に）。
- 人ごとのページ（`/login`・`/mypage`・`/mypage/account`）と `/offline` は `privatePage`（noindex・正規の URL なし・ページごとの説明）。sitemap.xml には公開ページだけを載せ、lastModified は本文を変えた日。
- トップ以外の公開ページにはパンくず（`src/components/Breadcrumbs.tsx`。画面と BreadcrumbList を同じ並びから）。存在しない URL は日本語の 404（`src/app/not-found.tsx`）。
- 構造化データ：トップに WebSite（`#website`）・Organization（`#organization`）・ItemList・FAQPage、`/about` に AboutPage。画面にない内容は書かない。
- 確かめ：E2E `tests/e2e/seo.spec.ts`（sitemap の全ページで title・description・canonical・OG・h1 が1つ、題名と説明が重ならない、noindex のページが sitemap にない、og:image が 200、404）と単体テスト `src/lib/seo.test.ts`。
- Lighthouse（本番のビルドを手元で、モバイル）：4ページとも SEO・Accessibility・Best Practices は 100、Performance は 91〜97。

### 9-10-2. AWS AI（aif.study-shiken.com）の SEO の決まり（2026-11-29 の点検。開発者の依頼「全てのページに対してSEO対策を万全に」）

- 検索に載せるページ（トップ・`/mock`・`/practice`・`/articles`・記事・回のページ）は `src/lib/seo.ts` の `pageMetadata` で作る（題名・説明・正規の URL・og:url・og:image・twitter:card を1ページ分まとめて）。
  題名は「試験の名前を前に置いたページの題名｜スタディしけん」（`title.absolute`）で、全角1・半角0.5で数えた幅 33 以内（`SEARCH_TITLE_MAX_WIDTH`）。layout の template（`%s｜AWS AI プラクティショナー模試｜スタディしけん`）は、noindex のページのタブの題名にだけ使う。
  記事は短い `seoTitle`（`src/lib/articles.ts`）を検索結果に、長い `title` を h1・SNS のカード・Article の headline に使う。説明は約120字以内でページごとに変える。
- 人ごとのページ（`/login`・`/mypage`・`/single`・`/result/…`・`/offline`）は noindex で、sitemap.xml に載せない。
- 知らない URL は日本語の 404（`src/app/not-found.tsx`）。知らない回（`/sets/…`）は `ensureStatic = "navigation"` で本当の 404 を返す（それまでは 200 のまま「見つかりません」の画面＝ソフト 404。本番のビルドだけで効く）。
- 回のページの下に「関連する解説記事」（`articlesForSet`。練習はその分野の記事、模擬試験は試験の全体の記事）。
- 表示の速さ：`experimental.inlineCss`（CSS を HTML に入れて、描画を止める CSS の読み込みをなくす）。回のページの「ログインの状態」の文は、スマホで2行ぶりの高さを先に取る（CLS 0.01 → 0）。
- 確かめ：E2E `tests/e2e/seo.spec.ts`（sitemap の全ページで title・description・canonical・OG・h1 が1つ、題名と説明が重ならない、noindex のページが sitemap にない、404、robots.txt・SNS の画像）と単体テスト `src/lib/seo.test.ts`・`articles.test.ts`。
- Lighthouse（本番のビルドを手元で、モバイル。手元の負荷が高く Performance は ±5 ほどぶれる）：8ページとも SEO・Accessibility・Best Practices は 100、Performance は 96〜98。

## 9-11. 入口のログインと、試験ごとのマイページ（2026-11-29 開発者の依頼と決定）

- 依頼：入口（study-shiken.com）のトップにもログインのボタンを置き、ログインした人は、勉強している試験ごとの状況が分かるマイページを見られるようにする。
- 決定：
  - **ログインはサイトをまたいで共有する**（ログインの cookie の Domain を `.study-shiken.com` に。公式で試験的な設定なので、dev 用のサブドメインで試してから本番へ。うまくいかなければ「アカウントは共通、ログインはサイトごと」に戻す）。
  - マイページに出すもの：試験ごとの受験の数と最近の正答率、連続学習日数（試験をまたいで1つ）、苦手な分野と次にやること、合格の目安までの距離。
  - **勉強していない試験は表示しない**（1回も解いていない試験のカードは出さない）。
  - 順番：途中の作業（選択肢の指の形・AWS AI の解説を表や図に・Lighthouse・AWS AI の記事）を先に仕上げてから。
  - 合格の目安までの距離（2026-11-29 決定）：基本情報は、最近の模擬試験の得点（1問50点・1000点満点）と合格ライン 600点の差。
    AWS AI は、最近の模擬試験の正答率と **70%** の差（本番の 700/1000 はスケールスコアで計算方法が公開されていないので、「このサイトの目安」と注記する）。
- 作り（2026-11-29）：Lambda `getPortalOverview`（apps/fe/amplify。本人の分だけ、基本情報と AWS AI の記録をまとめる。受け渡しの型は apps/fe/shared/portal-overview.ts）。
  入口のアプリは AWS AI と同じく基本情報のバックエンドにつなぐ（ampx generate outputs）。ログインの cookie は packages/ui/src/auth-cookie.ts で、
  *.study-shiken.com のときだけ Domain=.study-shiken.com にする（dev の *.amplifyapp.com と localhost は今までどおり）。
  dev で試すため、dev ブランチに dev.study-shiken.com・dev-fe.study-shiken.com・dev-aif.study-shiken.com を足す（本番のドメインの設定は変えない）。
- **Lambda `getPortalOverview` の記録**（2026-11-29）：
  - `apps/fe/amplify/functions/portal-get-overview`。query `getPortalOverview`（`.returns(a.json())`、`allow.authenticated()`、中で `requireSub`）。返す形は `shared/portal-overview.ts` のまま（変えていない）。
  - 集計は `apps/fe/shared/portal-overview-logic.ts`（`feOverview`・`aifOverview`・`portalOverview`。純粋な関数で単体テストあり）。
    苦手：基本情報は5問以上解いた細かい分野で最も低いもの（「苦手」の条件 `isWeak` は WeaknessTable.tsx から `shared/my-stats.ts` へ移した）、AWS AI は `weakestDomain`。
    次にやること：基本情報は NextActions.tsx と同じ（`?tab=retry`・`?sub=`・まだ受けていない最初の模擬試験。入口には「模擬試験を受ける」の欄がないので、受験0回でも第1回を勧める）。
    AWS AI は「間違えた問題（最後の解答が不正解）→ `/single`」「苦手な分野の練習でまだ受けていない最初の回」「まだ受けていない最初の模擬試験」。`/single` は URL で出し方を選べないので、開いたあとに「間違えた問題だけ」を選ぶ。
  - リンクの先は環境変数 `FE_ORIGIN`・`AIF_ORIGIN`（backend.ts。sandbox は localhost:3000・3001、dev は dev-fe・dev-aif.study-shiken.com、ほかは渡さず本番の URL が既定）。
  - 権限：読むだけ（Attempt・AnswerHistory・Question・ExamSet・UserStats・AifAttempt・AifAnswerHistory と、その userId の索引への Query）。QuestionKey は読めない。
  - 読む処理は getMyStats・getAifMyStats と同じ関数（`_lib/db.ts` の `listOwnAttempts`・`listMockSetRefs`、`_lib/aif-attempts.ts` の `listOwnAifAttempts`〈問題の JSON を読み込まないよう `_lib/aif.ts` と分けた〉）。
  - 確認：単体テスト（apps/fe 955本）、sandbox の結合テスト `tests/integration/portal-overview.test.ts`（ゲストは断られる／何も解いていない→ exams が空・streak は null／基本情報だけ→ fe だけ／AWS AI だけ→ aif だけで連続学習日数も付く／両方→ fe・aif、同じ日なら連続1日）を含む117本がすべて通過。
- 入口の画面（2026-11-29 作成）：
  - ヘッダーの右に「ログイン」（ログイン中は「マイページ」「ログアウト」。`src/components/HeaderAuth.tsx`）。ログイン状態の読み方・ログイン画面・規約の同意は AWS AI のアプリからコピー
    （`src/components/AmplifyClient.tsx` で `Amplify.configure` のすぐあとに `setupSharedAuthCookie()`、`src/lib/use-auth-status.ts`、`src/app/login/`、`src/components/legal/`。同意のリンクは入口の /legal/terms・/legal/privacy）。
  - ログインのあとの戻り先（?next=）は入口の中のパスだけ（`src/lib/safe-next.ts`。aif の決まりに、`\` を含む値を断る確認を足した）。既定は /mypage。
  - /mypage（`src/components/mypage/PortalMyPage.tsx` が読み込み、`OverviewView.tsx` が表示）：上に連続学習日数、その下に勉強している試験ごとのカード
    （受験の数・解いた問題の数・最近の正答率〈新しいほうから5回の平均〉・最後に解いた日、合格の目安まで、苦手な分野、次にやること〈最大3つ〉、各試験のマイページへのリンク）。
    目安の文は `src/lib/mypage-format.ts`（ちょうど目安と同じときは「目安に届いています」）。どの試験も解いていなければ試験を選ぶ案内、ゲストにはログインの案内。
  - /login・/mypage は noindex で、sitemap.xml に載せない。
  - **アカウントの設定 /mypage/account**（2026-11-29 開発者の依頼「マイページでパスワードや登録メールアドレスの変更ができるようにして」）：
    アカウントは3つのサイトで共通なので、画面は入口の1か所だけ。入口の /mypage の下と、基本情報・AWS AI のマイページの下から
    `${PORTAL_ORIGIN}/mypage/account`（各アプリの brand.ts）へリンク。noindex で、sitemap.xml に載せない。ゲストにはログインの案内。
    - 今のアドレスは毎回 Cognito から読む（fetchUserAttributes）。DB・Lambda は利用者のアドレスの写しを持っていない（記録は sub で結ぶ。誤り報告の通知は管理者のアドレスだけ）ので、変えてもほかに直すところはない。
    - パスワード：今のパスワード・新しいパスワード（2回）→ updatePassword。決まりの説明は amplify_outputs.json の auth.password_policy から作る（`src/lib/account-settings.ts`）。
    - メールアドレス：新しいアドレス → updateUserAttributes → 新しいアドレスに届く確認コード → confirmUserAttribute → ID トークンを取り直す（forceRefresh）。
      **確認が済むまでは元のアドレスのまま**（ユーザープールの AttributesRequireVerificationBeforeUpdate に email。defineAuth が自動で付ける〈keepOriginal〉。本番・dev・sandbox の3つで確認済み。バックエンドは変えていない）。
    - パスワード・確認コードは URL・ログに出さない（入力欄に name を付けず JavaScript で送る、method="post"）。autocomplete は current-password・new-password・email・one-time-code。
    - E2E：`apps/portal/tests/e2e/account.spec.ts`（利用者 portal-password。パスワードは変えて元に戻す。Cognito の「今のパスワードが違う」「回数の制限」とメールアドレスの変更は、通信を page.route で差しかえる）。
  - ビルド：amplify.yml の入口の preBuild に `npx ampx generate outputs --branch $AWS_BRANCH --app-id d2qyfr6ai85ouq`（aif と同じ。入口の Amplify のアプリのサービスロールも基本情報と同じものにする）。手元は `npm run outputs:sandbox`。

## 9-12. PWA（ホーム画面に追加して使える形）の決まり（2026-11-29 開発者の依頼「アプリ全体に対して PWA 化も」）

- 対象：3つのアプリ（portal・fe・aif）すべて。同じ決まり・同じ部品で作る。プッシュ通知は作らない。
- manifest：各アプリの `src/app/manifest.ts`（/manifest.webmanifest）。中身は `packages/ui/src/pwa.ts` の `buildPwaManifest` で共通に作り、名前と説明だけアプリごと（短い名前は brand.ts の `SHORT_NAME`：「科目B模試」「AWS AI 模試」、入口は「スタディしけん」）。`display: standalone`、`start_url`・`scope` は `/`、色は紺（#1f3a68）と背景（#eef1f5）。
- アイコン：`public/pwa-icon-192.png`・`pwa-icon-512.png`・`pwa-icon-maskable-512.png`。ロゴのシンボルマーク（`packages/ui/src/logo-shape.ts`）から `apps/fe/scripts/make-icons.mjs` ですべてのアプリにまとめて作る（2026-12-05。`docs/design/brand.md`）。iPhone は `apple-icon.png` と `metadata.appleWebApp`、上の帯の色は `viewport.themeColor`。
- Service Worker（`public/sw.js`。3つのアプリで同じファイル。同じかどうかは portal の単体テストで確かめる）。登録は `packages/ui/src/ServiceWorkerRegister.tsx`（本番のビルドのときだけ。開発サーバーでは登録せず、残っている登録を消す）。
  - **キャッシュするもの**：オフラインの案内（`/offline`）とその CSS・JavaScript、`/_next/static/`（名前にハッシュがあり中身が変わらないので、キャッシュ優先）、public の画像・フォント（キャッシュを返しつつ裏で取り直す）。
  - **キャッシュしないもの**：HTML のページ（ログイン状態・利用者ごとの記録・解説を見てよいかが入るので、古い画面や別の人の画面を出さないため。ネットワーク優先で、つながらないときだけ `/offline` を返す）、RSC（ページの中の移動のデータ。同じ理由）、他のドメイン（AppSync・Cognito・Lambda。正解・解説は採点のあとに見てよい人にだけ返す決まりのため）、GET 以外（POST・サーバーアクション）。
  - キャッシュの名前に版（`study-shiken-v1`）。キャッシュのしかたを変えたら版を上げる。新しい版が動くときに古い版を消す。
  - `sw.js` は `next.config.ts` の `headers()` で `Cache-Control: no-cache, no-store, must-revalidate`（新しい版がすぐ届くように）と、自分のサイトだけを許す CSP を付ける（Next.js の公式の手順どおり）。
- `/offline` は noindex で、sitemap.xml に載せない。

- Amplify Hosting では、next.config.ts の headers() が public の sw.js に効かず、`cache-control: max-age=5, stale-while-revalidate` で配られる（2026-11-29 に dev で確認）。5秒なので更新が遅れる心配はなく、登録の updateViaCache: "none" もあるため、このままにした。

## 9-13. スマホのデザインの決まり（AWS AI。2026-11-29 開発者の依頼「スマホで見ると不自然な改行などがあるので、PWA化に合わせてスマホの場合はスマホのデザインに。PCの場合はそのまま」）

- **PC の見た目は変えない。** スマホ用の決まりは、640px 未満でだけ効く書き方（Tailwind の `max-sm:`、スマホだけ出す部品は `sm:hidden`、PC だけのものは `max-sm:hidden`、CSS は `@media (width < 40rem)`）にだけ書く。直したら 1280px の画面を直す前と画素で比べ、差がないことを確かめる。
- **ヘッダー**：スマホは「サイトの名前」と「メニュー」ボタンの1段（`src/components/MobileMenu.tsx`）。メニューは開け閉め（aria-expanded・aria-controls、Esc で閉じてフォーカスをボタンへ戻す、外を押す・画面を移ると閉じる）。下に固定するタブにしなかったのは、解答画面の下に「前へ・一覧・次へ・提出する」を固定していて、2段になると問題文が狭くなり、解いている途中にタブで別の画面へ移ってしまうおそれがあるため。ヘッダーの上は `env(safe-area-inset-top)`、下に固定するものは `env(safe-area-inset-bottom)` を空ける（PWA でホーム画面から開いたときの iPhone の切り欠き・下のバー）。
- **「ホーム画面に追加」のボタン**（`packages/ui` の `InstallAppButton`）は、スマホのメニューの中にだけ置く（開発者の指示で PC には出さない）。
- **日本語の折り返し**：スマホでは、見出し・ボタン・リンク・表の見出しに `word-break: auto-phrase`（文節で折り返す）、見出しに `text-wrap: balance`（行の長さをそろえる）。本文の段落には使わない（右端がでこぼこになるため）。ほかの短い文字にはクラス `jp-phrase` を付ける（`src/app/globals.css`）。「名前｜数字」の行（分野別の配点・正答率）は、スマホでは折り返さず、数字を右に残す。
- **解答画面**（`ExamRunner.tsx`）：スマホでは、上の帯（何問目か・解答済み・残り時間）を画面の上に、「前へ・一覧・次へ・提出する」を画面の下に貼り付ける（sticky）。問題番号の一覧は「一覧」ボタンで下から出す板（ボトムシート。番号は 44px、Esc・幕・「閉じる」・番号で閉じる）。「あとで見直す」は幅いっぱいの枠にする。
- **解説の表**（`ExplanationView.tsx`）：スマホでは、表の代わりに「1行を1枚のカード」（見出しが1列め、その下に「列の名前｜中身」の組）。横スクロールより、理由の文を続けて読めるため。PC は表のまま。
- **押す場所**は 44px 以上（メニューの行は 48px）。
- E2E：`apps/aif/tests/e2e/mobile.spec.ts`（メニューの開け閉め・Esc・フォーカス、解答画面の一覧、「ホーム画面に追加」、PC ではメニューが出ないこと）。

## 9-14. スマホのデザインの決まり（入口 study-shiken.com。2026-11-29 同じ開発者の依頼）

- 決まりは 9-13 と同じ（**PC の見た目は変えない**。640px 未満だけに効く書き方。直したあと 1280px の画面を直す前と画素で比べる）。2026-11-29 に、トップ・運営者について・規約・プライバシーポリシー・ログイン・マイページ（ゲスト／ログイン）・アカウントの設定・/offline の9画面を本番のビルドで比べ、すべて差がないことを確かめた。
- **ヘッダー**：スマホは「サイトの名前」と「メニュー」ボタンの1段（`apps/portal/src/components/MobileMenu.tsx`。AWS AI の MobileMenu と同じ形・同じ見た目で、中身だけ「運営者について・ログイン／マイページ・ログアウト」）。前は、ログインしているとヘッダーが2段になっていた。PC のリンクの並びは `max-sm:hidden` で隠すだけで、そのまま。
- **「ホーム画面に追加」**（`InstallAppButton`）は、スマホのメニューのいちばん下にだけ置く（フッターには置かない。PC には出さない）。
- **日本語の折り返し**：スマホでは、`globals.css` で `body` に `word-break: auto-phrase`（文節で折り返す。対応していないブラウザでは今までどおり）と `overflow-wrap: break-word`（メールアドレスなどがはみ出さない）、見出しとボタンに `text-wrap: balance`。ボタンの形のリンク（試験のカードの「…の演習へ」、マイページの「次にやること」）は `max-sm:text-balance`。入口は短い文が多いので、本文にも auto-phrase を使っている（AWS AI とはここだけ違う）。
- **2つの試験の比べ方**：スマホでは表のかわりに「試験ごとのカード」（試験の名前の下に「項目｜中身」の組。`page.tsx` の `CompareCards`）。表では3つめの列が画面の外に出て、見出しも「合格の条／件」と折れていたため。中身は表と同じ `COMPARE_ROWS` から作る。
- **フッター**：スマホでは、リンクを1行に1つずつ縦に並べる（折り返すと「プライバシーポリシー」だけが2行めに落ちていたため）。
- **safe-area**：`viewport-fit=cover` を指定していないので、ホーム画面から開いても iPhone が自動で安全な範囲の中に画面を出す（`env(safe-area-inset-*)` は 0）。あとで cover にしても隠れないよう、ヘッダーの左右（`safe-x`）とフッターの下（`safe-bottom`）にその分の余白を書いておいた。
- E2E：`apps/portal/tests/e2e/mobile.spec.ts`（ヘッダーが1段・メニューの開け閉め・Esc とフォーカス・画面を移ると閉じる、「ホーム画面に追加」で prompt() が呼ばれる、比べ方のカード、PC ではメニューもボタンも出ないこと）。

## 9-15. 入口のトップの並び：分野で分ける（2026-11-29 開発者の依頼「見にくい（色々な試験、分野が混在している）ので見やすく整理して、ユーザビリティを上げて」「これから様々な試験に対応して行く前提で入口ページを構成して」）

- 試験は必ず1つの**分野**（`apps/portal/src/lib/exams.ts` の `EXAM_CATEGORIES`）に入れる。トップは「目的から選ぶ（分野ごとの入口）」→ 分野ごとのまとまり（見出し・だれ向けか・試験のカード・その分野の解説記事）→ 試験を比べる → 特長 → よくある質問 → お知らせ（新しい3件）の順に、データから自動で作る。
- 分野（2026-11-29）：`ipa` 情報処理技術者試験（基本情報。予定：情報処理安全確保支援士）／`cloud-ai` クラウド・AI の資格（AWS AI。予定：クラウドプラクティショナー・ソリューションアーキテクト アソシエイト・G検定）／`business` ビジネス・経営の資格（予定：中小企業診断士）／`kyotsu` 大学入学共通テスト（情報Ⅰ・生物基礎）。試験のない分野は画面に出さない。予定の試験の名前は、公開まで画面に出さない。
- 試験を足す：`EXAMS` に1件（`category`・`tags` 2つまで・`features` 3つ）。記事は `home-content.ts` の `ARTICLE_LINKS` に `examId` で足す。比べる表は `COMPARES` に足す（分野をまたぐ組もあるので、分野の外に置く）。
- 長い中身（記事の一覧・比べる表・質問の答え）は `<details>` にたたむ。HTML には入っているので、検索エンジンは読める。分野の色（`--color-cat-*`）は白の背景で 4.5:1 以上。色だけで分けず、見出しの文字でも分ける。
- 「公開中」の印は出さない（準備中のときだけ出す）。

## 9-16. スマホの文字の折り返しと、引っぱって更新（2026-11-30 開発者の依頼「表示がズレる箇所がたくさんある。スマホの画面サイズによってデザインが崩れないように」「下方向の枠外に画面をスライドすると更新されるように。問題を解いている場合は更新していいか確認する」）

- **折り返し**：5つのアプリで共通の `packages/ui/src/jp-wrap.css`（各アプリの globals.css から @import）と `JpPhrase.tsx`（layout.tsx に置く）。
  - Chrome・Edge は CSS の `word-break: auto-phrase`（文節の切れ目で折り返す）。iPhone の Safari はこれに対応していないので、`JpPhrase` が BudouX（`budoux@0.10.3`）で短い文字（見出し・ボタン・項目名と、24文字以下のかたまり。2026-12-12 に 60 から下げた）の文節の切れ目に ZWSP（幅のない空白）を入れて data-jp を付け、そこだけ `word-break: keep-all` ＋ `overflow-wrap: anywhere`（表の見出し th は break-word）にする。長い文（問題文・解説）は、行の右端がでこぼこにならないよう、ふつうの折り返しのまま。Chrome と PC の幅（640px 以上）では何もしない。コピーした文からは ZWSP を取り除く。
  - 見出しは `text-wrap: balance`、文は `text-wrap: pretty`（最後の行が1〜2文字にならない）。
  - 点検（WebKit＝iPhone と同じエンジン、幅 320・375〈文字 120%〉・390）：AWS AI の短い文字の「言葉の途中の改行」253 → 15、最後の行が短い 80 → 2。5つのアプリとも横のはみ出しなし。残りは「…に／関する」のような助詞のあとの切れ目（自然）と、1行に入らない長い複合語。
- **引っぱって更新**：`packages/ui/src/PullToRefresh.tsx`（5つのアプリの layout.tsx）と `leave-guard.ts`（`useLeaveGuard`。解いている途中の印と beforeunload を1か所に）。ページのいちばん上で 80px 以上下へ引っぱって離すと読み込み直す。解いている途中（模擬試験・練習・1問ずつ・用語の練習）なら、画面の中の確認（`<dialog>`）を先に出す。ホーム画面に追加した PWA とアプリ内ブラウザには、ブラウザの引っぱって更新がないため。iOS Safari は beforeunload の確認を出さないので、iPhone で確認できるのはこのダイアログだけ。

## 9-17. 1問ずつの記録をマイページに（2026-11-30 開発者の依頼）

開発者の依頼：「１問ずつ解いたものもマイページで正答率や間違った問題をもう一度解くなどの機能をつける。これは基本情報でも AWS でもその他の問題でも全て共通でいきます。」
ログインのない情報Ⅰ・生物は「端末の中に記録」で作る（開発者が 2026-11-30 の選択式の質問で決定。12-joho1.md 13-4・11-biology.md 17章）。ここには、4つのサイトで共通の形と、基本情報（apps/fe）・AWS AI（apps/aif）の作りを書く。

### 9-17-1. 共通の形（4つのサイトで同じ）

マイページ（情報Ⅰ・生物は記録のページ）に「1問ずつの記録」の欄を置く。数えるのは **1問ずつのモードで解いた記録だけ**（模擬試験・練習の受験は入れない）。
1. 1問ずつで解いた数（のべ）・正解の数・正答率、解いた問題の種類の数と、出してよい問題の総数（「全◯問のうち ◯問」）。記録がなければ正答率は「—」（0% にしない）。
2. 分野別の正答率（1問ずつの解答だけ）。少なすぎる分野の扱いは、各サイトの既存の「苦手」の決まりに合わせる。
3. 間違えた問題の一覧：**1問ずつで最後に解いたときに不正解だった問題**（問題の題・分野・最後に解いた日。新しい順。最初の10件、「すべて表示」で残り）。あとで正解すると一覧から消える。
4. ボタン：「間違えた問題を解き直す」（`/single?order=wrong`）・「まだ解いていない問題を解く」（`/single?order=unanswered`）。開いたあとは1問ずつの「はじめ」の画面で、その出し方が選ばれた状態になる（開いただけでは問題を読み込まない今の流れのまま）。間違えた問題がなければ前者、全部解いていれば後者を出さない。
5. 1問ずつの記録が1件もなければ、欄の代わりに短い案内と `/single` へのリンク。

### 9-17-2. 基本情報（apps/fe）

- 集計：`apps/fe/shared/single-stats.ts` の `summarizeSingleStats`（純粋な関数。`single-stats.test.ts`）。解答の記録（AnswerHistory）のうち `mode` が `"single"` の行だけを使う。分野別は細かい分野（subCategory）で、数え方はマイページのほかの表と同じ `tallyAnswers`、「▲苦手」の印も同じ `isWeak`（5問以上で60%未満）。プールにない問題の記録は数えない。総数は Question の表の問題の数（1問ずつモードで出る問題と同じ）。
- Lambda：`getMyStats` の返り値（`MyStats`）に `single` を足した。新しく読む表はない（今までの本人の AnswerHistory の Query に `mode` を足しただけ。`_lib/db.ts` の `listHistory`。MODE は DynamoDB の予約語なので `#mode`）。正解・解説（QuestionKey）は使わない・読めない。今までの項目（受験全体の集計）は変えていない。
- 画面：`src/components/mypage/SingleRecordSection.tsx`。マイページの「受験日」の下、「分野別・難易度別の正答率」の上に「1問ずつの記録」として置く（下の2つの表はすべての解答の合計、こちらは1問ずつだけ）。分野別の表は `WeaknessTable.tsx` の `StatList` を使い回す。
- `/single` のクエリ：`shared/single-query.ts` の `parseSingleQuery` が `?order=`（`SINGLE_ORDERS` の id だけ。知らない値はおすすめ順）を読み、「分野・難易度を選ぶ」のタブで出し方を選んだ状態にする。`?sub=` と一緒にも使える。`singleHref({ order })` で URL を作る。
- 注意：「間違えた問題を解き直す」で開く出し方「前回間違えた問題だけ」は、模擬試験・練習を含むすべての解答の「前回」で決まる（3章の決まりのまま）。そのため、1問ずつで間違えたあと模擬試験で正解した問題は、一覧には出るが、この出し方では出ないことがある（逆も）。マイページの既存の「間違えた問題」（克服済みのしくみ）と解き直しのタブ（`?tab=retry`）は今までどおり。

### 9-17-3. AWS AI（apps/aif）

- 集計：`packages/aif-core/src/my-stats.ts` の `summarizeSingleStats`（`my-stats.test.ts`）。AifAnswerHistory のうち `mode: "single"` の行だけを使う（9-8-1）。分野別は分野1〜5、「いちばん苦手」は受験の集計と同じ決まり（正答率がいちばん低い分野。最少の問題数の決まりはない。分野が1つだけのときは印を出さない）。総数は Lambda に同梱した問題の数。
- Lambda：`getAifMyStats` が本人の AifAnswerHistory を userId の索引で読み（`_lib/aif.ts` の `listOwnAifHistory`。`mode` も読むようにした）、返り値に `single` を足す。権限は `backend.ts` で、AifAnswerHistory の読み取りと、その userId の索引への Query だけを足した（書き込みはなし。最小権限）。読むのは「userId = 本人の sub」の行だけ。
- 画面：`src/components/mypage/SingleRecordSection.tsx`。マイページの「次にやること」の下、受験の「分野別の正答率」の上に置く。
- `/single` のクエリ：`packages/aif-core/src/single.ts` の `parseOrderQuery` で `?order=` を読み、`SingleView` の出し方の最初の値にする（`useSearchParams`。ページで `<Suspense>` で囲む）。
- 入口のマイページ（`getPortalOverview`）は変えていない。

### 9-17-4. 確かめたこと

- 単体テスト：fe 973本（`single-stats.test.ts` 7本・`single-query.test.ts` に2本を追加）、aif-core 60本（`summarizeSingleStats` 4本・`parseOrderQuery` 2本を追加）、aif 99本。
- 結合テスト（sandbox。`apps/fe/tests/integration`）：122本すべて通過。追加は `mypage.test.ts` の3本（1問ずつで間違えると一覧に入り正解で消える・受験は数えない／本人の分だけ／ゲストは断られる）と `aif.test.ts` の2本（同じ内容と、正解・解説が入らないこと）。
- E2E：fe `mypage.spec.ts`（1問ずつで解く → マイページに出る → 「間違えた問題を解き直す」で出し方が選ばれた「はじめ」の画面）、aif `user.spec.ts`（同じ流れと、375px で横にはみ出さない）。375px・1280px のスクリーンショットで見た目を確かめた。

## 9-18. AWS AI の問題の提供状況の点検（2026-12-01。13-aws-clf-saa.md の要確認 Q12、開発者の決定「点検して直す」）

- 公式で確かめたこと（すべて 2026-12-01）：試験ガイドは AIF-C01 のまま（改訂 1.2・2026-10-29。新しい版の発表はなし〈certification/coming-soon〉）。範囲内の一覧に SageMaker AI はあるが、Ground Truth・Clarify・Model Monitor・A2I・Kendra・Q Business・Audit Manager は個別には載っていない（分野4・5 で名前が出るのは Model Cards・Bedrock の評価・Guardrails・Config・Inspector・Artifact・CloudTrail・Trusted Advisor）。
  SageMaker AI の A2I・Clarify・Debugger・Ground Truth・Model Monitor ほか、Kendra、Q Business、Bedrock Agents（今は Agents Classic）は、2026-06-30 の発表で保守になり、2026-07-30 から新しい利用者を受け付けていない（What's New「AWS Service Availability Updates」と各サービスのページ）。Ground Truth Plus・Mechanical Turk は提供終了。Nova Canvas・Nova Reel は 2026-09-30 に EOL。Audit Manager は 2026-04-30 から新しいアカウントで使えない。Q Developer の IDE プラグインは 2027-04-30 に終了予定（後継 Kiro）。
- 結果：これらを**正解にしている問題は0問**（11-28 の書き直しで直っていた）。誤りの選択肢・問題文・解説に出る67問の key を直し、`factCheck.availability`（確認日・出典・何をしたか）を足した。
  - 誤りの選択肢で使う問題：理由はもともと役割の違いだった。解説に「2026-07-30 から新しい利用者の受け付けを終えた（保守）」などの注記を足した。aif-0425 だけは理由が「保守モードだから」に寄っていたので、前提の誤りと役割の違いで書き直した。
  - 解説で保守のサービスを勧めていた問題：aif-0355（Clarify → 指標そのもので確かめる）・0358（Clarify → SHAP のライブラリ）・0199（覚えるポイントから Clarify を外す）・0300・0410（Q Business → 後継の Amazon Quick）。aif-0166 は Agents Classic への名前の変更の日付を公式の発表日に直した。
  - 問題文を直した6問（答えは変えていない）：aif-0333・0334・0340・0376（「Amazon Bedrock Agents（今の名前は Amazon Bedrock Agents Classic）」。0334 は「以前から使っている」も）、aif-0401・0409（提供を終えた Nova Canvas を外し「Amazon Bedrock の画像生成モデル」）。別のエージェントが正解を見ずに解き、6問とも正解と一致したので reviewed のままにした。
- 回（sets.json）は変わらず、`aif-pool.json` だけ作り直した。lint・単体テスト（aif 109本）・build が通過。
- 残した要確認：aif-0101 の正解「Amazon Q in QuickSight」は旧名（今は Amazon Quick の Quick Sight。試験ガイドの表記は「Amazon Quick」）で、名前を直すかは別に判断が要る。

## 9. 要確認事項（開発者に決めてほしいこと）

1. **AWS AI のアプリの名前**（例：「AWS AI プラクティショナー模試」）と、入口の名前（「スタディしけん」のまま）。
2. **AWS AI のゲストの範囲**（例：模擬試験の第1回と、分野別の練習の一部だけはログインなし）。
3. **連続学習日数**は、試験をまたいで1つにするか、試験ごとに分けるか。
4. **GitHub のリポジトリ名**を `study-shiken` に変えるか（変えても GitHub は前の名前から転送するが、Amplify の連携を確かめる必要がある）。今のままでもよい。
5. **35問のうち380問と重なる問題**は、書き直して両方残すか、良いほうだけ残すか（MX-6 で一覧にして相談）。
6. **公開の目安**（いつごろ aif を公開したいか）。
