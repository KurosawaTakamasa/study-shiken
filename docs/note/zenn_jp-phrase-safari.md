# Zenn 記事：iPhone の Safari で日本語を文節で折り返す（BudouX と ZWSP で word-break: auto-phrase を補う）

- 作成日：2026-11-30
- 状態：下書き（未投稿）
- 出す先：Zenn（技術記事 tech）
- 書き手の表記：肩書き「専門学校で情報処理技術者試験の授業を担当する教員」だけ（名前は出さない）
- 材料にしたファイル：packages/ui/src/jp-wrap.css・packages/ui/src/JpPhrase.tsx・packages/ui/src/jp-phrase.ts・packages/ui/src/jp-phrase.test.ts・docs/spec/10-multi-exam.md 9-16・docs/progress.md（2026-11-29 夜〜11-30）・コミット bac3880・e6607bf
- 注意：数字（253 → 15、80 → 2）は docs/spec/10-multi-exam.md 9-16 の点検の記録から。点検に使ったスクリプトはリポジトリに残っていないので、記事の「数え方」のコードは考え方を示す簡略版（その旨を本文に書いた）

---

## 1. 想定読者・伝えたいこと

- **想定読者**：日本語のサイトを作っているフロントエンドのエンジニア。スマホ（特に iPhone）で見出しやボタンが「メニュ／ー」のように折れて困っている人。React・Next.js で DOM を後から触るときの注意を知りたい人。
- **伝えたいこと1つ**：**`word-break: auto-phrase` がない Safari でも、BudouX で文節の切れ目に ZWSP を入れ、`keep-all` と組み合わせれば補える。ただし「短い文字だけ」に絞るのが大事。**

## 2. タイトル案

1. iPhone の Safari でも日本語を文節で折り返す：word-break: auto-phrase を BudouX と ZWSP で補った話（第一候補）
2. 「メニュ／ー」をなくす：auto-phrase 非対応の Safari を BudouX で補い、語の途中の改行を 253 → 15 に
3. React の画面を壊さずに BudouX を後から当てる：nodeValue だけ変える・印は data 属性・コピー時は ZWSP を外す

## 3. Zenn の frontmatter 案

```yaml
---
title: "iPhone の Safari でも日本語を文節で折り返す：word-break: auto-phrase を BudouX と ZWSP で補った話"
emoji: "🍇"
type: "tech"
topics: ["css", "safari", "react", "nextjs", "budoux"]
published: false
---
```

---

## 4. 本文（ここから下を Zenn に貼る）

資格試験の無料の演習サイトを、個人開発で作っています。書き手は、専門学校で情報処理技術者試験の授業を担当する教員です。

ある日、iPhone で自分のサイトを見ていて、見出しやボタンが **「メニュ／ー」「模／試」「正解し／た）」** のように、言葉の途中で折り返されているのに気づきました。Chrome では `word-break: auto-phrase` を指定してあり、きれいに文節で折れていたのに、です。

原因は、**iPhone の Safari が `word-break: auto-phrase` に対応していない** ことでした。この記事は、それを Google の BudouX と ZWSP（幅のない空白）で補ったときの、やり方とハマりどころのまとめです。

:::message
**この記事の結論**

- Chrome・Edge は CSS の `word-break: auto-phrase` だけで文節で折り返せる。Safari は対応していないので、`CSS.supports()` で判定して、**対応していないときだけ** BudouX で文節の切れ目に ZWSP を入れ、`word-break: keep-all` にする。
- React が管理する画面を壊さないよう、**テキストノードの中身（`nodeValue`）だけを変え、要素は足さない**。印は `class` ではなく **`data-jp` 属性** にする。あとから変わった文字は `MutationObserver` と `requestAnimationFrame` で拾う。コピーしたときは ZWSP を取り除く。
- **長い文まで文節で折ると、行の右端がでこぼこになって、かえって読みにくい**。見出し・ボタンなどと、60文字以下のかたまりだけに絞った。
- iPhone と同じエンジン（Playwright の WebKit）で「語の途中の改行」を数えて確かめ、**253 → 15** に減った。
:::

## そもそも、なぜ語の途中で折れるのか

日本語は、ふつう **どの文字の間でも** 行を折り返してよいことになっています。英語のように「空白で区切る」決まりがないからです。PC の広い画面では気になりませんが、スマホの狭い画面では、短い見出しやボタンの文字が1〜2文字だけ次の行に落ちて、とても読みにくくなります。iPhone で文字を大きくする設定にしている人は、1行に入る文字が減るので、なおさらです。

これを直すのが `word-break: auto-phrase` です。**文節**（「試験の」「結果と」のような、意味のまとまり）の切れ目でだけ折り返すよう、ブラウザが判断してくれます。

```css
h1, button { word-break: auto-phrase; }
```

ただし、これに対応しているのは Chrome・Edge（Chromium 系）だけです。Safari は、この指定を読み飛ばします。読み飛ばすだけなので壊れはしませんが、iPhone の利用者には効いていませんでした。

| ブラウザ | `word-break: auto-phrase` | この記事でしたこと |
| --- | --- | --- |
| Chrome・Edge（Android も） | 対応 | CSS だけ |
| iPhone の Safari | 非対応 | BudouX で ZWSP を入れ、`keep-all` にする |
| PC の幅（640px 以上） | — | 何もしない（見た目を変えない） |

## 考え方：ZWSP ＋ keep-all ＝ 文節で折り返す

Safari で同じことをするために、2つを組み合わせます。

1. **文節の切れ目に ZWSP（U+200B ゼロ幅スペース）を入れる**。目には見えませんが、ブラウザにとっては「ここで折り返してよい」という印です。
2. **その部分を `word-break: keep-all` にする**。`keep-all` は、日本語の文字の間でも折り返さず、空白などの位置でだけ折り返す指定です。

こうすると、折り返せる場所が「ZWSP の位置＝文節の切れ目」だけになります。

文節の切れ目を見つけるのは、Google の **BudouX**（ブドウエックス）です。Chrome の `auto-phrase` と同じ考えで作られた、小さな機械学習のモデルで、辞書を持たないので軽いのが特長です。`budoux@0.10.3` を使いました。

切れ目を入れる関数は、画面に触らない「純粋な関数」にして、テストしやすくしました。

```ts
export const ZWSP = "​";

/** なかぐろ・縦線・斜線のあとでも折り返してよい */
const BREAK_AFTER = /([・｜／])(?!​|$)/g;
/** ひらがな・カタカナ・漢字が入っているか */
const JAPANESE = /[぀-ヿ㐀-鿿]/;

export function insertPhraseBreaks(text: string, parse: (s: string) => string[]): string {
  const plain = text.replaceAll(ZWSP, "");
  if (plain.length < 2 || !JAPANESE.test(plain)) return text;
  return parse(plain).join(ZWSP).replace(BREAK_AFTER, "$1" + ZWSP);
}
```

ポイントは3つです。

- **いったん ZWSP を取り除いてから入れ直す**。何度呼んでも結果が同じ（ZWSP が増えない）ので、後で出てくる「画面が変わったら入れ直す」処理を安心して何度でも呼べます。
- **なかぐろ（・）のあとにも ZWSP を足す**。BudouX は「スタック・キュー・連結リスト」のような、なかぐろでつないだ言葉を1つの文節にまとめます。そのままだと長すぎて1行に入らず、結局その中で折れてしまったからです。
- **BudouX の `parse` を引数で受け取る**。テストでは本物の BudouX を渡して、実際に折れていた文を確かめています。

```ts
it("言葉の途中には印を入れない", () => {
  const out = show(insertPhraseBreaks("出し方：おすすめ順（未解答 → 間違えた → 正解した）", parse));
  expect(out).toContain("間違えた");
  expect(out).toContain("正解した");
});
```

（`show` は ZWSP を `|` に置きかえて、目で見て分かるようにする小さな関数です。）

## Safari だけで動かす：CSS.supports で判定する

ZWSP を入れる処理は、`auto-phrase` に対応していないブラウザだけで動かします。判定には `CSS.supports()` を使います。ユーザーエージェントの文字列で「Safari かどうか」を見るより、**「その機能があるかどうか」を直接聞くほうが確実** です。いずれ Safari が対応すれば、何も変えなくても補う処理が自然に止まります。

```tsx
useEffect(() => {
  // Chrome など、CSS だけで文節の折り返しができるブラウザでは何もしない
  if (typeof CSS !== "undefined" && CSS.supports("word-break", "auto-phrase")) return;
  // PC の幅でも何もしない
  if (!window.matchMedia("(width < 40rem)").matches) return;
  // ……ここから先で BudouX を読み込む
}, []);
```

BudouX は `await import("budoux")` で、**この判定を通ったときに初めて読み込みます**。Chrome や PC の利用者には、BudouX のファイルが一切届きません。

この部品（`JpPhrase`）は画面に何も出さず、各アプリの `layout.tsx` に1つ置くだけです。同じリポジトリの5つのアプリで共通に使っています。

## React の画面を壊さないための決まり

ここがいちばん気をつけたところです。Next.js（React）の画面は、React が DOM を管理しています。そこへ後から別の処理が手を入れると、React と食い違って壊れることがあります。そこで、次の決まりにしました。

### 1. 要素は足さず、テキストノードの中身だけを変える

文節ごとに `<span>` で包む方法もありますが、それだと React が「知らない要素」を見つけて、次に画面を書き直すときにエラーになったり、表示が二重になったりするおそれがあります。

ZWSP なら、**テキストノードの文字（`nodeValue`／`data`）を書きかえるだけ** で済みます。要素の数も形も変わりません。

```ts
const next = insertPhraseBreaks(t.data, parse);
if (next !== t.data) t.data = next;
```

React があとでその文字を書きかえたときは、ZWSP が消えるだけです（壊れはしません）。消えた分は、後で書く監視の処理で入れ直します。

### 2. 印は class ではなく data-jp にする

`keep-all` を効かせる場所の印は、`class` ではなく **`data-jp` 属性** にしました。React は `className` を自分で管理しているので、再描画のときに `class` を丸ごと書き直します。後から足したクラスは、そこで消えてしまいます。一方、React は **自分が書いていない属性には触らない** ので、`data-jp` なら残ります。

CSS は、`<html>` に付けた印（`jp-phrase-polyfill`）と `data-jp` の両方があるところだけに効かせます。

```css
@layer base {
  @media (width < 40rem) {
    :where(html.jp-phrase-polyfill [data-jp]) {
      word-break: keep-all;
      overflow-wrap: anywhere;
    }
  }
}
```

`<html>` の印は、JavaScript が ZWSP を入れ終えてから付けます。JavaScript が動かなかったときは `keep-all` にならないので、**今までどおりの折り返しのまま（悪くはならない）** です。ZWSP がないのに `keep-all` だけ効くと、日本語がまったく折り返せず、横にはみ出してしまうからです。

`@layer base` と `:where()`（詳細度が 0 になる）で書いているのは、各画面の Tailwind のクラス（`truncate` や `whitespace-nowrap` など）が、いつもこちらより優先されるようにするためです。

### 3. hydration が終わってから始める

React がサーバーで作った HTML に、ブラウザ側の動きをつなぐ処理（hydration）の前に文字を変えると、「サーバーの HTML と違う」というエラーになります。そこで、ページの `load` を待ってから、さらに `setTimeout(…, 0)` で1回あとに回して始めています。

### 4. あとから変わった文字は MutationObserver で拾う

ページの移動や問題の切り替えで、文字はあとから何度も変わります。これは `MutationObserver`（DOM の変化を知らせてくれるブラウザのしくみ）で拾います。

```ts
let pending: Node[] = [];
observer = new MutationObserver((records) => {
  for (const r of records) {
    if (r.type === "characterData") pending.push(r.target);
    else r.addedNodes.forEach((n) => pending.push(n));
  }
  if (pending.length === 0) return;
  requestAnimationFrame(() => {
    const list = pending;
    pending = [];
    for (const n of list) if (n.isConnected) fixAll(n);
  });
});
observer.observe(document.body, { childList: true, subtree: true, characterData: true });
```

変化のたびにすぐ処理せず、**`requestAnimationFrame` で次の描画の前まで待って、まとめて1回で処理** します。React は1回の更新で多くのノードを書きかえるので、1つずつ処理するとむだが多いからです。`isConnected` で、待っているあいだに画面から外れたノードは飛ばします。

もう1つの落とし穴は、**自分で ZWSP を入れたことにも、監視が反応する** ことです（`characterData` の変化になるため）。そのままだと処理が延々と続くので、「自分が入れたあとの文字」を `WeakMap` に覚えておき、同じ文字なら飛ばすようにしました。

```ts
const done = new WeakMap<Text, string>();
// fix の最初で
if (done.get(t) === t.data) return;
```

`WeakMap` にしたのは、画面から消えたテキストノードを、覚えている側が手放さずにメモリに残してしまわないようにするためです。

### 5. コピーしたときは ZWSP を取り除く

ZWSP は見えませんが、文字としては存在します。問題文の一部をコピーしてメモ帳や検索窓に貼ると、見えない文字が混ざって、検索で見つからないといったことが起きます。そこで `copy` イベントで、選んだ文字から ZWSP を外してからクリップボードに入れます。

```ts
const onCopy = (e: ClipboardEvent) => {
  const s = window.getSelection()?.toString() ?? "";
  if (!s.includes(ZWSP) || !e.clipboardData) return;
  e.clipboardData.setData("text/plain", s.replaceAll(ZWSP, ""));
  e.preventDefault();
};
```

入力欄・`pre`・`code`・問題の選択肢など（クラス `jp-text`）は、はじめから触らないようにしています。プログラムのコードに見えない文字が入ると、それこそ困るからです。

## 失敗：長い文まで文節で折ったら、右端がでこぼこになった

最初は、ページのすべての文字に ZWSP を入れていました。見出しやボタンはきれいになりましたが、**問題文や解説のような長い文が、かえって読みにくくなりました**。

文節で折ると、1行に入りきらない文節は丸ごと次の行に送られます。スマホの1行は15〜20文字ほどしかないので、「〜の動き方を、」のような長めの文節が送られるたびに、前の行の右側が大きく空きます。結果として、**行の右端が大きくでこぼこ** になりました。新聞や本の日本語が、どの文字の間でも折り返して右端をそろえているのには、ちゃんと理由があったわけです。

そこで、文節で折るのは **短い文字だけ** にしました。

- 見出し・ボタン・リンク・項目名など（`h1`〜`h6`・`summary`・`button`・`a`・`label`・`dt`・`th`・タブ）は、長さに関係なくいつも
- それ以外は、文字が入っているかたまり（段落など）の文字数が **60文字以下** のときだけ（スマホで4行くらいまで）

```ts
const ALWAYS = "h1,h2,h3,h4,h5,h6,summary,legend,button,a,label,dt,th,[role=tab]";
const SHORT_LIMIT = 60;

const block = blockOf(el); // span や strong の外側の、行を作る要素までさかのぼる
const short =
  !!el.closest(ALWAYS) ||
  (block.textContent ?? "").replaceAll(ZWSP, "").length <= SHORT_LIMIT;
if (!short) return;
```

`blockOf` は、`getComputedStyle` で `display` が `inline` で始まる要素（`<span>` や `<strong>`）を飛ばして、外側の「行を作る要素」までさかのぼる小さな関数です。太字が混ざった段落でも、段落全体の長さで判断できます。

長い文は、ふつうの日本語の折り返しのままです。そのかわり、**最後の行に1〜2文字だけ落ちる** のは CSS の `text-wrap: pretty` で防ぎ、見出しは `text-wrap: balance` で各行の長さをそろえます。この2つは Safari も対応しています。

```css
:where(h1, h2, h3, h4, h5, h6, summary, legend) { text-wrap: balance; }
:where(p, li, dd, td, figcaption, blockquote) { text-wrap: pretty; }
```

Chrome 側も同じ考えに合わせ、`auto-phrase` を `body` 全体ではなく、見出し・ボタンなどの短い文字の要素だけに付けるようにしました。

## もう1つの落とし穴：overflow-wrap の anywhere と break-word

文節で折るようにすると、**1つの文節が1行に入りきらない** ことがあります。そのときだけは文節の中で折ってよい、と指定するのが `overflow-wrap` です。値には `break-word` と `anywhere` があり、ふだんの見た目はほぼ同じですが、**「その要素をどこまで狭くできるか」（最小の幅）の計算** が違います。

| | 長い文節を折る | 最小の幅の計算 | 困ったこと |
| --- | --- | --- | --- |
| `break-word` | 折る | 折らないものとして計算（いちばん長い文節の幅） | 表やカードが、いちばん長い文節より狭くなれず、画面の横にはみ出した |
| `anywhere` | 折る | 折れるものとして計算（1文字の幅まで） | 表の列が1文字の幅まで縮められ、「回数」が「回／数」に折れた |

ほとんどの場所は `anywhere` にしました。表やカードの幅が文節の長さに縛られず、スマホで横にはみ出さなくなります。

ただし **表の見出し（`th`）だけは `break-word`** にしました。表は、列の幅を「中身をどこまで狭くできるか」から決めます。`anywhere` だと見出しが1文字の幅まで縮められる扱いになり、ほかの列に幅を取られて、「回数」のような2文字の見出しまで「回／数」と折れてしまいました。見出しはもともと短いので、文節の長さで列の幅を取っても、はみ出すことはまずありません。

```css
:where(html.jp-phrase-polyfill th[data-jp]) {
  overflow-wrap: break-word;
}
```

## 確かめ方：WebKit で「語の途中の改行」を数える

iPhone を手に持って1ページずつ眺めるだけでは、直ったのか、どこが残っているのかが分かりません。そこで、**Playwright の WebKit**（iPhone の Safari と同じエンジン）でページを開き、「語の途中で折れている場所」を数えました。

幅は 320px・375px（文字を 120% に拡大）・390px の3通りです。

数え方の考え方は次のとおりです（実際に使ったものを簡単にした例です）。

1. 画面の各テキストノードについて、1文字ずつ `Range` を作り、`getClientRects()` で文字の位置を取る。前の文字より下に移っていたら、そこが改行の位置。
2. 同じ文字を `Intl.Segmenter`（ブラウザに入っている、文を単語に分ける機能）で単語に分ける。
3. 改行の位置が **単語の切れ目ではなく、単語の中** にあれば「語の途中の改行」として数える。

```ts
// 考え方を示す簡略版（ページの中で動かす）
const seg = new Intl.Segmenter("ja", { granularity: "word" });

function midWordBreaks(t: Text): number {
  const text = t.data.replaceAll("​", "");
  // 単語の切れ目の位置（ZWSP を除いた文字の番号）
  const bounds = new Set([...seg.segment(text)].map((s) => s.index));
  let count = 0;
  let prevTop: number | null = null;
  let plainIndex = 0;
  for (let i = 0; i < t.data.length; i++) {
    if (t.data[i] === "​") continue;
    const r = document.createRange();
    r.setStart(t, i);
    r.setEnd(t, i + 1);
    const top = r.getClientRects()[0]?.top;
    if (top !== undefined && prevTop !== null && top > prevTop + 1 && !bounds.has(plainIndex)) count++;
    if (top !== undefined) prevTop = top;
    plainIndex++;
  }
  return count;
}
```

`Intl.Segmenter` の単語の分け方は BudouX の文節とは別のものなので、**「BudouX が自分の答えを自分で採点する」ことにならない** のもよいところです。

結果は、AWS AI プラクティショナーの演習アプリの短い文字で、

- **語の途中の改行：253 → 15**
- **最後の行が短い（1〜2文字だけ）：80 → 2**

になりました。5つのアプリとも、画面の横へのはみ出しはありませんでした。残った15か所は、「〜に／関する」のような助詞のあとの切れ目（読むうえでは自然なもの）と、どうしても1行に入らない長い複合語です。

なお、Playwright のふだんの通し確認は Chromium で動かしているので、`CSS.supports` の判定で補う処理は動かず、影響しません。

## おわりに

- `word-break: auto-phrase` に対応していない Safari は、**BudouX で文節の切れ目に ZWSP を入れ、`keep-all` にする** と補えます。判定は `CSS.supports()` で、対応しているブラウザには BudouX を読み込ませません。
- React の画面に後から手を入れるときは、**要素を足さず `nodeValue` だけを変える・印は `data-*` 属性にする・hydration のあとに始める・`MutationObserver` で入れ直す・コピー時に見えない文字を外す**、の5つが効きました。
- **文節で折るのは短い文字だけ**。長い文まで文節で折ると右端がでこぼこになるので、長い文はふつうの折り返し＋`text-wrap: pretty` にしました。
- 見た目の直しも、**iPhone と同じエンジンで数えて** 確かめると、直ったかどうかと、残りがどんなものかがはっきりします。

いつか Safari が `auto-phrase` に対応したら、この補う処理は `CSS.supports` の判定で自然に止まります。それまでのつなぎとして、参考になればうれしいです。

## 作ったサイト

この折り返しは、資格試験の無料の演習サイト「[スタディしけん](https://study-shiken.com)」の全アプリに入っています。スマホで見出しやボタンがどう折り返されるか、iPhone で見てみてください。

- [基本情報技術者試験 科目B の演習](https://fe.study-shiken.com)：本番の CBT に近い画面で、模擬試験や分野別の練習ができます。
- [AWS 認定 AI プラクティショナーの演習](https://aif.study-shiken.com)：模擬試験と分野別の練習、解いたあとに表や図で読める解説があります。

個人が運営しているサイトで、試験を実施する団体とは関係ありません。問題はすべてオリジナルです。
