# 17. 成長と使いやすさの4つの施策（2026-12-06）

開発者の依頼（2026-12-06）：「スタディしけん」のさらなる成長と使いやすさのために、次の4つを検討・実装する。

1. トップページの見やすさ（試験が増えて縦に長い）
2. 共通テスト（登録なし）の学習記録の保護・バックアップ
3. 試験をまたぐ「次のステップ」（学習ロードマップ・おすすめ）
4. 運営を続けるための、あとから差し込める枠（参考書の紹介・今後の機能）

計画を出し、開発者が **「おすすめで順番通り進めて」** と承認した（2026-12-06）。
この計画書は、承認した計画の全体と、進み具合を残す。

---

## 0. 調べて分かった、今のリポジトリ（2026-12-06）

| 項目 | 今の作り |
| --- | --- |
| 構成 | npm workspaces のモノレポ。`apps/` に入口（portal）・fe・aif・clf・saa・aib・sc・joho1・bio・api の10個。`packages/` に共通の部品（ui・cert-ui）と、試験ごとの純粋なロジック（*-core・*-content） |
| 画面 | Next.js 16（App Router・Cache Components）・React 19・Tailwind CSS v4。Cloudflare Workers（OpenNext）で動く |
| 認証・DB | `apps/api`・Better Auth・D1（SQLite）。記録の表は試験ごと（`ExamSession`・`Attempt`・`CertSession`・`CertAttempt`・`AifAttempt` など。`apps/api/migrations/0001_init.sql`） |
| 状態の持ち方 | 状態を管理する専用のライブラリはない。ログイン中の記録は API から、登録なしの記録は localStorage から |
| 共通テストの記録 | localStorage だけ。書き出す機能はない（下の表） |
| 試験の一覧 | `apps/portal/src/lib/exams.ts`：試験・分野4つ（IT の国家試験・AWS 認定・ビジネス・共通テスト）・分野ごとの「おすすめの順番」（path） |
| 記事の一覧 | `apps/portal/src/lib/home-content.ts` の `ARTICLE_LINKS` |
| 記事のページ | `ArticlePage.tsx` がアプリごとに8つある（写し。「関連する記事」つき） |
| 広告 | なし。プライバシーポリシーに「現在、広告の配信は行っていません」とある |

共通テストの localStorage のキー：

| サイト | 回の記録 | 用語 | 1問ずつ |
| --- | --- | --- | --- |
| 情報Ⅰ（apps/joho1） | `joho1.guest-records.v1`（最大100件） | `joho1.word-progress.v1` | `joho1.single-record.v1` |
| 生物（apps/bio） | `study-shiken-bio-history-v1`（最大100件） | `study-shiken-bio-words-v1` | `study-shiken-bio-single-v1` |

依頼の前提と今の状態の違い（2026-12-06 時点）：

| 依頼の前提 | 今の状態 |
| --- | --- |
| 試験は4つ | 8つの試験（入口を入れて9サイト） |
| 「目的から選ぶ」がある | ある。あわせて、ホームの「あなたの欄」・スマホの下のタブバー・横に流れるカードがある（2026-12-06 に入れた） |
| 記事の一覧がアコーディオン | 分野ごとに `<details>` でたたんであり、初めは閉じている |

---

## 1. 決まったこと（2026-12-06 承認）

| # | 決定 |
| --- | --- |
| 1 | トップは「上に貼りつく分野の札（スクロールで選ばれた札が変わる）＋分野ごとにまとめる」。ほかの分野を隠すタブの切り替えにはしない（検索エンジンにもスクロールでも、全部の試験が見えるように） |
| 2 | 共通テストの記録は JSON の書き出し・読み込み。読み込みの既定は「合わせる」（ほかに「置きかえる」）。アカウントへの引き継ぎは第2段（使われ方を見てから） |
| 3 | 試験の一覧と道（ロードマップ）は、新しいパッケージ `packages/roadmap` にまとめる。入口の `exams.ts` も、そこから読む |
| 4 | 差し込む枠（`PromoSlot`）は、今は空の設定で、部品と置き場所だけ作る |
| 5 | 進める順番は 2章のとおり |

---

## 2. 進める順番と状況

| 順 | 施策 | 理由 | 大きさ | 状況 |
| --- | --- | --- | --- | --- |
| G-1 | 施策2：共通テストの記録の書き出し・読み込み | 記録が消えるのは取り返しがつかない。ほかと独立していて、サーバーも使わない | 小 | 済み（2026-12-06。本番への反映は開発者。docs/progress.md） |
| G-2 | 施策3の前半：`packages/roadmap`（データと recommendNext） | G-3（分野と試験の並び）と G-4 が、このデータを使う | 小〜中 | 済み（2026-12-06。入口の `exams.ts` も roadmap から読む形に。画面の見た目は変えていない。docs/progress.md） |
| G-3 | 施策1：入口のトップ | すべての人が見る。G-2 のデータで作る | 中 | 済み（2026-12-06。上に貼りつく分野の札・まず読む3本・比べる表を分野の中へ。本番への反映は開発者。docs/progress.md） |
| G-4 | 施策3の後半：「次のステップ」を置く | 記事8つと結果の画面5つに置く | 中 | 済み（2026-12-06。部品 `packages/ui/src/NextSteps.tsx`。記事8つ・結果の画面5つ・入口のマイページに置いた。本番への反映は開発者。docs/progress.md） |
| G-5 | 施策4：PromoSlot（中身は空） | G-3・G-4 で触る画面に、いっしょに置ける | 小 | 済み（2026-12-06。部品 `packages/ui/src/PromoSlot.tsx`。記事8サイトの最後だけに置き、Amazon アソシエイトの本2冊・道具3つを入れた。プライバシーポリシーを書き直した。本番への反映は開発者。docs/progress.md） |
| G-6 | 施策2の第2段：アカウントへの引き継ぎ | DB・API・規約が変わるので、使われ方を見てから。始める前に開発者と相談する | 中 | 済み（2026-12-06。開発者の承認「G-6は進めて」。表 KyotsuRecord・API・記録のページの「アカウントに保存（任意）」・プライバシーポリシー。表の変更は CI が流す。本番への反映は開発者。docs/progress.md） |

G-3・G-4 は、ほかの作業（「続きから」の一覧・支援士の SEO）と同じファイルを触る。そのため、それらが終わってから始める。

---

## 3. 施策1：入口のトップ（G-3）

### 3-1. 今の並び（スマホ）

ヒーロー → あなたの欄 → 目的から選ぶ（4枚） → 分野4つ（それぞれ、おすすめの順番・試験のカード・閉じた記事の一覧） → 比べる表 → 特長 → よくある質問 → お知らせ

分野4つと、そのあとの表・特長・質問が縦に続くので、長くなっている。

### 3-2. 作る形

- **上に貼りつく分野の札**
  - 「目的から選ぶ」の4枚を、スクロールしてもヘッダーの下に残る札の列（IT 国家試験｜AWS｜ビジネス｜共通テスト）にする。
  - 押すと、その分野へなめらかに移る。
  - 見えている分野の札が、選ばれた形になる。スクロールの追いかけ方は、下のタブバー（`BottomTabBar.tsx`）と同じものを、共通の部品にして使う。
- **分野の中身**
  - 試験のカード：今のまま（スマホでは横に流れる）。
  - 記事：試験ごとに「まず読む3本」を、絵柄つきのサムネイルで開いて出す。残りは「◯◯の記事をすべて見る（n本）」のリンクにする。全部を閉じた一覧より、回遊しやすい。
  - 比べる表：下にまとめてある表を、関係する分野の中へ移す（例：基本情報と AWS AI の比較）。
- **そのほか**：よくある質問・特長は、今のまま下にたたむ。

### 3-3. 変えるファイル

| ファイル | 変えること |
| --- | --- |
| `apps/portal/src/app/page.tsx` | 530行あるので、部品に分ける |
| `apps/portal/src/components/home/CategoryChips.tsx`（新） | 上に貼りつく分野の札 |
| `apps/portal/src/components/home/CategorySection.tsx`（新） | 分野1つ分のまとまり |
| `apps/portal/src/components/home/ArticleShelf.tsx`（新） | 記事の段（まず読む3本） |
| `apps/portal/src/lib/home-content.ts` | `ARTICLE_LINKS` に `featured`（まず読む）を足す。比べる表に、どの分野に出すかを足す |
| `packages/ui/src/use-section-spy.ts`（新） | `BottomTabBar.tsx` からスクロールの追いかけ方を取り出し、2か所で使う |
| `apps/portal/tests/e2e/portal.spec.ts`・`home.spec.ts` | 札・記事の段・なめらかな移動を確かめる |

---

## 4. 施策2：共通テストの記録の書き出し・読み込み（G-1）

### 4-1. データの形

```json
{
  "format": "study-shiken-backup",
  "version": 1,
  "site": "joho1",
  "exportedAt": "2026-12-06T12:00:00+09:00",
  "data": {
    "joho1.guest-records.v1": [ ... ],
    "joho1.word-progress.v1": { ... },
    "joho1.single-record.v1": { ... }
  }
}
```

- `data` の中は、localStorage の中身そのまま。新しい保存の形は作らない。
- 表示の設定（ss-display など）やログインの印（ss-home-member）は入れない。

### 4-2. 読み込みの流れ

1. ファイルを選ぶ。ブラウザの中だけで読み、サーバーには送らない。
2. 確かめる。
   - 大きさは 1MB まで。
   - `format`・`site`・`version` が合っているか。
   - 知っているキーだけを受け付ける。
   - 中身は、今ある `parseRecords`・`parseHistory`・`parseProgress` などで1つずつ確かめる。壊れたものは入れない。
3. 中身を見せる（「回の記録 12件・用語 85語」など）。
4. 入れ方を選んでもらう。
   - **合わせる（既定）**：回の記録は、同じものを除いて、新しい順に100件まで。用語・1問ずつは、新しいほうを残す。
   - **置きかえる**：今の記録を消してから入れる。

### 4-3. 置く場所

- 情報Ⅰの `/record` と、生物の `/history` に「記録の引っ越し・バックアップ」の欄を置く。
- ホームの「あなたの欄」から、小さなリンクでもたどれるようにする。
- iPhone では、ファイルを保存する形（Blob と a[download]）にする。

### 4-4. 作るファイル

| ファイル | 中身 |
| --- | --- |
| `packages/single-core/src/backup.ts`（新） | `buildBackup`・`parseBackup`・`mergeBackup` とテスト。キーと合わせ方は、使う側から渡す |
| `apps/joho1/src/lib/backup.ts`・`apps/bio/src/lib/backup.ts`（新） | そのサイトのキーの一覧と、キーごとの合わせ方 |
| `packages/ui/src/BackupPanel.tsx`（新） | 書き出すボタン・ファイルを選ぶ・中身の確かめ・入れ方の選択 |
| `apps/joho1/src/app/record/page.tsx`・`apps/bio/src/app/history/page.tsx` | 欄を置く |
| E2E（joho1・bio） | 書き出す → 消す → 読み込む → 元に戻る。壊れたファイルは入らない |

### 4-5. 第2段：アカウントへの引き継ぎ（G-6。任意）

- 必要になるもの
  - D1 の新しい表 `KyotsuRecord`（userId・site・key・payload の JSON・updatedAt）
  - API：本人の分だけ読み書きできる。大きさの上限と中身の確かめを、サーバーでも行う
  - 退会したときに消す処理
  - プライバシーポリシーの書き足し
- 情報Ⅰ・生物には、ログインの画面がない。「登録なしで使える」形を崩さないよう、「アカウントに保存（任意）」から入口のログインへ移る形にする。
- 書き出し・読み込みだけでも、端末の変更とキャッシュの削除には備えられる。なので、使われ方を見てから作る。始める前に開発者と相談する。
  → 2026-12-06 に開発者が「G-6は進めて」と承認し、次のとおり作った。

#### 4-5-1. 作ったもの（2026-12-06）

| 部分 | 中身 |
| --- | --- |
| 表 | `apps/api/migrations/0003_kyotsu_record.sql`：`KyotsuRecord`（userId・site〈'joho1'／'bio' の CHECK〉・"key"・payload〈json_valid の CHECK〉・updatedAt。主キー userId＋site＋key）。新しい表を足すだけ。本番・dev の D1 には、main・dev へ push したときに CI（`.github/workflows/deploy.yml` の「D1 の表を変える」＝ `cf d1 migrations apply`）が流す |
| API | `POST /v1/getKyotsuRecords { site }` → `{ site, savedAt, records, counts }`、`POST /v1/saveKyotsuRecords { site, records }` → `{ site, savedAt, counts }`（今の API の「POST /v1/<操作の名前>」の形。`apps/api/src/routes/kyotsu.ts`・`src/lib/kyotsu.ts`）。ログインしていなければ 401。userId はログインの印からだけ。site は2つだけ・キーは各サイトの `src/lib/backup-spec.ts` の3つだけ（知らないキーが1つでもあれば 400）・1キー 256KB・合計 1MB（超えたら 413）・中身は画面と同じ parse で整えてから保存。**保存も「合わせる」**（2台の端末から交互に保存しても、前の記録が消えない） |
| 退会 | `apps/api/src/routes/account.ts` の USER_TABLES に `KyotsuRecord` を足した（ほかの記録と同じ batch で消える） |
| 決まりを1つに | どのキーを・どう確かめ・どう合わせるかは、G-1 のものを画面と API で共有する。そのため、純粋な部分を分けた：`apps/joho1/src/lib/backup-spec.ts`・`apps/bio/src/lib/backup-spec.ts`（新）、`apps/bio/src/lib/history-data.ts`・`word-progress-data.ts`（新。history.ts・word-progress.ts は今までどおり全部を出す）、`packages/single-core/src/backup-browser.ts`（新。createBackupController を backup.ts から移した。API の Worker には window がないため） |
| 画面 | `packages/ui/src/AccountSyncPanel.tsx`（新）。情報Ⅰの /record・生物の /history の「記録の引っ越し・バックアップ」の下（id="account"）。ログインしていないとき：小さな案内と「ログイン・新規登録へ」（入口の /login?next=<このページ#account>）。ログインしているとき：「アカウントに保存」「アカウントから読み込む」（中身の数を見せ、合わせる〈既定〉／置きかえる）と最後に保存した日時。自動では同期しない |
| つなぎ | 情報Ⅰ・生物に `src/app/api/[...path]/route.ts`（ほかの試験のサイトと同じ取り次ぎ）と、wrangler.jsonc の Service Binding `API`（本番 study-shiken-api・dev study-shiken-api-dev）を足した。Cookie は本番で .study-shiken.com を共有するので、入口でログインすればそのまま使える。同じサイトへの通信なので CORS は要らない |
| 入口のログイン | 戻り先（?next=）に、情報Ⅰ・生物のサイトの URL だけを足した（`apps/portal/src/lib/safe-next.ts` の CROSS_SITE_ORIGINS。オリジンがぴったり同じものだけ。手元の開発では localhost:3003・3004 も） |
| 規約 | プライバシーポリシーの1章・5章・7章に書き足した（入口の /legal/privacy）。利用規約は変えていない（第7条「退会すると、すべてのサイトの学習の記録などのデータが削除」に入っているため） |

- dev（workers.dev）では、サイトどうしで Cookie を共有できないので、入口でログインしても情報Ⅰ・生物ではゲストのまま（本番と手元で確かめる）。

---

## 5. 施策3：試験をまたぐ「次のステップ」（G-2・G-4）

### 5-1. 今あるもの

| 場所 | 中身 | 試験をまたぐか |
| --- | --- | --- |
| 入口のトップ | 分野ごとの「おすすめの順番」（`exams.ts` の path） | 分野の中だけ |
| 記事の最後 | 「関連する記事」 | 同じサイトの中だけ |
| マイページ・結果の画面 | 「次にやること」 | 同じ試験の中だけ |

試験をまたいだ案内がない。

### 5-2. マスタのデータ：`packages/roadmap`（純粋なデータとロジック。G-2）

```ts
// 試験（今の portal の exams.ts をここへ移し、portal もここから読む）
type ExamNode = {
  id: "fe" | "sc" | "clf" | "aif" | "saa" | "aib" | "joho1" | "bio" | "ap" | "g-kentei";
  name: string; url: string; category: CategoryId;
  level: 1 | 2 | 3 | 4;            // やさしい順の目安
  status: "live" | "planned";      // planned（応用情報・G検定など）は画面に出さない
  tags: Tag[];                     // "security" | "cloud" | "ai" | "programming" | "network" | ...
};

// 試験から試験への道
type Edge = { from: ExamId; to: ExamId; kind: "step-up" | "related"; reason: string };

// 記事のタグから、練習の回・ほかの試験へ
type TopicLink = { tag: Tag; exam: ExamId; practice?: { setId: string; label: string } };

recommendNext(ctx: {
  where: "article" | "result" | "mypage";
  exam: ExamId;
  tags?: Tag[];
  passed?: boolean;      // 結果の画面：合格の目安に届いたか
  studied?: ExamId[];    // ログイン中は API の overview、共通テストは localStorage から
}): NextStep[];          // 最大3つ。{ kind: "exam" | "practice" | "article", href, title, reason }
```

- 試験を足すときは、`ExamNode` を1件と `Edge` を数件足すだけで済む。
- 応用情報・G検定などは、`planned` で先に入れておける（画面には出ない）。
- 抜けを確かめる単体テストを作る：道や話題に出てくる試験の id が `ExamNode` にあるか、URL が正しいか。

### 5-3. 置く場所と出すもの（G-4）

| 場所 | 出すもの |
| --- | --- |
| 記事の最後（「関連する記事」の上） | 記事のタグに合う練習の回、ほかの試験の関係する記事・試験 |
| 結果の画面（下のほう） | 目安に届いた → 次の試験（例：CLF → SAA、基本情報 → 支援士）。届いていない → 今ある苦手な分野の練習（今のまま） |
| 入口のマイページ | 解いている試験から先の道（「CLF の次は SAA」など）を、絵柄つきのカードで |

### 5-4. 変えるファイル

| ファイル | 変えること |
| --- | --- |
| `packages/roadmap/`（新） | `nodes.ts`・`edges.ts`・`topics.ts`・`recommend.ts`・テスト |
| `apps/portal/src/lib/exams.ts` | roadmap から読む形にする |
| `packages/ui/src/NextSteps.tsx`（新） | 「次のステップ」の部品（ExamArt のサムネイルつき） |
| `apps/*/src/components/article/ArticlePage.tsx`（8つ） | 部品を置く。記事に `tags` を足す |
| 結果の画面 | fe `ResultScreen.tsx`・cert-ui の ResultView・aif・joho1 `ResultView.tsx`・bio |
| `apps/portal/src/components/mypage/OverviewView.tsx` | 先の道のカードを置く |

---

## 6. 施策4：あとから差し込める枠の設計（G-5。今は空）

### 6-1. 部品

`packages/ui/src/PromoSlot.tsx`：

```ts
type Promo = {
  id: string;
  kind: "book" | "feature";
  placement: "article-end" | "result-below" | "mypage-bottom";
  exams: ExamId[];          // どの試験のページに出すか
  title: string;
  note: string;
  href: string;
  image?: string;           // 自分のサイトに置いた画像だけ
  status?: "coming-soon";   // 「AI 弱点分析（準備中）」のような予告
};
// packages/ui/src/promo/config.ts … 最初は空の配列
```

### 6-2. 決まり（UI を崩さないため・法令のため）

- **見た目**
  - 設定が空なら、何も出さない。場所も取らない（今の見た目は変わらない）。
  - 1ページに1枠まで。
  - 問題を解く画面・解説の上・点数の上には出さない。
- **置く場所**
  - 記事の本文の後（「次のステップ」の後）
  - 結果の画面の、解説の後
  - マイページの、いちばん下
- **広告として**
  - アフィリエイトには、必ず「PR」の札を付ける。2023年10月からのステルスマーケティングの規制で、広告だと分かる表示が必要なため。
  - `rel="sponsored noopener"` を付ける。
  - 外部の広告のスクリプトは読み込まない（今の「人を追いかけない」プライバシーの約束を守るため）。
- **始めるとき**
  - プライバシーポリシーの「広告の配信は行っていません」を書き直す。
  - アソシエイトの登録などは、開発者の手作業（CLAUDE.md の決まり）。使うサービスは、そのときに決める。
- **最初の1件：Amazon の本（2026-12-06）**
  - 開発者から Amazon アソシエイトのリンクが届き、最初に『ネスペR4』（sc・fe）を入れた。同じ日に、HTML&CSS・JavaScript の入門書（fe・joho1）、かしめペンチ（sc・fe）、充電器・キーボード（公開中の全試験）を足した。設定は `packages/ui/src/promo/config.ts`。
  - 種類に `goods`（勉強の道具）を足した。リンクは Amazon の短い URL（amzn.to）のまま。
  - 選び方（開発者の指示）：その試験に合うもの → 記事の話題（tags）に合うものがあれば、それだけ → 開くたびにブラウザで乱数で1つ。HTML は静的のまま（乱数はサーバーで引かない）。
  - 置いたのは記事の最後だけ（結果の画面・マイページの場所は、開発者がまだ答えていないので置いていない）。
  - プライバシーポリシーの5章を「Cookie などの利用と、紹介のリンク（広告）」にして書き直し、アソシエイトの決まりの文を入れた（改定日 2026年12月6日）。
  - A8.net（お名前.com のバナー）は、開発者がまだ決めていないので入れていない。

### 6-3. 今やること

- 部品と、空の設定を作る。
- 置く場所に入れておく。
- 方針書 `docs/design/brand.md` に章を足す。

### 6-4. 効果を上げる見直し（2026-12-07。開発者の依頼「より効果的なアフィリエイト広告の出し方を考えて実装して。書籍や講座の」）

- **棚の形**：本は使い方の種類（`role`：テキスト `text`・問題集 `drill`・直前対策 `cram`）ごとのまとまりにし、まとまりごとに1冊を選んで並べる
  （`packages/ui/src/promo/pick.ts` の `promoGroups`）。1冊だけだと「自分に合う本か」が分からず、比べる材料もないため。記事の最後は3つまで。
  話題に合う勉強の道具（ネットワークの記事のかしめペンチなど）は、枠が余れば最後に足す。本も講座もない試験（AIB）は、今までどおり1件だけ。
- **結果の画面のいちばん下**（`result-below`。点数・解説・次のステップより下）にも置く。いちばん「次に何を使うか」を考える場面のため。
  2つまで。このサイトの目安に届いていなければ テキスト → 問題集、届いていれば 問題集 → 直前対策 → テキストの順。判定はブラウザの中だけで、点数は外に送らない。
  道具は出さない。情報Ⅰ・生物は今までどおり出さない。
- **講座**：種類 `course` と、Amazon 以外の紹介のプログラム `affiliate: "partner"` を足した。講座のリンク（登録は開発者の手作業）が届いたら、設定に足すと棚の最後に「講座」のまとまりで出る。
  Amazon 以外のリンクを足すときは、`promo-slot.test.ts` の「行き先の形」のテストと、プライバシーポリシーの5章も直す。
- PR の札は棚の形ではカードごと、Amazon の決まりの表示は枠に1つ。プライバシーポリシーの5章に、結果の画面に置くことと点数の扱いを書き足した（改定日 2026-12-07）。
- **商品の画像**（2026-12-07 の開発者の決定「Amazon の画像を出す」）：設定の `remoteImage` に、決まった置き場所（Amazon の m.media-amazon.com/images/I/〜、楽天の thumbnail.image.rakuten.co.jp）の
  画像の URL があるときだけ出す（`PromoImage.tsx`）。見せているカードの分だけ・画面に近づいてから・リファラーを送らずに読み、読めなければ絵柄に戻る。
  プライバシーポリシー5章は、画像を1つでも使っているとき（`PROMO_USES_REMOTE_IMAGES`）だけ「画像を外のサーバーから読む」文に変わる。
  - 調べたこと：SiteStripe の画像リンクは 2023年12月に終了、PA-API 5 は 2026年4〜5月に終了して **Creators API** に移った。
    表紙を自分のサイトに置くのは出版社の許可が要り、openBD で利用可の表紙は 30冊中0冊（2026-12-07）。
  - 画像の URL を取るには、開発者が Creators API の資格情報を発行する（または楽天ウェブサービスのアプリ ID と楽天アフィリエイト ID を取る。楽天ブックスの API は、リンクと画像の両方を返す）。
- **Amazon 以外のプログラム**（2026-12-07 の開発者の決定）：スタディング・ユーキャン・楽天アフィリエイトに登録する（登録は開発者）。リンクが届いたら講座は `course`・`partner`、楽天の本は同じ本の2つめの買い先として足す。
- 効果の測り方（提案）：Amazon アソシエイトの管理画面で、置き場所ごとのトラッキング ID（記事用・結果の画面用）を開発者が作れば、リンクの tag を分けて、どちらが買われているかを比べられる。
