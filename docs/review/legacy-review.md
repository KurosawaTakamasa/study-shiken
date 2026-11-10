# 既存135問のレビューのチェック表

2026-11-10 作成。docs/spec/06-question-pool.md 4章の「6. 目視」のためのチェック表です。

見るのは合計 65 問（直した問題 23 問＋抜き取り 42 問）です。

## 進め方

1. 手元で開発サーバーを起動する（`npm run dev`）。問題は `http://localhost:3000/preview#<問題ID>` で、解説と一緒に見られる（/preview は手元の開発サーバーだけで開ける画面）。
2. 各バッチについて、次を見る。
   - **直した問題**：全問。何を直したかは表の「直したこと」。差分は `git diff 81c7d36 HEAD -- content/questions/body/<問題ID>.json content/questions/key/<問題ID>.json`。
   - **抜き取り**：直していない問題から2〜3問（下の候補。分野・難易度がばらけるように選んだ。ほかの問題に替えてもよい）。
3. 問題がなければ、まず `npm run content:review -- <バッチ名> --dry-run` で reviewed になる問題の一覧を確かめ（ファイルは変わらない）、それから `npm run content:review -- <バッチ名>` で reviewed にする。問題が見つかったバッチは reviewed にせず、Claude Code に戻す。

- 135問は、14個のバッチにちょうど1回ずつ入っている。
- どの問題も、正解を見ない検証役が Python で全選択肢を実行し、正解と一致し、あいまいな点の指摘なしで合格している（記録：直していない問題は `content/verify/legacy-*/`、直した・指摘のあった問題は `content/verify/batch-20261110-01`〜`05/`）。

## legacy-alg-01（10問）

- [x] 確認して `npm run content:review -- legacy-alg-01` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 抜き取り | [alg-0001](http://localhost:3000/preview#alg-0001) | 配列の逆順 | 1 | － |
| 抜き取り | [alg-0002](http://localhost:3000/preview#alg-0002) | 二分探索のトレース | 1 | － |
| 抜き取り | [alg-0003](http://localhost:3000/preview#alg-0003) | 再帰関数のトレース | 2 | － |

## legacy-alg-02（10問）

- [x] 確認して `npm run content:review -- legacy-alg-02` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [alg-0019](http://localhost:3000/preview#alg-0019) | 選択ソートのトレース | 2 | 数える回数の説明を、プログラムの動き（i と m が異なっていた回数）どおりに言い直した |
| 抜き取り | [alg-0011](http://localhost:3000/preview#alg-0011) | バブルソートの交換回数 | 2 | － |
| 抜き取り | [alg-0012](http://localhost:3000/preview#alg-0012) | 2分探索木と前順の走査 | 2 | － |
| 抜き取り | [alg-0013](http://localhost:3000/preview#alg-0013) | 最後に現れる位置の探索 | 1 | － |

## legacy-alg-03（10問）

- [x] 確認して `npm run content:review -- legacy-alg-03` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [alg-0028](http://localhost:3000/preview#alg-0028) | 2分木の高さ（再帰） | 3 | 木の各節の左の子・右の子を、図だけでなく文章でも書いた |
| 抜き取り | [alg-0021](http://localhost:3000/preview#alg-0021) | 駐車料金の計算 | 1 | － |
| 抜き取り | [alg-0022](http://localhost:3000/preview#alg-0022) | ユークリッドの互除法 | 1 | － |
| 抜き取り | [alg-0023](http://localhost:3000/preview#alg-0023) | 整列済み単方向リストへの挿入 | 2 | － |

## legacy-alg-04（10問）

- [x] 確認して `npm run content:review -- legacy-alg-04` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 抜き取り | [alg-0031](http://localhost:3000/preview#alg-0031) | 条件を満たす要素の合計 | 1 | － |
| 抜き取り | [alg-0032](http://localhost:3000/preview#alg-0032) | 得点の度数分布 | 1 | － |
| 抜き取り | [alg-0035](http://localhost:3000/preview#alg-0035) | クイックソートの分割処理 | 2 | － |

## legacy-alg-05（10問）

- [x] 確認して `npm run content:review -- legacy-alg-05` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [alg-0042](http://localhost:3000/preview#alg-0042) | ランレングス圧縮 | 2 | 問われていない注記 /*** α ***/ を消し、文字型の値の連結の扱いを書き足した（解説の「α の行」も直した） |
| 直した | [alg-0045](http://localhost:3000/preview#alg-0045) | 平均値以上の要素の個数 | 1 | 平均値は「合計を要素数で割った商（小数点以下切り捨て）」、要素は0以上の整数、と書き足した |
| 直した | [alg-0047](http://localhost:3000/preview#alg-0047) | 文字列から数字を取り出して整数にする | 1 | 入力の前提（数字を1つ以上含み、先頭の数字は0でない）を書き足した |
| 抜き取り | [alg-0041](http://localhost:3000/preview#alg-0041) | エラトステネスのふるい | 2 | － |
| 抜き取り | [alg-0043](http://localhost:3000/preview#alg-0043) | 動的計画法（階段の上り方） | 2 | － |
| 抜き取り | [alg-0046](http://localhost:3000/preview#alg-0046) | 三つの数の中央値 | 1 | － |

## legacy-alg-06（10問）

- [x] 確認して `npm run content:review -- legacy-alg-06` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [alg-0055](http://localhost:3000/preview#alg-0055) | シーザー暗号 | 2 | decrypt の役割（同じ k で元の文字列に戻す）を書き足した |
| 直した | [alg-0059](http://localhost:3000/preview#alg-0059) | 移動平均 | 2 | 戻り値が実数なので、解答群の b を 6.0・5.0 の表記にした（解説も直した） |
| 抜き取り | [alg-0051](http://localhost:3000/preview#alg-0051) | 双方向リストからの要素の削除 | 2 | － |
| 抜き取り | [alg-0052](http://localhost:3000/preview#alg-0052) | ヒープへの要素の追加 | 2 | － |
| 抜き取り | [alg-0053](http://localhost:3000/preview#alg-0053) | 深さ優先探索の訪問順 | 2 | － |

## legacy-alg-07（10問）

- [x] 確認して `npm run content:review -- legacy-alg-07` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 抜き取り | [alg-0061](http://localhost:3000/preview#alg-0061) | 値を範囲内に収める | 1 | － |
| 抜き取り | [alg-0062](http://localhost:3000/preview#alg-0062) | 平方根の整数部分 | 1 | － |
| 抜き取り | [alg-0067](http://localhost:3000/preview#alg-0067) | 二分探索による挿入位置の探索 | 2 | － |

## legacy-alg-08（10問）

- [x] 確認して `npm run content:review -- legacy-alg-08` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [alg-0071](http://localhost:3000/preview#alg-0071) | ビット演算の繰返し | 2 | 入力を正の整数にし、2進数の上位に0を付けないことを書いた。続いた「ここで，」を「また，」に |
| 抜き取り | [alg-0072](http://localhost:3000/preview#alg-0072) | 動的計画法（硬貨の最小枚数） | 2 | － |
| 抜き取り | [alg-0073](http://localhost:3000/preview#alg-0073) | 素因数分解 | 2 | － |
| 抜き取り | [alg-0077](http://localhost:3000/preview#alg-0077) | 剰余を使った曜日の計算 | 1 | － |

## legacy-alg-09（10問）

- [x] 確認して `npm run content:review -- legacy-alg-09` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [alg-0082](http://localhost:3000/preview#alg-0082) | 番兵を使った線形探索 | 1 | 番兵の追加で、呼び出し元の data の要素数が1つ増えることを説明した |
| 抜き取り | [alg-0081](http://localhost:3000/preview#alg-0081) | 再帰関数の終了条件 | 1 | － |
| 抜き取り | [alg-0083](http://localhost:3000/preview#alg-0083) | 二つの整列済み配列の共通要素 | 2 | － |
| 抜き取り | [alg-0084](http://localhost:3000/preview#alg-0084) | 分散の計算 | 2 | － |

## legacy-alg-10（10問）

- [x] 確認して `npm run content:review -- legacy-alg-10` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 抜き取り | [alg-0091](http://localhost:3000/preview#alg-0091) | 組合せの数を求める再帰関数 | 2 | － |
| 抜き取り | [alg-0092](http://localhost:3000/preview#alg-0092) | 最も近い点の探索（最近傍法） | 2 | － |
| 抜き取り | [alg-0093](http://localhost:3000/preview#alg-0093) | 和が指定した値になる組の探索 | 1 | － |

## legacy-alg-11（8問）

- [x] 確認して `npm run content:review -- legacy-alg-11` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [alg-0101](http://localhost:3000/preview#alg-0101) | 値ごとの出現回数の集計 | 2 | tally の説明に「どの words でも counts[k] は出現回数になる」を足し、アが誤りと言える根拠を問題文に持たせた（解説も直した） |
| 直した | [alg-0108](http://localhost:3000/preview#alg-0108) | 最長共通部分列（動的計画法） | 2 | 配列 L の初期化を、IPA の形式の宣言＋注釈にし、説明文で行数・列数・初期値を書いた |
| 抜き取り | [alg-0102](http://localhost:3000/preview#alg-0102) | 線形合同法による乱数列 | 2 | － |
| 抜き取り | [alg-0103](http://localhost:3000/preview#alg-0103) | 単語の数え上げ | 2 | － |
| 抜き取り | [alg-0104](http://localhost:3000/preview#alg-0104) | 得点の順位付け | 2 | － |

## legacy-sec-01（9問）

- [x] 確認して `npm run content:review -- legacy-sec-01` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [sec-0002](http://localhost:3000/preview#sec-0002) | マルウェア感染時の初動対応 | 1 | 設問を「反していないもの」にし、表1の項番は順序でないこと・(三) が最初の行動であることを注記した（解説も直した） |
| 直した | [sec-0003](http://localhost:3000/preview#sec-0003) | クラウドストレージの共有設定 | 1 | ルール2を「30日以下」とし、表の列名を「共有を始めてからの日数」にした（解説も直した） |
| 直した | [sec-0005](http://localhost:3000/preview#sec-0005) | 多要素認証の要素 | 1 | スマートフォンのアプリのワンタイムパスワードも「所持」とすることを図1に書いた（解説も直した） |
| 直した | [sec-0009](http://localhost:3000/preview#sec-0009) | バックアップからの復旧 | 2 | 週は日曜日から土曜日まで、と書き足した（解説も直した） |
| 抜き取り | [sec-0001](http://localhost:3000/preview#sec-0001) | アカウント管理ルールの違反 | 1 | － |
| 抜き取り | [sec-0004](http://localhost:3000/preview#sec-0004) | ノートPC紛失時の情報漏えい対策 | 1 | － |
| 抜き取り | [sec-0007](http://localhost:3000/preview#sec-0007) | 委託先・クラウド利用時の責任分界 | 2 | － |

## legacy-sec-02（9問）

- [x] 確認して `npm run content:review -- legacy-sec-02` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [sec-0010](http://localhost:3000/preview#sec-0010) | 業務委託先の管理 | 1 | 条項3を「委託業務の全部又は一部が終了したとき」にし、(三) をこの契約の中で終わった業務にした |
| 直した | [sec-0011](http://localhost:3000/preview#sec-0011) | 職務の分離と権限の設定 | 2 | 役職の順（部長＞課長＞主任＞担当者）を書き足した |
| 直した | [sec-0015](http://localhost:3000/preview#sec-0015) | 電子メールの誤送信対策 | 2 | (一) は送信後も誤りに気付かなかったこと、R は5分を過ぎると取り消せないことを書き足した（解説も直した） |
| 抜き取り | [sec-0012](http://localhost:3000/preview#sec-0012) | ログの時刻同期 | 1 | － |
| 抜き取り | [sec-0013](http://localhost:3000/preview#sec-0013) | 脆弱性への対応の優先度 | 2 | － |
| 抜き取り | [sec-0014](http://localhost:3000/preview#sec-0014) | 私物スマートフォンの業務利用 | 1 | － |

## legacy-sec-03（9問）

- [x] 確認して `npm run content:review -- legacy-sec-03` を実行した

| 区分 | 問題ID | テーマ | 難易度 | 直したこと |
| --- | --- | --- | --- | --- |
| 直した | [sec-0019](http://localhost:3000/preview#sec-0019) | インシデントの第一報 | 2 | ルール3の「関係者」を「窓口及び自分の上司」にし、(二) の伝えた内容を「誤送信に気付いた日時，自分の氏名…」にした（解説も直した） |
| 直した | [sec-0021](http://localhost:3000/preview#sec-0021) | 情報の機密区分と取扱い | 1 | 図1に「社外への持出し」の定義（自宅への持ち帰りを含む）を書いた（解説も直した） |
| 直した | [sec-0023](http://localhost:3000/preview#sec-0023) | 目標復旧時点と目標復旧時間 | 2 | RPO の「1時間以内」に「（ちょうど1時間を含む）」を足した |
| 直した | [sec-0024](http://localhost:3000/preview#sec-0024) | 管理者アカウントの棚卸し | 1 | (二) の異動の時期を「今年の4月」とはっきり書いた |
| 直した | [sec-0026](http://localhost:3000/preview#sec-0026) | 更新プログラムの適用管理 | 2 | (三) の更新プログラムの適用状況と、ほかの機器の OS がサポート期間内であることを書き足した（解説も直した） |
| 抜き取り | [sec-0020](http://localhost:3000/preview#sec-0020) | 電話によるなりすまし | 1 | － |
| 抜き取り | [sec-0022](http://localhost:3000/preview#sec-0022) | USBメモリの取扱い | 1 | － |
| 抜き取り | [sec-0027](http://localhost:3000/preview#sec-0027) | ソフトウェアの配布経路を悪用する攻撃 | 2 | － |

