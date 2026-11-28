# スタディしけん（study-shiken）

試験対策の演習アプリをまとめたリポジトリです（1つのリポジトリに複数のアプリを置く「モノレポ」。npm workspaces）。

| フォルダ | 中身 | 公開先 |
| --- | --- | --- |
| `apps/fe/` | 基本情報技術者試験 科目B の模擬試験アプリ | https://fe.study-shiken.com |
| `apps/portal/`（予定） | 試験を選ぶ入口 | https://study-shiken.com |
| `apps/aif/`（予定） | AWS 認定 AI プラクティショナーの演習アプリ | https://aif.study-shiken.com |
| `packages/`（予定） | アプリに共通の部品（採点・画面の部品など） | — |
| `docs/` | 仕様書・進捗・計画 | — |

- 計画：`docs/spec/10-multi-exam.md`
- 作業のルール：`CLAUDE.md`
- 基本情報のアプリを手元で動かす：`npm install`（いちばん上で）→ `cd apps/fe && npm run dev`
