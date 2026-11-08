# チームの分担

このアプリの作業は、次の担当に分けて進めます。担当はそれぞれ Claude Code のスキルで、
**1つのセッションでは1つの担当だけ**を動かします（担当ごとに読むもの・してよいことが違うため）。
最終的な判断と、外部への操作（投稿・メール送信・支払い・アカウント作成など）は、すべて開発者（黒澤）が行います。

| 担当 | スキル | 仕事 | 作るもの |
| --- | --- | --- | --- |
| 開発担当 | `kamokub-dev` | マイルストーン（`docs/spec/08-roadmap.md`）の順に機能を実装する | コード、テスト、仕様書の更新 |
| 問題作成（開発担当の一部） | `kamokub-question-author` | 問題プールの問題と、SNS 配信専用の問題を作る・直す | `content/questions/`、`content/sns/` |
| 問題検証（開発担当の一部） | `kamokub-question-verify` | 作った問題を、正解を見ずに解いて確かめる（**作成とは別のセッション**） | `content/verify/` |
| マーケティング担当 | `kamokub-marketing` | X・インスタグラムの1日1問の配信の企画、投稿文、配信の順番、振り返り | `content/marketing/`、配信の予定（`content/sns/queue.json`） |
| 会計担当 | `kamokub-accounting` | 売上・経費の記録、月ごとの収支、予算の確認、確定申告の準備 | `private/accounting/`（Git に入れない） |
| 試験分析担当 | `kamokub-exam-analysis` | 出題範囲・傾向の整理、問題の配分の提案、公開後の解答データの分析 | `content/analysis/` |
| カスタマーサポート担当 | `kamokub-support` | 問い合わせ・誤り報告への返信の下書き、FAQ、振り分け | `docs/support/`、`private/support/`（Git に入れない） |

## 頼み方

新しいセッションを開いて、次のように頼みます。

```
kamokub-dev スキルで M1 を進めてください。
kamokub-marketing スキルで、来週分の配信の予定と投稿文を作ってください。
kamokub-accounting スキルで、11月の収支をまとめてください。
kamokub-exam-analysis スキルで、既存135問の分布と、新しく作る問題の配分案を作ってください。
kamokub-support スキルで、FAQ の最初の版を作ってください。
```

## 担当どうしの受け渡し

```mermaid
flowchart LR
  analysis[試験分析] -->|作る問題の配分・見直しの候補| author[問題作成]
  author -->|バッチ| verify[問題検証]
  verify -->|検証の結果| author
  support[サポート] -->|誤り報告| author
  support -->|不具合の再現手順| dev[開発]
  support -->|報告のあった問題| analysis
  analysis -->|よく間違える分野| marketing[マーケティング]
  author -->|配信専用の問題| marketing
  marketing -->|必要な機能の提案| dev
  analysis -->|集計機能の提案| dev
  accounting[会計] -->|予算超えの知らせ| dev
```

- 受け渡しは、ファイル（上の「作るもの」）と、開発者への報告で行います。担当どうしが直接ファイルを書き換え合うことはしません。

## 個人情報とお金の記録

- `private/` フォルダは `.gitignore` に入っていて、Git に入りません。会計の記録、問い合わせの記録、SNS アカウントの登録情報（メールアドレスなど）はここに置きます。
- `private/` は Git にも GitHub にも残らないので、バックアップは開発者が別に取ってください（Dropbox などにコピーするのはかまいませんが、作業フォルダそのものは Dropbox に置きません。`docs/progress.md` の「作業場所」を参照）。
