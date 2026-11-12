# M8 のレビューのチェック表

2026-11-11 作成。docs/spec/06-question-pool.md 4章の「6. 目視」のためのチェック表です。

## 進め方

1. 手元で `npm run dev` を起動し、`http://localhost:3000/preview#<問題ID>` で問題と解説を見る。
2. **新しい65問**（7バッチ）：全問の解説をざっと見る（仕様の「新規バッチは全問の解説をざっと」）。表の「作成役のメモ」は、作成役が気にしていた点。
3. 問題がなければ `npm run content:review -- <バッチ名> --dry-run` で確かめてから `npm run content:review -- <バッチ名>`。問題が見つかったバッチは reviewed にせず、Claude Code に戻す。
4. **既存135問に足した分類とトレース表**：抜き取りで数問（下の候補）。分類は `content/questions/body/<ID>.json` の subCategory、トレース表は /preview の解説の下（M11 で画面に出す前の確認）。既存の問題はすでに reviewed なので、問題があれば Claude Code に伝える。

どの新しい問題も、正解を見ない検証役が Python で全選択肢を実行して正解と一致し、あいまいな点の指摘なしで合格している（記録は `content/verify/batch-20261111-0N/`）。トレース表は全156問が作成役の Python の出力と一致している。

## batch-20261111-01（10問）

- [x] 確認して `npm run content:review -- batch-20261111-01` を実行した

| 問題ID | 分類 | 難易度 | テーマ | 作成役のメモ |
| --- | --- | --- | --- | --- |
| [alg-0109](http://localhost:3000/preview#alg-0109) | リスト | 2 | 単方向リストの末尾から数えてk番目の要素 | 空欄a（front を先に進める回数）と空欄b（while の条件）。選択肢 (k−1, front.next が未定義でない) は要素数ちょうど k−1 のときだけ失敗し、気づきにくいので解答群から外した。イとエは例のリスト（3→8→5→1→9, k=2）ではどちらも 5 を返すため、仕様（要素数が k 未満なら未定義、ちょうど k なら先頭）で見分ける必要がある。 |
| [alg-0110](http://localhost:3000/preview#alg-0110) | リスト | 2 | 配列で表したリストと空き要素の再利用 | val/nxt の配列と free（空き要素の並び）。誤りの選択肢はどれも問題文の例（add×3、removeHead×2、add×2）で結果が食い違うか、範囲外エラーになることを確かめた。誤りの選択肢として k+1 も考えたが、先頭だけを付け外しする操作では正解と必ず同じ結果になるため外した。 |
| [alg-0111](http://localhost:3000/preview#alg-0111) | リスト | 2 | 隣り合う要素の差が大きい箇所への要素の補充 | トレースして答える形式（結果のリストと繰返しの回数）。誤りの選択肢は、挿入後に p を進めた場合、> を ≧ と読み違えた場合、p を進めた回数だけを数えた場合など。 |
| [alg-0112](http://localhost:3000/preview#alg-0112) | リスト | 3 | 基準値による単方向リストの安定な分割 | ダミーを2つ使う。例のリストは、g.next を切らないと循環するように、末尾が x 未満の値（3）で終わるものにした。正解の2行は順番を入れ替えても正しいため、解答群には正しい順の組合せを1つだけ入れた。 |
| [alg-0113](http://localhost:3000/preview#alg-0113) | リスト | 3 | 双方向リストによる使用順の管理と追い出し | LRU という言葉は使わずに説明した。プログラムは約40行と長め。and の短絡評価（左の条件で結果が決まれば右を評価しないこと）を当てにしないよう、探索は「繰返し処理を終了する」で抜ける書き方にした（alg-0023 と同じ）。誤りの選択肢は、先頭へ移さない FIFO（先に入れた順に外す方式）の場合、逆順に読んだ場合、true の回数を数えた場合など。 |
| [alg-0114](http://localhost:3000/preview#alg-0114) | リスト | 3 | 項のリストで表した多項式の加算 | x⁴ などの上付き文字を使っている（表示の確認が必要）。elseif の空欄に p.exp ≠ q.exp を入れても正解になるため、この選択肢は入れていない。トレース表の項は（係数, 次数）で表し、負の数は全角の「−」で書いた。 |
| [alg-0115](http://localhost:3000/preview#alg-0115) | リスト | 3 | 2つの参照による単方向リストの循環の検出 | Floyd の方法（速さの違う2つの参照で循環を見つける方法）。出会う要素は 70（循環の入口の 30 ではない）で、循環の長さは 6。図（SVG）は付けず、文章でリストの形を説明した。 |
| [alg-0116](http://localhost:3000/preview#alg-0116) | リスト | 3 | 桁のリストで表した大きな整数の加算 | 関数 reverse と addNum の2つを組み合わせる。addNum を呼ぶと引数のリストが逆順のまま残ることを問題文に明記した。例の 987＋45 は、最後の繰上りで1桁増える（carry の条件が要る）。 |
| [alg-0117](http://localhost:3000/preview#alg-0117) | リスト | 3 | 番兵をもつ双方向循環リストによる文字の編集 | 問題文の例（11回の操作）は、誤りの4つの選択肢がすべて違う結果（"AXC"・"AYC"・"AC"）になるように選んだ。空欄aは cursor.next.prev ← e でも正しいため、この形は解答群に入れていない。Cell("") は書かず、番兵は文章で定義した。 |
| [alg-0118](http://localhost:3000/preview#alg-0118) | 変数・演算 | 2 | 日付をまたぐ勤務時間の計算 | 正解の式では mod の左側がいつも正の数になるので、負の数の mod の解釈に頼らない。(e − s) mod 1440 は負の数の扱いで答えが変わるため、解答群に入れていない。basic の問題としては計算がやさしめ。 |

## batch-20261111-02（10問）

- [x] 確認して `npm run content:review -- batch-20261111-02` を実行した

| 問題ID | 分類 | 難易度 | テーマ | 作成役のメモ |
| --- | --- | --- | --- | --- |
| [alg-0119](http://localhost:3000/preview#alg-0119) | 整列 | 2 | 間隔を空けた挿入ソート（シェルソートの1回分） | gapSort(3) を {6, 9, 2, 8, 4, 1, 5, 3} に対して1回だけ行い、処理後の data と、要素をずらした回数（6）を問う。誤りの選択肢は、連続する3個ずつをグループにした場合、ずらしが起きた i の数（4）、h=1 で全体を整列した場合。コードの空欄はなく、トレースだけで解く問題。 |
| [alg-0120](http://localhost:3000/preview#alg-0120) | 整列 | 2 | 記録番号の配列を使った二つのキーによる整列 | isBefore（比較関数）と makeOrder（挿入ソート）の2つの関数があるが、どちらも短いので難易度2とした。空欄aは安定性を左右する < と ≦ の選択。誤りの選択肢に、order と取り違えやすい「順位の配列」{4, 1, 3, 6, 2, 5} を入れた。b は規則（図1）だけからも求められるので、関門は主に a。 |
| [alg-0121](http://localhost:3000/preview#alg-0121) | 整列 | 2 | 奇偶転置ソート | 「2 ずつ増やす」の for を使う。b は「data が初めて昇順になる k」（5）。k=6 は比べるだけで交換はない。誤りの選択肢は、k=1 の直後の data、k=n=6、バブルソートを2回分行った場合など。 |
| [alg-0122](http://localhost:3000/preview#alg-0122) | 整列 | 3 | 最小値と最大値を同時に選ぶ選択ソート | 最初はヒープソートで作ったが、batch-03 の alg-0132（ヒープからの最大値の取出し）と downHeap の処理が重なるので、この題材に作り直した。空欄aは、最大値が lo にあったときに mx ← mn と直す条件。誤りの条件ではこのデータの lo=1 の回で最小値 1 が末尾に送られる（Python で確認済み）。オは b が正しい場合の値と同じで、a の誤りで落とす。 |
| [alg-0123](http://localhost:3000/preview#alg-0123) | 整列 | 3 | 再帰を使わないマージソート（区間の幅を倍にする） | 要素数9なので、末尾の 4 は w=8 の回まで併合されない。merge の呼出しは 4+2+1+1=8 回。既存の alg-0025（二つの整列済み配列の併合）は merge だけの問題で、この問題は区間の作り方と回数を問うので重ならないと判断した。 |
| [alg-0124](http://localhost:3000/preview#alg-0124) | 整列 | 3 | バケットを使った基数ソートと桁を処理する順序 | 「整数型配列の配列」の bucket に「bucket[k]の末尾 に … を追加する」を使う（alg-0040 の書き方に合わせた）。b は radixPass(10)→radixPass(1) の順に入れ替えた場合で、結果は昇順にならない。既存の alg-0024（計数ソート）とは、バケットと桁の順序を問う点で区別した。トレース表は2行だけ（呼出しごと）。 |
| [alg-0125](http://localhost:3000/preview#alg-0125) | 整列 | 3 | 二分探索で挿入位置を求める挿入ソート | 注意：誤りの選択肢ア（data[mid] < key、13）は、比較回数も整列後の値の並びも正解と同じになる。誤りと決められるのは、問題文の findPos の仕様（key より大きい最初の要素の要素番号を返す。同じ値どうしの順序を保つ）だけ。i=5 で返す位置が 5 ではなく 4 になることは Python で確認した。検証役が仕様をどう読むかを、照合で見てほしい。 |
| [alg-0126](http://localhost:3000/preview#alg-0126) | 再帰 | 3 | 交換による順列の生成（再帰） | 13番目の出力は CBAD（辞書順なら CABD）。呼出しは 1+4+12+24=41 回。問題文に「24通り」と書いた。トレース表は出力ごとの24行と長め（列は「その時点までの perm の呼出し回数」で、擬似言語の変数ではない）。 |
| [alg-0127](http://localhost:3000/preview#alg-0127) | 再帰 | 3 | 再帰下降法による式の計算（相互再帰） | a（戻り値 −1）は、問題文の説明（× が先、左から計算）だけからも求められる。関門は b（factor の呼出し回数 6）。同時に作られている alg-0133（式を表す2分木）と alg-0156（中置記法から後置記法への変換）とは、題材の「式」は近いが、方法（再帰下降による構文解析）が違う。終わりの記号 "$" を置いて、and の短絡評価に頼らないようにした。 |
| [alg-0128](http://localhost:3000/preview#alg-0128) | 再帰 | 3 | 部分和の探索（再帰と枝刈り） | 和が16になる選び方は {2,5,9}・{4,5,7}・{7,9} と複数あるが、「w[k] を選ぶ場合を先に調べる」と書いたので、見つかるのは {2,5,9} の1つに決まる。出力は戻るときに行うので 9, 5, 2 の順。枝刈りがない場合の24回は、誤りの選択肢に使った。 |

## batch-20261111-03（10問）

- [x] 確認して `npm run content:review -- batch-20261111-03` を実行した

| 問題ID | 分類 | 難易度 | テーマ | 作成役のメモ |
| --- | --- | --- | --- | --- |
| [alg-0129](http://localhost:3000/preview#alg-0129) | 木・グラフ | 2 | 勝ち抜き戦で2人の選手が対戦する試合 | Tournament positions numbered like a heap (parent = k ÷ 2 の商). The function climbs from both players' positions until they meet. Blank a is the if condition (x > y vs x < y; x < y never terminates). b = meet(2, 4) = 2. Has an SVG of the bracket. No arrays, so the lead does not state the index base. |
| [alg-0130](http://localhost:3000/preview#alg-0130) | 木・グラフ | 3 | ダイクストラ法による最短の道のり | 6 points, undirected, given as a weight matrix table plus an SVG. Blank a is the relaxation condition (wrong option w[u, j] < dist[j] returns {0,16,2,19,11,10}). b is the returned dist. Includes a note that dist[u] is not evaluated when u = 0. Two edges cross in the SVG (1-4 and 2-3) with no node at the crossing; the table is the authoritative data. Dijkstra itself is a standard topic. |
| [alg-0131](http://localhost:3000/preview#alg-0131) | 木・グラフ | 3 | 2分探索木で範囲内の値を数える再帰関数 | BST range count that skips subtrees which can't contain values in range. Blank a is the branch for val[p] < lo (right vs left). b = the call count cnt for countRange(1, 28, 62) = 17, including p = 0 calls. Distractors: 10 (p = 0 calls left out), 25 (no pruning), 14 (wrong a). The tree is set in the program's global arrays and shown in an SVG. |
| [alg-0132](http://localhost:3000/preview#alg-0132) | 木・グラフ | 3 | ヒープからの最大値の取出し | Max-heap removeTop with sift-down; the existing alg-0052 covers min-heap insertion. Blank a selects the larger child. b is the heap after two calls. Includes a note on short-circuit evaluation of and. Uses the operation 'heapの末尾の要素を削除する'. |
| [alg-0133](http://localhost:3000/preview#alg-0133) | 木・グラフ | 3 | 式を表す2分木の値の計算 | Expression tree stored in sym/left/right arrays with node numbers out of order, so the solver has to rebuild the tree; no figure on purpose. Blank a is x − y vs y − x (the 7 − 4 example in the text settles it). b = 12. Distractors 6 and 84 come from evaluating left to right and ignoring the tree structure. |
| [alg-0134](http://localhost:3000/preview#alg-0134) | 木・グラフ | 3 | 試験日程の2日への振分け（グラフの塗り分け） | Bipartite check (2-coloring) using a BFS queue, framed as scheduling make-up exams over two days. Blank a is 3 − color[u] vs color[u] + 1; the text says days are 1 or 2, which rules out the latter. b is color = {1,1,2,2,2,1,2}. Only 4 options. A solver could also find b just by 2-coloring the graph without tracing the program. |
| [alg-0135](http://localhost:3000/preview#alg-0135) | 木・グラフ | 3 | 一方通行の通路でたどり着ける部屋（ワーシャルのアルゴリズム） | Transitive closure with a triple loop. Blank a is 'and' vs 'or'. b is the number of true cells = 19, counting the diagonal (the text says to count all 25 cells). Distractors: 14 (diagonal left out), 13 (paths of up to 2 passages only), 25 (or). Directed graph shown in an SVG with arrows. |
| [alg-0136](http://localhost:3000/preview#alg-0136) | 再帰 | 2 | 各桁の和を1桁になるまで求める再帰関数 | Digital root. The correct a, root(n ÷ 10 の商 + n mod 10), is not literally a digit sum, so the explanation adds the mod 9 argument for why it gives the same value. b = 4 calls for root(4795). Batch 02 also has recursion questions (0126-0128), so there is a small chance of overlap. The theme is close to numeric. |
| [alg-0137](http://localhost:3000/preview#alg-0137) | 文字列 | 2 | 「?」を含むパターンに一致する単語の数え上げ | Whole-word matching against a pattern containing '?'; different from the existing alg-0068 (substring search). Blank a is 'and' vs 'or' (choice cells are long). b = 4. Distractors: 5 (last character not compared), 6 (length check skipped), 0 (or). Batch 04 also has string questions, so a theme overlap is possible. |
| [alg-0138](http://localhost:3000/preview#alg-0138) | 文字列 | 2 | 区切り文字「_」で区切った名前の変換 | snake_case to camelCase. Single blank {{}} with a list answer group. The input includes a leading '_', '__', '_' before a digit, and a trailing '_' as edge cases. The trace table is long (19 rows, one per character). |

## batch-20261111-04（10問）

- [x] 確認して `npm run content:review -- batch-20261111-04` を実行した

| 問題ID | 分類 | 難易度 | テーマ | 作成役のメモ |
| --- | --- | --- | --- | --- |
| [alg-0139](http://localhost:3000/preview#alg-0139) | クラス | 2 | 新しいインスタンスを返すメソッドと自分を書き換えるメソッド | Point の shift（自分を書き換える）と shifted（新しいインスタンスを返す）の違い、それに q ← p で参照が共有されることを問う。出力の並びを選ぶ形式は既存の alg-0044（インスタンスの参照）と同じだが、問うしくみは別。誤りの選択肢は、値渡しと誤解した場合、shifted が自分を書き換えると誤解した場合、q が r と同じインスタンスを指すと誤解した場合、最後の文を実行し忘れた場合の値。 |
| [alg-0140](http://localhost:3000/preview#alg-0140) | クラス | 2 | あふれた水を次の水槽へ流すクラス | b.pour(a.pour(...)) のように、メソッドの戻り値をそのまま別のメソッドの引数に渡す。誤りの選択肢 0・2・6・16 は、毎回排水すると読んだ場合、最後の1回を数え忘れた場合、奇数回目に排水すると読んだ場合、a からあふれた量も足した場合の値で、work の Python で確かめた。 |
| [alg-0141](http://localhost:3000/preview#alg-0141) | クラス | 3 | 二段階の在庫の引当て（同じ商品を参照する注文） | 配列型の宣言を「Orderの配列」と書いた（「Order型の配列」とはしていない）。既存問題にクラスの配列の書き方の前例がないため、表記の揃え方を開発者に見てほしい。選択肢は4つ。 |
| [alg-0142](http://localhost:3000/preview#alg-0142) | クラス | 3 | 上位の承認者へ回していく承認経路 | 手続の途中で抜ける return を使わず、「繰返し処理を終了する」で while を抜ける形にした。条件「p.absent が false と等しい and amount ≦ p.limit」は、左右どちらを先に評価しても実行時エラーにならない。boss のつながりをたどる処理だが、題材は承認経路で、list の分類とは重ならないようにした。 |
| [alg-0143](http://localhost:3000/preview#alg-0143) | クラス | 3 | 値が変わったときだけ登録先に知らせるセンサ | 選択肢ア（2，3）には、誤り方が2通りある（2回登録した a2 に1回しか知らせないと考えた場合と、level と等しい値では警報を出さないと考えた場合）。choiceNotes には両方を書いた。 |
| [alg-0144](http://localhost:3000/preview#alg-0144) | クラス | 3 | 二重扉の状態遷移（一方が開いている間は他方を開けない） | main の cmd 配列の初期化は1行が長いため、code の中で2行に折り返した。IPA の形式でこの折り返しが許されるかは要確認。unlock を呼ぶ else の分岐は、今回の操作の並びでは通らない。 |
| [alg-0145](http://localhost:3000/preview#alg-0145) | クラス | 3 | インスタンスの浅いコピーと深いコピー | 誤りの選択肢4つは、浅いコピーを深いコピーと誤解した場合、配列そのものを共有すると誤解した場合、深いコピーを浅いコピーと誤解した場合、参照の代入を値のコピーと誤解した場合に、それぞれ対応する。4通りとも work の Python で再現して確かめた。 |
| [alg-0146](http://localhost:3000/preview#alg-0146) | 文字列 | 2 | 後退の記号を含む入力の処理 | エ（w > 1、"ace"）は、a の誤りと b の出力が食い違わない組合せ。a は問題文の仕様（いくつかのテスト入力で確かめた）で決まるので、答えは1つに決まる。オの w ≧ 0 は t[0] に入れようとして範囲外のエラーになる。配列の宣言には IPA の書き方「{n個の未定義の値}」を使った。 |
| [alg-0147](http://localhost:3000/preview#alg-0147) | 文字列 | 3 | 文字列の最小の周期 | 比較を数える if 文の位置を示すため、コードに「/*** α ***/」の目印を付けた。誤りのエ（i − 1）とオ（p）は、たまたま比較の回数が同じ7回になる（a の値が違うので選択肢としては別）。比較の回数を数えさせる点は既存の alg-0068（力まかせ法）と似ているが、題材は別。 |
| [alg-0148](http://localhost:3000/preview#alg-0148) | 文字列 | 3 | ピリオドで区切ったバージョン番号の比較 | and が短絡評価（左だけで結果が決まれば右を評価しない）かどうかに頼らないよう、内側の繰返しは「繰返し処理を終了する」で抜ける形にし、注記で意味を説明した。オの候補（or、1）は誤りとしての根拠が弱いため外し、選択肢は4つにした。 |

## batch-20261111-05（10問）

- [x] 確認して `npm run content:review -- batch-20261111-05` を実行した

| 問題ID | 分類 | 難易度 | テーマ | 作成役のメモ |
| --- | --- | --- | --- | --- |
| [alg-0149](http://localhost:3000/preview#alg-0149) | 探索 | 2 | ジャンプ探索（区間ごとに飛ばして探す探索） | while の条件の and は hi ≦ n が常に成り立つので、短絡評価の有無で結果は変わらない（注記なし）。a の ≦ が誤りであることは「data[hi] が target と等しいときに飛ばす」ことで決まる。例（target＝17）は解説に書いた。 |
| [alg-0150](http://localhost:3000/preview#alg-0150) | 探索 | 2 | 行と列が昇順に並んだ表の探索（右上から始める探索） | 移動の向き（大きければ左・小さければ下）は問題文に書かず、受験者に推論させる。オ（8）は「1多く数えた」という弱めの誤答。 |
| [alg-0151](http://localhost:3000/preview#alg-0151) | 探索 | 3 | チェイン法のハッシュ表（配列で表したリストへの先頭挿入と探索） | 既存の alg-0015（線形探査法）とは別の方式。オは b の値が正解と同じ 5 だが、a が nxt[used] ← 0 なので誤り（その場合の cmp は 2）。 |
| [alg-0152](http://localhost:3000/preview#alg-0152) | 探索 | 3 | 二分探索による最小の積載量の決定 | 答えの二分探索。hi ← mid − 1 では 13 を返し（誤り）、lo ← mid では繰返しが終わらないことを Python で確かめた。正しい戻り値は 14。 |
| [alg-0153](http://localhost:3000/preview#alg-0153) | 探索 | 3 | ずらした整列済み配列の二分探索 | 関数は1つだが、条件分岐が入れ子になっているので難易度3とした。トレースは3行と短い。8通りのずらし方すべての配列で、全 target について a の候補を Python で確かめた。 |
| [alg-0154](http://localhost:3000/preview#alg-0154) | 探索 | 3 | 指数探索（範囲を倍々に広げてから二分探索） | 名前のない空欄 {{}} が1つの、出力の並びを選ぶ問題（list）。誤りの選択肢は、範囲を prev から始める・1 から始める・mid の切上げ・要素数で切り詰めない、の4つの誤り方から作り、それぞれの出力を Python で確かめた。 |
| [alg-0155](http://localhost:3000/preview#alg-0155) | スタック・キュー | 2 | スタックを使ったスパン（さかのぼって連続する日数）の計算 | and の短絡評価に頼るので、問題文に「左側が偽なら右側を評価しない」という注記を付けた（既存の alg-0052 も短絡評価に頼っているが、注記はない）。≦ と < の違いが出るように、同じ価格（28）を2日続けた。 |
| [alg-0156](http://localhost:3000/preview#alg-0156) | スタック・キュー | 3 | スタックを使った中置記法から後置記法への変換 | 文字列の連結 out + x は問題文で定義した。演算子は ASCII の - を使う。≦ の選択肢は ')' を読んだときに空のスタックを参照して実行時エラーになる。and の注記付き。 |
| [alg-0157](http://localhost:3000/preview#alg-0157) | スタック・キュー | 3 | 両端キューを使った区間の最大値（スライディングウィンドウ） | 両端キューは配列 dq と head・tail で表す。アは出力が正解と同じだが、a が < なので誤り（< の場合の出力はオ）。and の注記付き。 |
| [alg-0158](http://localhost:3000/preview#alg-0158) | スタック・キュー | 3 | キューを使ったラウンドロビン方式の処理の終了時刻 | 関数は1つでキューを操作するだけなので、難易度3としては軽めかもしれない（トレースは10行）。オは戻り値が正解と同じだが、a が q なので誤り。1単位時間ずつ数える別の方法でも Python で確かめた。 |

## batch-20261111-06（10問）

- [x] 確認して `npm run content:review -- batch-20261111-06` を実行した

| 問題ID | 分類 | 難易度 | テーマ | 作成役のメモ |
| --- | --- | --- | --- | --- |
| [alg-0159](http://localhost:3000/preview#alg-0159) | スタック・キュー | 2 | 二つのスタックによる取消しとやり直し | 空欄aは仕様の文（新しい加算をすると，取り消した操作はやり直せなくなる）から redoStack ← {} に決まり，bは戻り値（3）。誤りのアは i=1 で空の redoStack から削除しようとしてエラーになる。空のスタックに IPA 形式の「{}」（コメント付き）を使っている。操作の種類は表1にした（ul は本文では使えないため）。 |
| [alg-0160](http://localhost:3000/preview#alg-0160) | スタック・キュー | 2 | ラウンドロビン方式によるタスクの処理 | need は引数の配列を直接書き換える。{n個の 0} と「queue の先頭の要素を削除する」（後ろの要素は前に詰めると注記）を使っている。need=q のタスク4が1回で終わる境界が引っかけ。 |
| [sec-0028](http://localhost:3000/preview#sec-0028) | 暗号 | 2 | 署名と暗号化を組み合わせた契約書の送付 | ハイブリッド暗号方式と署名で使う鍵 a〜d の組合せ。定番の論点だが，手順の流れは独自に作った。 |
| [sec-0029](http://localhost:3000/preview#sec-0029) | 暗号 | 2 | パスワードのハッシュ値とソルト | H は単射で一方向と明記し，答えが1つに決まるようにした。ハッシュ値は先頭と末尾の4文字だけを示し，一致・不一致の扱いは注記に書いた。m06 と m08 はソルトが重複している（不具合を想定）。 |
| [sec-0030](http://localhost:3000/preview#sec-0030) | 暗号 | 2 | サーバ証明書の定期点検 | ワイルドカードは1ラベルだけに一致すること，31日後の境界（2027-01-01）は規則の中で定義した。example.jp はドキュメント用のドメインを使った。 |
| [sec-0031](http://localhost:3000/preview#sec-0031) | 暗号 | 3 | バックアップの暗号鍵の再ラップと鍵の削除 | エンベロープ暗号化。B1 は 10/31 に v9 で再ラップされたが，12/5 の臨時再ラップは「取得時の版」で対象を選んだため漏れ，v9 の削除で失われる。読み取りの負荷はやや高い。 |
| [sec-0032](http://localhost:3000/preview#sec-0032) | 暗号 | 3 | 電子署名付き請求書の受付とタイムスタンプ | 署名時刻（タイムスタンプがあればその時刻，なければ受け取った時刻）と有効期間・失効の「無効となった日時」を照らし合わせる。判定は全て受付規則の中で定義した。 |
| [sec-0033](http://localhost:3000/preview#sec-0033) | ネットワーク | 2 | 無線LANアクセスポイントの設定の点検 | WPA2/WPA3 と 802.1X は規格の名前として使っている（製品名ではない）。判定は図1の規則だけで決まる。batch-07 の network（sec-0036・0037）と題材が重なっていないか確認が必要。 |
| [sec-0034](http://localhost:3000/preview#sec-0034) | ネットワーク | 2 | 工場の制御ネットワークを守るパケットフィルタリング | 先頭一致のルールで，項番4は項番3に隠れて一度も使われない。(五)は応答ではなく新しい通信。選択肢は5個。ファイアウォールはありがちな題材なので，batch-07 と重なっていないか確認が必要。 |
| [sec-0035](http://localhost:3000/preview#sec-0035) | ネットワーク | 3 | 送信元のIPアドレスによるメールの送信ドメインの確認 | SPF を「確認機能」として簡単にして，問題文の中で定義した（SPF の名前は解説の aim でだけ出している）。/28・/26 の範囲の計算と，転送されたメールが不合格になる点を問う。IP アドレスとドメインはドキュメント用（203.0.113.0/24 など，.example）。 |

## batch-20261111-07（5問）

- [x] 確認して `npm run content:review -- batch-20261111-07` を実行した

| 問題ID | 分類 | 難易度 | テーマ | 作成役のメモ |
| --- | --- | --- | --- | --- |
| [sec-0036](http://localhost:3000/preview#sec-0036) | ネットワーク | 2 | TLSの終端と通信が暗号化される区間 | The load balancer ends TLS, so the password is readable on the LB–Web segment. The old login screen puts the password in the URL query string, and that URL is written to the plain-text log, so the log segment is readable too. The DB segment carries only the hash, so it is a distractor. The problem text states that the query string is encrypted on TLS segments, so the answer does not depend on outside knowledge. |
| [sec-0037](http://localhost:3000/preview#sec-0037) | ネットワーク | 3 | VLAN間のアクセス制御とワームの感染範囲 | The question asks how far infection spreads through the inter-VLAN ACL rules, which work in one direction only. The path is PC-A→PC-C and SV-F (rule 1), then SV-F→PC-D (rule 3), then PC-D→PC-H and PC-J (rule 4). Distractors cover wrong rule direction (rule 2 to PC-K), the wrong port (rule 5 is TCP/3389), missing spread inside a VLAN, and missing the multi-hop spread. The problem says there are no devices besides those in Table 2, so the answer is fixed. |
| [sec-0038](http://localhost:3000/preview#sec-0038) | 脅威と対策 | 2 | フィッシングメールのURLのホスト名の確かめ方 | The procedure for finding the host name, including the @ case and the trailing-dot check, is defined in Figure 1, so the answer comes only from the problem text. All domain names use the .example reserved domain. Because Figure 1 spells out the @ rule, solving it mostly means applying the rule correctly. |
| [sec-0039](http://localhost:3000/preview#sec-0039) | 脅威と対策 | 3 | アカウントロックとIPアドレスの拒否で防げる不正ログイン | Five attacks are judged against two counters: one per member ID (5 consecutive failures) and one per IP address (10 failures a day). Attack (二) succeeds on the 7th try, before the IP block starts. Attack (三) is spread out enough to stay under both limits. To keep the answer to one reading, the problem states that each attack starts from a fresh state, that the member does not log in during the attack, and that all 200 IDs in (四) are different. |
| [sec-0040](http://localhost:3000/preview#sec-0040) | インシデント | 2 | 漏えいしたAPIキーの不正利用による影響範囲の特定 | The four conditions in Figure 1 (time period, sender other than Company B, the customer-information lookup API, and a successful result) are applied to the access log. Row (五) comes from 198.51.100.12, which looks like Company B's addresses but is not one of them. Row (三) is a reservation registration, so it does not match the lookup condition. Row (六) comes after the key was disabled and was rejected. |

## 既存135問の分類とトレース表（抜き取りの候補）

| 問題ID | 見るところ |
| --- | --- |
| [alg-0012](http://localhost:3000/preview#alg-0012) | 再帰の呼出しを省いたトレース表（p が 0 の呼出しを省いたことを caption に書いた） |
| [alg-0021](http://localhost:3000/preview#alg-0021) | 繰返しのない問題に、例の値ごとの表を付けた。分類は basic |
| [alg-0023](http://localhost:3000/preview#alg-0023) | 例の呼び出しがないので、作成役が例を作ってトレースした |
| [alg-0091](http://localhost:3000/preview#alg-0091) | 難易度を 2→3 に変えた問題 |
| [sec-0012](http://localhost:3000/preview#sec-0012) | セキュリティの分類の例 |

