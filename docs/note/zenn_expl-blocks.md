# Zenn 記事：解説を「部品の並び」で持ち、React で表・図を安全に描く／439問を AI エージェントで書き直して照合した

- 作成日：2026-11-29
- 状態：公開済み（2026-11-29。https://zenn.dev/akisawa_takashi/articles/c6e108b48eb8a8 ）
- 出す先：Zenn（技術記事 tech）
- 書き手の表記：肩書き「専門学校の教員（個人開発）」だけ（名前は出さない）
- 材料にしたファイル：packages/aif-core/src/explanation.ts・packages/aif-core/src/grading.ts・apps/aif/src/components/ExplanationView.tsx・apps/aif/scripts/check-expl.ts・apps/fe/src/components/question/BlockView.tsx・apps/fe/scripts/lib/content-rules.ts
- 注意：サイトの問題の正解・解説は記事に写していない。記事の中の例（お茶・料理・生き物）は、記事用に作った架空のもの

---

## 1. 人気の記事の分析

近いテーマ（Next.js・React、生成 AI エージェントを使った開発、個人開発）の Zenn の記事を、いいねの多いもの・話題のものを中心に読んだ（2026-11-29 に読んだ。いいねの数は Zenn の API の liked_count の値）。

| 記事（題名と URL） | いいね | 冒頭 | 見出しの組み方 | 図・表・コード | 長さ | まとめ方 |
| --- | --- | --- | --- | --- | --- | --- |
| Claude Code を5〜8個並べても迷わないように、自分用のダッシュボードをバイブコーディングで作った https://zenn.dev/echolimitless/articles/a3ff76a9f98f1c | 106 | 困りごと → 作ったもの → 「メモ帳は要らなくなった」と結果を先に書く | 「〜が分からない」という困りごとを見出しにして、1つずつ解決を書く（h2 が12） | 画像10・表1・コード0・注記2 | 約6,000字 | 「快適になったこと」で振り返り、続きへ誘う |
| 作業を止めずに進めるClaude Codeの/btw・/fork・/rewindなどの使い分け https://zenn.dev/sato222/articles/b0ccca979da06b | 51 | 「似た名前で迷う」という悩みから入り、何がまとまっているかを示す | コマンドごとに h2、途中で「違いの表」 | コード8・表1・Tips 枠4 | 約4,000字 | 「場面 → 使うもの」の箇条書きと、最初に覚えるものの勧め |
| Claude Code の /ship を図解する https://zenn.dev/aki1990/articles/claude-code-ship | 41 | 新機能の紹介 → 自分の流れと比べる、と目的を示す | 「ひと言でいうと」→「何が新しいのか」→細部→「やらないこと」→「自分の流れと比べた」 | 図11・表1・コード0 | 約6,500字 | 「おわりに」で要点を3つに |
| モデルの性能が出ないのは AI ゲートウェイのせいかもしれない https://zenn.dev/ktakiguchi/articles/7e29a9acf06557 | 33 | TL;DR で要点3つを箇条書き | 番号付きの h2（前提 → 起きること4つ → 切り分けのコツ） | 図7・コード3 | 約8,000字 | 「おわりに」で主張を1文にして締める |
| Claude Code のセキュリティ、2026年11月時点のベストプラクティス（サンドボックス・権限・MCP） https://zenn.dev/first/articles/27e14ff6754044 | 20 | 太字の主張（結論）を冒頭に置く | 「2つの要素」と枠組みを先に示し、それぞれを h2 で | 図3・表3・コード1 | 約6,500字 | チェックリストで実践に戻す |

### 分かった共通点（この記事の形に使ったこと）

1. **題名は「何をしたか＋具体的な数・対象」**。「5〜8個」「/btw・/fork・/rewind」のように、読む前に中身の大きさが分かる。
2. **冒頭で結論・得られるものを先に書く**（TL;DR や太字の1文、「〜は要らなくなった」）。困りごとを1〜2文で示してから結論へ。
3. **見出しは「問い」や「困りごと」の形、または「ひと言でいうと → なぜ → どうやって → やらないこと」の順**。h2 中心で10前後、h3 は少なめ。
4. **比べる表が1つはある**。図やコードは「説明の代わり」に置き、長い説明文を減らしている。コードは短い断片を数か所。
5. **長さは 4,000〜8,000 字**。最後は「おわりに」で要点を3つ前後にまとめ、次の一歩（試し方・チェックリスト）で終える。

---

## 2. 題名案

1. 解説を HTML ではなく「部品の並び」で持つ：React で表と図を安全に描き、439問を AI エージェントで書き直した話（第一候補）
2. dangerouslySetInnerHTML を使わずに解説の表・流れ図・入れ子図を描く設計と、AI 同士の照合で79か所を直した進め方
3. 439問の解説を AI に書き直させ、別の AI に照合させたら79か所直った：「新しい事実を足さない」ための決まり

## 3. topics 案（最大5つ）

`react`, `typescript`, `nextjs`, `claudecode`, `個人開発`

## 4. emoji 案

🧱（第一候補）／ 🧩 ／ 📐

## 5. Zenn の frontmatter 案

```yaml
---
title: "解説を HTML ではなく「部品の並び」で持つ：React で表と図を安全に描き、439問を AI エージェントで書き直した話"
emoji: "🧱"
type: "tech"
topics: ["react", "typescript", "nextjs", "claudecode", "個人開発"]
published: false
---
```

---

## 6. 本文（ここから下を Zenn に貼る）

専門学校の教員をしながら、個人開発で資格試験の無料の演習サイト「[スタディしけん](https://study-shiken.com)」を作っています。そのうちの1つ、[AWS 認定 AI プラクティショナーの演習](https://aif.study-shiken.com)で、問題の解説を「長い1つの文章」から「見出し・箇条書き・表・図」で読める形に作り直しました。

この記事は、そのときの **データの持ち方の設計** と、**439問分の解説を AI エージェントに書き直させたときの進め方** の2つをまとめたものです。

:::message
**この記事の結論**

- 解説は HTML の文字列ではなく、**「部品（ブロック）」の JSON の並び**で持つ。表も図も「文字の並び」だけを持たせ、描くのは React の部品にまかせる。こうすると `dangerouslySetInnerHTML` が要らなくなる。
- 形の決まりは **型＋確認の関数（checkExpl）** の両方で守る。JSON は型が付かないので、関数で確かめてからでないと公開用のファイルを作らない。
- 書き直しは AI エージェントにまかせ、**別のエージェントに元の解説と照合させた**。決まりは「元にないことを足さない・あることを落とさない・正解の ◯ を正解のデータに合わせる」。439問を37組に分けて照合し、**79か所が直った**。
:::

## なぜ作り直したのか

もとの解説は、1問につき1つの長い文章でした。正しくはあっても、スマホで読むと「どこが答えの理由で、どこがほかの選択肢の説明なのか」が分かりにくい。AWS の試験では「似たサービスの違い」や「手順の順番」「大きな概念が小さな概念を含む関係」を問う問題が多く、本当は **表や図で見せたい** 内容がたくさんありました。

そこで、解説を次のような部品の並びで書けるようにしました。

## 解説を「部品の並び」で持つ

部品の種類は7つです。

| 部品 `t` | 意味 | 中身 |
| --- | --- | --- |
| `p` | ふつうの段落 | `text` |
| `h` | 小見出し | `text` |
| `point` | 覚えるポイント（色付きの枠） | `text` |
| `ul` | 箇条書き | `items` |
| `table` | 表 | `head`・`rows`・`caption?` |
| `flow` | 流れの図（矢印でつなぐ） | `steps`・`caption?` |
| `nest` | 入れ子の図（外側が内側を含む） | `items`・`caption?` |

TypeScript の型にすると、こうなります（実際のコードから抜き出したものです）。

```ts
/** 段落・小見出し・覚えるポイント（中身は文1つ） */
export type TextBlock = { t: "p" | "h" | "point"; text: string };
/** 箇条書き */
export type UlBlock = { t: "ul"; items: string[] };
/** 表。rows の1行の数は head の数とそろえる */
export type TableBlock = { t: "table"; head: string[]; rows: string[][]; caption?: string };
/** 流れの図（steps を左から右へ、スマホの幅では上から下へ、矢印でつなぐ） */
export type FlowBlock = { t: "flow"; steps: string[]; caption?: string };
/** 入れ子の図（items[0] がいちばん外側。後ろほど内側） */
export type NestBlock = { t: "nest"; items: string[]; caption?: string };

/** 解説の部品1つ */
export type ExplBlock = TextBlock | UlBlock | TableBlock | FlowBlock | NestBlock;
```

`t` で種類を見分ける **判別可能なユニオン型**（共通の項目の値で、どの型かを TypeScript が絞り込める型）にしています。

データは、たとえばこんな形になります（記事用に作った架空の例です）。

```json
{
  "expl": [
    { "t": "h", "text": "なぜ **緑茶** が正解か" },
    { "t": "p", "text": "緑茶は茶葉を **発酵させない** お茶です。" },
    { "t": "table", "head": ["お茶", "発酵"], "rows": [["緑茶", "させない"], ["紅茶", "させる"]] },
    { "t": "flow", "steps": ["摘む", "蒸す", "揉む", "乾かす"], "caption": "緑茶ができるまで" },
    { "t": "nest", "items": ["飲み物", "お茶", "緑茶"] },
    { "t": "point", "text": "**発酵させるかどうか** で分かれる、と覚えます。" }
  ]
}
```

文の中の飾りは `**太字**` の1種類だけにしました。できることを絞ると、描く側も、確かめる側も、書く側（AI を含む）も迷いません。

## 描く側：HTML を流し込まない

画面の部品（`ExplanationView`）は、並びを先頭から1つずつ、種類に合った要素にして並べるだけです。

```tsx
function Block({ block }: { block: ExplBlock }) {
  switch (block.t) {
    case "p":
      return (
        <p className="leading-relaxed">
          <Inline text={block.text} />
        </p>
      );
    case "ul":
      return (
        <ul className="list-disc space-y-1 pl-5">
          {block.items.map((item, i) => (
            <li key={i}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    // table・flow・nest なども同じように、種類ごとに要素を返す
  }
}
```

ポイントは、**文字はすべて `{text}` の形で React に書き出してもらう** ことです。React は `{}` の中の文字に `<` や `>` があっても、タグとしては解釈せず、ただの文字として表示します。HTML の文字列を流し込む `dangerouslySetInnerHTML` は、一度も使っていません。

### 太字も「文字列」ではなく「部分の並び」にする

`**太字**` を `<strong>` に置きかえた HTML の文字列を作ると、結局それを流し込むことになります。そこで、文を「ふつうの部分」と「太字の部分」の並びに分ける関数を用意しました。

```ts
export function splitBold(text: string): { text: string; bold: boolean }[] {
  // split に () 付きの正規表現を渡すと、区切りの部分も並びに残る。奇数番めが ** で囲まれた部分になる
  return text
    .split(/\*\*(.+?)\*\*/)
    .map((part, i) => ({ text: part, bold: i % 2 === 1 }))
    .filter((p) => p.text.length > 0);
}
```

`"答えは **B** です"` は `[{text:"答えは ",bold:false},{text:"B",bold:true},{text:" です",bold:false}]` になり、画面の部品が `bold` のところだけ `<strong>` で包みます。

### 図は SVG ではなく「枠と矢印」で描く

流れの図は、`<ol>` の中に四角い枠を並べ、あいだに矢印の文字を置いています。スマホの幅では縦（↓）、640px 以上では横（→）です。

```tsx
<ol className="flex flex-col items-stretch gap-1 sm:flex-row sm:items-center">
  {block.steps.map((step, i) => (
    <li key={i} className="flex flex-col items-center gap-1 sm:flex-1 sm:flex-row">
      <span className="w-full rounded-md border-2 px-2 py-2 text-center text-sm">
        <Inline text={step} />
      </span>
      {i < block.steps.length - 1 && (
        <span aria-hidden="true">
          <span className="sm:hidden">↓</span>
          <span className="hidden sm:inline">→</span>
        </span>
      )}
    </li>
  ))}
</ol>
```

矢印には `aria-hidden="true"` を付けて、読み上げソフトには読ませません。読み上げでは、枠の中の文字が手順の順にそのまま読まれます。

入れ子の図は、**自分自身を呼び出す（再帰）部品** で描きます。先頭の項目を今の枠の見出しにして、残りを内側の枠に渡します。

```tsx
function NestBox({ items, depth }: { items: string[]; depth: number }) {
  const [head, ...rest] = items;
  // Tailwind のクラスは、文字をつなげて作ると読み込まれないので、そのまま並べる
  const shades = ["bg-paper", "bg-bg", "bg-sel/10", "bg-sel/20", "bg-sel/30"];
  return (
    <div className={`rounded-md border-2 p-2 ${shades[depth] ?? shades[shades.length - 1]}`}>
      <p className="mb-1 font-bold">
        <Inline text={head} />
      </p>
      {rest.length > 0 && <NestBox items={rest} depth={depth + 1} />}
    </div>
  );
}
```

深いほど背景を濃くして、内側だと分かるようにしています。文字が長くても枠の中で折り返すので、SVG のように「座標を決めたらはみ出した」ということが起きません。

## SVG を流し込む方式と比べると

同じサイトの[基本情報技術者試験 科目B の演習](https://fe.study-shiken.com)では、問題の図を **SVG の文字列** で持ち、`dangerouslySetInnerHTML` で流し込んでいます。科目B の図は形がさまざまで、「流れ」「入れ子」の2つでは表せないからです。

その代わり、流し込む前に **形式チェックで危ない書き方を止める** ようにしています。

```ts
// SVG の中で、ブラウザに実行されてしまう書き方を見つける
//   <script / <foreignObject（HTML を埋め込める）/ onclick= などの属性 / javascript:
const UNSAFE_SVG_PATTERN = /<script|<foreignObject|\son[a-z]+\s*=|javascript:/i;
```

読み上げ用の説明も、SVG の文字列に書き足すのではなく、包む要素に `role="img"` と `aria-label` を付けて React に入れてもらっています。SVG の側に `role` があると「説明のない図」がもう1つ増えるので、それも形式チェックで止めます。

2つの方式を比べると、次のようになります。

| | SVG の文字列を流し込む（科目B） | 部品の並びを描く（AWS AI） |
| --- | --- | --- |
| 表せる図 | どんな形でも | 流れ・入れ子（と表）だけ |
| 安全のしくみ | 正規表現のチェックで危ない書き方を止める | そもそも HTML を流し込まない |
| スマホの幅 | 図ごとに大きさの調整が要る | 枠が折り返すので、はみ出しにくい |
| 読み上げ | 図ごとに説明（alt）を書く | 枠の文字がそのまま読まれる |
| 書く手間 | 座標を決める必要がある | 文字を並べるだけ |

「どんな図でも描ける」ことと「安全で書きやすい」ことは引き換えです。**要る図の種類が少ないなら、図を「データ」まで下げてしまう** ほうが、守るものが減って楽になります。

## 形の決まりを「型」と「確かめる関数」の両方で守る

解説のデータは JSON ファイルです。JSON を読み込んだ値には型が付かないので、型だけでは「表の1行の数が見出しの数と合わない」ようなデータを止められません。形が崩れたデータが本番に出ると、表が崩れたり、何も表示されなかったりします。

そこで、決まりどおりかを確かめる関数 `checkExpl` を用意しました。中身は「部品の種類ごとに、使ってよい項目と数を確かめる」だけです。

```ts
/** 図の数の決まり（多すぎると、スマホの幅で読みにくくなるため） */
export const FLOW_STEPS = { min: 2, max: 6 } as const;
export const NEST_ITEMS = { min: 2, max: 5 } as const;
export const TABLE_COLS = { min: 2, max: 4 } as const;

export function checkExpl(expl: unknown): string[] {
  if (!Array.isArray(expl) || expl.length === 0) return ["expl は1つ以上の部品の並びにしてください"];
  const errors: string[] = [];
  expl.forEach((b: Record<string, unknown>, i) => {
    const at = `expl[${i}]（${String(b?.t)}）`;
    switch (b?.t) {
      case "table":
        // head は 2〜4 個、rows の各行の数は head と同じ、など
        break;
      case "flow":
      case "nest":
        // steps / items の数が決まりの範囲か
        break;
      // …
      default:
        errors.push(`${at}：知らない部品です`);
    }
  });
  return errors;
}
```

返すのは「決まりに合わないところの説明の並び」で、空なら問題なしです。決まりにない項目（たとえば `style` のような、描く側が知らない項目）があってもエラーにします。

この関数は2か所で使っています。

- **公開用のファイルを作るとき**：崩れた解説を本番に持ち込まない。
- **書いている途中の確認用のスクリプト**（`npm run content:check-expl -- aif-0001` のように問題を指定できる）：ファイルを書き換えないので、何人かが同時に作業していても安全に使えます。この「何人か」には、あとで出てくる AI エージェントも含まれます。

## 古い形の解説と同居させる

439問を一度に書き直すことはできないので、**新しい形（`expl`）がない問題は、今までの文章を1つの段落として出す** ようにしました。

```ts
export function explBlocksOf(key: { explanation: string; expl?: ExplBlock[] }): ExplBlock[] {
  return key.expl && key.expl.length > 0 ? key.expl : [{ t: "p", text: key.explanation }];
}
```

画面の部品は、いつも `ExplBlock[]` だけを受け取ります。「新しい形か古い形か」を画面のほうで気にしなくてよいので、書き直しが途中でもそのまま公開できます。古い文章（`explanation`）も消さずに残しています。検索やシェアなど、文章が1つあると便利な場面があるからです。

もう1つ気をつけたのが、**同じことを2回出さない** ことです。もとのデータには「選択肢ごとの解説」が別にありました。新しい形では、それを表などの中に取り込んでいます。そこで採点の関数は、新しい形がある問題では選択肢ごとの解説を返さないようにしました。

```ts
// 読みやすい形の解説（expl）がある問題は、選択肢ごとの解説を expl の中（表など）に取り込んでいるので、
// 別の箇条書きとしては返さない（同じことが2回出ないようにするため）
choiceNotes: q.expl && q.expl.length > 0 ? [] : (q.choiceNotes ?? []),
```

:::message
このサイトでは、**正解と解説は採点のあとにサーバーから返す** ようにしています（先にブラウザへ送ると、開発者ツールで答えが見えてしまうため）。`explBlocksOf` は採点の関数の中で呼んでいるので、「どの形の解説を返すか」もサーバー側で決まります。
:::

## 439問を AI エージェントで書き直す

形が決まったら、次は中身です。439問の長い文章を、部品の並びに書き直す必要があります。ここは AI エージェント（Claude Code）にまかせました。

ただし、解説の書き直しで一番こわいのは **「読みやすくなったけれど、内容が変わった」** ことです。AI は表をきれいに埋めようとして、もとの解説にない説明を足すことがあります。逆に、箇条書きにまとめるときに、大事な一言を落とすこともあります。試験の解説では、どちらも困ります。

そこで、**書く役と、照合する役を別のエージェントにしました**。

```mermaid
flowchart LR
  A[もとの解説] --> B[書く役のエージェント<br>部品の並びに書き直す]
  B --> C[checkExpl<br>形の確認]
  C --> D[照合する役のエージェント<br>もとの解説と比べる]
  A --> D
  D -->|食い違い| E[直す]
  E --> C
```

### エージェントに渡した決まり

書く役にも、照合する役にも、同じ3つの決まりを渡しました。

1. **もとの解説にないことを書き足さない**（新しい事実を作らない）
2. **もとの解説にあることを落とさない**
3. **表などに付ける正解の ◯ は、正解のデータ（key の answer）に合わせる**

3つめは、表で「どの選択肢が正しいか」を ◯ で示すときの決まりです。表の ◯ は解説の文から読み取って付けたくなりますが、そうすると文の読み違いがそのまま表に入ります。**正解の出どころは1つ（正解のデータ）にする** ことで、表と採点の結果が食い違わないようにしました。

### 照合の結果

439問を37組に分けて、組ごとに照合しました。その結果、**79か所が直りました**。

照合する役が別にいなければ、この79か所は「読みやすくなった解説」のまま公開されていたことになります。書く役に「気をつけて」と言うだけでなく、**別の目で、もとの文章と突き合わせる段階を作る** のが大事だと感じました。

### うまくいった理由

振り返ると、次の3つが効いていました。

- **形の確認は機械に、中身の確認はエージェントに**。表の列の数のような形の崩れは `checkExpl` が止めるので、照合する役は「内容が同じか」だけに集中できます。
- **比べる相手がはっきりしている**。「正しいか」を判断させるのではなく、「もとの解説と同じか」を判断させました。正しさの判断より、ずっと答えがぶれにくい問いです。
- **できることが少ない形にした**。部品は7種類、飾りは太字だけ。自由な HTML を書かせていたら、照合する範囲も、危ない書き方の確認も、もっと増えていたはずです。

## おわりに

- 解説を **HTML の文字列ではなく部品の並び** で持つと、表も図も React が安全に描いてくれ、`dangerouslySetInnerHTML` が要らなくなります。図の種類が少ないなら、図もデータまで下げるのがおすすめです。
- JSON の形は **型と確かめる関数の両方** で守り、古い形とは **ひとつの関数（explBlocksOf）でつなぐ** と、少しずつ移せます。
- AI エージェントに書き直させるときは、**「足さない・落とさない・正解の出どころは1つ」** の決まりと、**別のエージェントによる照合** をセットにすると安心です。今回は439問・37組の照合で79か所が直りました。

書き直した解説は、[AWS 認定 AI プラクティショナーの演習](https://aif.study-shiken.com)で、問題を解いたあとに見られます。ほかの試験の演習は[スタディしけん](https://study-shiken.com)の入口からどうぞ。
