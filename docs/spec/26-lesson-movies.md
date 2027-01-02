# 26 採点のあとの動画解説

> 2026-12-28 作成。無料で、解説を見てよい人に、文章の解説といっしょに見せる。動画そのものの作り方は、この文書では扱わない。

## 1. 決まり

- 動画は mp4（正方形 1080×1080・2分前後・約2.5MB）。R2 のバケット `study-shiken-movie` に、`<試験>/<32けたの乱数>.mp4` の名前で置く。
- **動画には正解が出る。** 問題 ID と動画の対応表（`apps/api/src/content/lesson-movies.json`）はサーバー側だけが読み、採点したあとの応答にだけ `movie: { src, seconds }` を足す。問題文を返す応答・HTML・ブラウザ用の JavaScript には入れない。
- 見てよい人の判定は新しく作らない。正解・解説を返すところで足すので、解説を見られる人とちょうど同じになる。
- 動画のない問題では、`movie` の項目を付けず、画面にも何も出さない。
- 声は、四国めたんと青山龍星から選べる（2026-12-29）。声ごとに別の動画を作り、切り替えのボタンで入れかえる。選んだ声は localStorage の `lesson-voice` に覚え、全部の試験で共通に使う。青山龍星の動画がまだない問題では、切り替えを出さず四国めたんで流す。
- 声のクレジット「音声 VOICEVOX:（使っている声の名前）」を、動画の下に必ず出す。青山龍星は、個人の利用なら名前を書けば商用でも使えるが、**企業が関わる形で使うときは、前もって権利者（ななはぴ）の確認が要る**（VOICEVOX エンジンに入っている利用規約。2026-12-29 確認）。

## 2. 配り方：R2 の独自ドメイン（`movie.study-shiken.com`）

| | R2 の独自ドメイン（採用） | Worker を通して配る |
| --- | --- | --- |
| 途中からの再生（Range） | Cloudflare が答える（プログラムは要らない） | 自分で書いて、テストも要る |
| 費用 | mp4 は初めから CDN のキャッシュの対象。R2 を読むのはキャッシュにないときだけ。Worker の回数はふえない | 再生・早送りのたびに Worker の回数がふえる |
| 見られる人の制限 | URL を知っていればだれでも | ログインなどで絞れる |

解説はゲストにも見せているので、動画だけを厳しく絞る意味は小さい。名前は 128ビットの乱数で推測できず、公開のバケットでも一覧は出ない。`r2.dev` の URL は、回数の制限があり本番向けでないので使わない。

出典（2026-12-28 確認）：[Public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)・[Default cache behavior](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/)

配信元の URL は `apps/api/src/lib/lesson-movies.ts` の `DEFAULT_ORIGIN` の1か所。手元の確認では環境変数 `LESSON_MOVIE_ORIGIN` で差しかえられる。

## 3. 足す場所と、見せる場所

| 試験 | サーバーで足す場所 | 画面 |
| --- | --- | --- |
| clf・saa・dva・aib・gk・pyj・sc | API の `cert-exam.ts`（提出・見直し・1問ずつ）と、ゲストの `cert-ui/src/lib/guest.server.ts` | `cert-ui` の `AnswerSections` |
| aif | API の `aif-exam.ts` と、ゲストの `apps/aif/src/app/actions.ts` | `apps/aif` の `AnswerSections` |
| fe | API の `fe-content.ts` の `getKeys`（採点・見直しだけが呼ぶ） | `apps/fe` の `ExplanationView` |
| joho1・bio | 各アプリの `src/app/actions.ts` | `GradedDetail`／`ResultView`・`SingleView` |
| sme | `POST /api/sme/grade` の応答（下の4章） | `study.html` の `showAnswer` |

- 部品は `packages/ui/src/LessonMovie.tsx` の1つ（sme だけは React でないので、同じ見た目を study.html に書いた）。`preload="none"` なので、押すまで読み込まない。
- `ExplanationView` ではなく `AnswerSections` に置くのは、`ExplanationView` が用語集や、配信の問題の公開ページでも使われているため。
- X の配信専用の問題（`/q/…`）は対象外。

## 4. 診断士（sme）の採点と動画

画面（`study.html`）は React ではないが、決まりはほかの試験と同じ。正解・解説・動画の場所は、採点の応答で初めて届く（2027-01-02 に直した。それまでは正解・解説が問題といっしょにブラウザへ届き、採点もブラウザで行っていた）。

- 問題の本文：最初の50問は `public/sme/body/<科目>_01.json`（だれでも）、051 からは `GET /api/sme/questions?subject=…`（ログインした人だけ）。
- 採点：`POST /api/sme/grade`。1問なら解説と動画も返す。まとめての採点は正誤だけを返し、解説は見返すときに1問ずつ取る。会員だけの問題は、本文と同じ判定（`isSmeMember`）を通った人にだけ返す。
- 元のデータは `apps/portal/content/sme/`（全3,500問）。直したら `cd apps/portal && node sme-pack.mjs` を実行し、変わったファイルもコミットする。忘れると、テストとデプロイが止まる。

## 5. 公開の手順（外のサービスを変えるので、開発者の確認をとってから）

`apps/api` で動かす。

1. バケットを作る：`npx cf r2 buckets create --name study-shiken-movie --location-hint apac`
2. 独自ドメインをつなぐ：`npx cf r2 buckets domains custom create study-shiken-movie --domain movie.study-shiken.com --zone-id <study-shiken.com のゾーンID> --enabled true --min-tls 1.2`
3. 対応表を作る：`npm run content:build-lesson-movies -- <動画のフォルダ>`
4. 動画を R2 に送る（命令は `scripts/build-lesson-movies.ts` の先頭の説明）。
5. `curl -sD - -o /dev/null -H 'Range: bytes=100-199' https://movie.study-shiken.com/<file>` で、206 と `content-range` が返ることを確かめる。
6. iPhone の Safari で、再生と早送りを確かめる。うまくいかないときは [Cloudflare の説明](https://developers.cloudflare.com/cache/troubleshooting/mp4-videos-on-ios-and-safari/) のとおりに Cache Rules を直す。
7. お知らせを1件足し、対応表をコミットして出す。`apps/api/src/content/` が変わると、API と全部の画面が出し直される。

動画を直したときは、同じ名前で送り直す。キャッシュは1日なので、急ぐときは Cloudflare でその URL のキャッシュを消す。

GitHub のリポジトリは公開なので、**対応表をコミットすると、問題 ID と動画の名前の組をだれでも読める**（問題の正解・解説のファイルも、すでに同じ状態）。ブラウザから自然に見えることは防げるが、リポジトリを読む人には隠せない。隠すなら、対応表を R2 などに置いて、サーバーが読む形に変える。

## 6. 公開の記録

- 2026-12-30：開発者の了承を得て、バケット `study-shiken-movie` と `movie.study-shiken.com` を作った。支援士の307問（両方の声で614本）を最初に公開。206 と `content-range` が返ることを確認。
- 動画は手元に保存しない。動画を作るサーバーから `wrangler r2 object put --pipe` へ流して送る。
- 支援士の科目A-2 の動画は、先に R2 へ全部送り終えてから、対応表を入れたアプリを出す（開けない動画を画面に出さないため）。
- 2027-01-02：開発者の了承を得て、ほかの11試験の3,324問（両方の声で6,648本）を公開。支援士と合わせて3,631問。
- **送る前と後に、動画が最後までそろっているかを必ず調べる。** 今回、途中で切れた動画が5本、古い版の動画が11本混ざっていた（動画を作るサーバーの複製を、書き込みの途中で取ったため）。対応表の記録（`problems` が空）だけでは見つからない。調べ方は次の2つ。
  - mp4 の箱（box）の大きさの合計が、ファイルの大きさと同じか（切れていると合わない。中身を全部読まないので速い）。
  - 公開先の大きさ（`Range: bytes=0-15` の応答の `content-range`）が、Dropbox の控えと同じか。
- 正しい控えのない3問（clf-0082・clf-0092・clf-0112）は、作り直してから載せる。
- 差し替えた動画は、同じ名前で送り直し、`cf cache purge` でその URL だけキャッシュを消す。
