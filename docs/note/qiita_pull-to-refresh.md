# Qiita 記事：Next.js（React 19）のアプリに「引っぱって更新」を自作し、解いている途中なら確認する

- 作成日：2026-11-30
- 状態：下書き（投稿は別の担当がブラウザで行う）
- 出す先：Qiita（開発者のアカウント）
- ねらい：SEO の被リンクと話題づくり（study-shiken.com・fe.study-shiken.com・aif.study-shiken.com へのリンク）
- 材料：packages/ui/src/PullToRefresh.tsx・pull-to-refresh-logic.ts・pull-to-refresh-logic.test.ts・leave-guard.ts、apps/aif/src/components/ExamRunner.tsx・single/SingleView.tsx、apps/fe/src/app/exam/[sessionId]/ExamScreen.tsx、apps/aif/tests/e2e/pull-refresh.spec.ts、docs/spec/10-multi-exam.md 9-16、docs/progress.md。バージョンは 2026-11-30 に node_modules の package.json で確かめた
- Zenn の記事（Safari の日本語の折り返し）と重ならないよう、折り返し（BudouX・jp-wrap.css）には触れていない
- 伏せたもの：アカウントの ID・AWS の設定など（この記事には出てこない）。コードの抜粋は、コメントを短くしたもの

## 題名案

1. 【Next.js / React 19】スマホの「引っぱって更新」を自作して、解答の途中なら `<dialog>` で確認する（第一候補）
2. PWA とアプリ内ブラウザに「引っぱって更新」がなかったので作った：overscroll-behavior・純粋な関数・Playwright のタッチ
3. iPhone の Safari では beforeunload の確認が出ない。だから「引っぱって更新」の確認を画面の中に作った

## タグ案（5つ）

Next.js, React, TypeScript, PWA, Playwright

## 本文

---

## はじめに

資格試験の無料の演習サイト「[スタディしけん](https://study-shiken.com)」を個人で作っています。基本情報技術者試験 科目B や AWS 認定 AI プラクティショナーの問題を、スマホでも解けるようにしています。

あるとき、スマホで使っていて「**画面を下に引っぱっても更新されない**」ことに気づきました。ふつうのブラウザのタブなら引っぱって更新できますが、ホーム画面に追加したアプリ（PWA）や、LINE・X などのアプリの中で開いたブラウザでは、この機能がないことが多く、更新するには、いったん閉じて開き直すしかありませんでした。

そこで、**「引っぱって更新（pull-to-refresh）」をアプリの側で自作**しました。ただし、試験の問題を解いている途中に、うっかり引っぱって答えが消えると困ります。そこで、**解いている途中なら、更新してよいかを先に聞く**ようにしました。

この記事では、その作り方を、実際のコードを使って説明します。

書き手は、専門学校で情報処理技術者試験の授業を担当する教員です。

### 対象読者

- Next.js / React のアプリに、スマホの「引っぱって更新」を自分で付けたい人
- PWA にしたら引っぱって更新が効かなくなって困っている人
- 「入力の途中でページを離れたら確認する」しくみを、beforeunload 以外でも作りたい人

### この記事で分かること

- ブラウザ自体の引っぱって更新と**二重に動かさない**方法（`overscroll-behavior-y: none` と `preventDefault`）
- 指の動きの判定を**純粋な関数**に分けて、Vitest で確かめる方法
- 「解いている途中」の印を、レイアウトにある部品とページの中の部品で共有する方法（`useLeaveGuard`）
- 確認を `<dialog>` で出す理由と、**beforeunload の確認と重ねて出さない**工夫
- Playwright で**指の操作を再現**して確かめる方法（CDP の `Input.dispatchTouchEvent`）

### 環境

| もの | バージョン |
| --- | --- |
| Next.js | 16.4.6（App Router） |
| React | 19.3.0 |
| TypeScript | 5.9.3 |
| Tailwind CSS | 4.3.3 |
| Vitest | 5.1.0 |
| Playwright | 1.65.0 |

ライブラリは使わず、React の `useEffect`・`useRef`・`useState` と、ブラウザの標準の API だけで作っています。

## 全体の構成

複数のアプリ（試験ごとの Next.js アプリ）をモノレポにまとめていて、共通の部品は `packages/ui` に置いています。引っぱって更新に関わるファイルは、次の4つです。

```text
packages/ui/src/
  PullToRefresh.tsx              画面の部品（指の合図を受け取る・印を出す・確認ダイアログ）
  pull-to-refresh-logic.ts       判定だけを集めた純粋な関数（引っぱりか・離したら何をするか）
  pull-to-refresh-logic.test.ts  上の単体テスト（Vitest）
  leave-guard.ts                 「解いている途中」の印（useLeaveGuard）と beforeunload
```

使う側は、各アプリの `layout.tsx` に部品を1つ置くだけです。

```tsx:apps/aif/src/app/layout.tsx（抜粋）
import { PullToRefresh } from "@study-shiken/ui/PullToRefresh";

// <body> の中に1つ置く
<PullToRefresh />
```

解答画面などの「途中で消えると困る画面」は、`useLeaveGuard` を呼んで「今は途中です」という印を立てます。

```tsx
useLeaveGuard(phase === "solving", "読み込み直すと、選んだ答えが消えます。");
```

動きをまとめると、次のようになります。

```text
ページのいちばん上で、指を下へ引っぱる
  → 「↓ 引っぱって更新」の印が出る
  → 80px 以上引っぱると「↑ 離すと更新」に変わる
  → 指を離す
       解いている途中の印がない → すぐに location.reload()
       解いている途中の印がある → 画面の中の確認ダイアログ（<dialog>）を出す
                                    「やめる」  → 閉じる（画面はそのまま）
                                    「更新する」→ 読み込み直す
```

## 1. ブラウザ自体の「引っぱって更新」と二重にしない

最初に考えたのは、ブラウザの機能とぶつからないようにすることです。ふつうの Chrome（Android）のタブには、もともと引っぱって更新があります。自作の部品とブラウザの両方が動くと、

- 2回読み込み直す
- 解いている途中の確認を出す前に、ブラウザが勝手に読み込み直してしまう

ということが起きます。そこで、次の2つでブラウザの側を止めています。

### 1-1. `<html>` に `overscroll-behavior-y: none` を付ける

`overscroll-behavior` は、ページの端を越えてスクロールしようとしたときの動き（ゴムのように伸びる・更新する など）を決める CSS です。`none` にすると、Android の Chrome の引っぱって更新が止まります。

さわれる端末（`navigator.maxTouchPoints > 0`）のときだけ付け、部品が消えるときに元に戻します。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
useEffect(() => {
  // さわれる端末だけ、ブラウザ自体の引っぱって更新を止める
  const root = document.documentElement;
  const before = root.style.overscrollBehaviorY;
  if (navigator.maxTouchPoints > 0) root.style.overscrollBehaviorY = "none";

  // ……（指の合図の受け取り。次の節）

  return () => {
    root.style.overscrollBehaviorY = before;
    // ……（受け取りをやめる）
  };
}, []);
```

### 1-2. 引っぱっているあいだの `touchmove` で `preventDefault` する

古い iPhone の Safari では `overscroll-behavior` が効かないので、引っぱりと決まったあとの `touchmove` で `preventDefault()` して、ブラウザのふだんの動きを止めます。

`preventDefault` するには、受け取りの登録を `passive: false`（「止めるかもしれない」と先に伝える）にする必要があります。逆に、止める必要のない `touchstart`・`touchend` は `passive: true` にして、スクロールを待たせないようにしています。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
// touchmove だけ passive: false（preventDefault するため）。ほかは passive: true（スクロールを待たせない）
window.addEventListener("touchstart", onTouchStart, { passive: true });
window.addEventListener("touchmove", onTouchMove, { passive: false });
window.addEventListener("touchend", onTouchEnd, { passive: true });
window.addEventListener("touchcancel", onTouchCancel, { passive: true });
```

:::note info
iPhone の Safari について調べたこと：Safari のふつうのタブには引っぱって更新がありますが、ホーム画面に追加した PWA と、アプリ内ブラウザ（SFSafariViewController・WKWebView）にはありません。また、`overscroll-behavior` は Safari 16 以降で効き、端で伸びる動き（バウンス）が止まります。
:::

## 2. 指の動きを受け取る

### 2-1. 反応してはいけない場面を先に除く

引っぱって更新で一番気をつけたのは、**まちがって更新しない**ことです。問題を解く画面には、横にスクロールする表や、画面の下から出てくる問題一覧の板などがあります。そこで、指を置いた時点（`touchstart`）で、次の場面なら受け付けないようにしました。

- ページがいちばん上にないとき（`window.scrollY > 0`）
- 確認ダイアログ（`dialog[open]`、`aria-modal="true"`）が開いているとき
- メニューや問題一覧の板が、画面に重ねて開いているとき
- 文字を入力している途中（入力欄にフォーカスがある）
- `body` の `overflow` が `hidden`（モーダルなどがスクロールを止めている）のとき
- 横にスクロールできる表や、中でスクロールしている欄、画面に固定（`position: fixed`）した部品の上でさわり始めたとき
- `data-pull-refresh="off"` を付けた部品の中

さわった要素から外側へ順にたどって調べています。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
function canStartPull(target: EventTarget | null): boolean {
  if (window.scrollY > 0 || (document.scrollingElement?.scrollTop ?? 0) > 0) return false;
  if (document.querySelector("dialog[open], [aria-modal='true']")) return false;
  if (hasOpenOverlay()) return false;
  const active = document.activeElement;
  if (active instanceof HTMLElement && isTextEntry(active)) return false;
  if (getComputedStyle(document.body).overflow === "hidden") return false;

  // さわった要素から、外側へ順にたどって調べる
  for (let el = target instanceof Element ? target : null; el && el !== document.body; el = el.parentElement) {
    if (el instanceof HTMLElement && (isTextEntry(el) || el.dataset.pullRefresh === "off")) return false;
    const style = getComputedStyle(el);
    if (style.position === "fixed") return false;
    if (scrollable(style.overflowX) && el.scrollWidth > el.clientWidth) return false;
    if (scrollable(style.overflowY) && el.scrollTop > 0) return false;
  }
  return true;
}
```

「メニューが開いているか」は、開け閉めのボタンに付けている `aria-expanded` と `aria-controls` を手がかりにしました。開いていて、しかもその先が重ねて出す部品（`fixed`・`absolute`）なら「開いている」とみなします。アクセシビリティのために付けた属性が、そのまま判定にも使えたのは、うれしい副産物でした。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
function hasOpenOverlay(): boolean {
  for (const button of document.querySelectorAll<HTMLElement>('[aria-expanded="true"][aria-controls]')) {
    const target = document.getElementById(button.getAttribute("aria-controls") ?? "");
    if (!target || target.hidden) continue;
    const position = getComputedStyle(target).position;
    if (position === "fixed" || position === "absolute") return true;
  }
  return false;
}
```

### 2-2. 動いている途中の値は `useRef` に持つ

`touchmove` は1秒に何十回も届きます。そのたびに `useState` を変えると、そのたびに描き直しが起きます。そこで、指を置いた位置などの「途中の値」は `useRef`（変えても描き直さない入れ物）に持ち、画面に出す必要のある値（印の状態と、印をずらす量）だけを state にしました。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
const gesture = useRef<{ startX: number; startY: number; dy: number; kind: PullGesture; reducedMotion: boolean } | null>(null);
const [status, setStatus] = useState<PullStatus | "refreshing">("idle");
const [offset, setOffset] = useState(0);
```

`touchmove` では、まず「縦の引っぱりか」を決め、引っぱりと決まったら `preventDefault` して印を動かします。判定そのものは、次の節の純粋な関数に任せています。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
function onTouchMove(e: TouchEvent) {
  const g = gesture.current;
  if (!g || g.kind === "ignore") return;
  if (e.touches.length !== 1) { /* 2本指になったら取りやめる */ }
  const t = e.touches[0];
  const dx = t.clientX - g.startX;
  const dy = t.clientY - g.startY;
  if (g.kind === "undecided") {
    g.kind = classifyGesture(dx, dy);
    if (g.kind !== "pull") return; // まだ決められない・引っぱりではない（ふだんのスクロールに任せる）
  }
  g.dy = dy;
  if (dy > 0 && e.cancelable) e.preventDefault();
  setStatus(pullStatus(dy));
  setOffset(pullOffset(dy, g.reducedMotion));
}
```

一度「引っぱりではない（`ignore`）」と決めたら、その指が離れるまでは反応しません。横の表をスワイプしている途中に、指が少し下へずれただけで更新が始まらないようにするためです。

## 3. 判定のロジックを純粋な関数に分けてテストする

指の動きの判定は、タッチの合図やブラウザから切り離して、`pull-to-refresh-logic.ts` に**純粋な関数**（同じ入力なら必ず同じ結果を返し、画面やブラウザに触れない関数）として分けました。数だけを受け取る形にしておくと、ブラウザがなくても Vitest で確かめられます。

```ts:packages/ui/src/pull-to-refresh-logic.ts（抜粋）
/** 指をこれだけ（px）下へ動かして離すと、更新する */
export const PULL_THRESHOLD_PX = 80;
/** 指の動きが、これ（px）より小さいうちは、縦か横かを決めない */
export const PULL_DECIDE_PX = 10;
/** 上に出す印を、いちばん下までずらす量（px） */
export const PULL_MAX_OFFSET_PX = 72;

export function classifyGesture(dx: number, dy: number): PullGesture {
  if (Math.abs(dx) < PULL_DECIDE_PX && Math.abs(dy) < PULL_DECIDE_PX) return "undecided";
  if (dy > 0 && Math.abs(dy) > Math.abs(dx)) return "pull";
  return "ignore";
}

export function pullStatus(dy: number): PullStatus {
  if (dy <= 0) return "idle";
  return dy >= PULL_THRESHOLD_PX ? "ready" : "pulling";
}

export function pullOffset(dy: number, reducedMotion: boolean): number {
  if (dy <= 0) return 0;
  if (reducedMotion) return PULL_MAX_OFFSET_PX / 2;
  return Math.min(dy / 2, PULL_MAX_OFFSET_PX);
}

export function releaseAction(dy: number, guarded: boolean): ReleaseAction {
  if (pullStatus(dy) !== "ready") return "none";
  return guarded ? "confirm" : "reload";
}
```

ポイントは次のとおりです。

- **10px までは縦か横かを決めない**。指のわずかなぶれで「横だ」と決めてしまわないようにするためです。
- **「縦の動きが横より大きく、しかも下向き」だけを引っぱりとみなす**。横の表のスワイプや、上へのスクロールでは反応しません。
- **印は指の半分だけ動かし、72px で止める**。ゴムを引っぱるような手ごたえを出すためです。動きを減らす設定（`prefers-reduced-motion`）が入っていれば、指に合わせて動かさず、決まった位置に出します。
- **離したときにすること**は、「足りない → 何もしない」「足りた・途中でない → すぐ更新」「足りた・途中 → 確認」の3つだけ。

文字の入力欄かどうかの判定（`isTextEntry`）も、ここに置きました。DOM の要素そのものではなく、`{ tagName, type, isContentEditable }` という形のオブジェクトを受け取るので、テストでは普通のオブジェクトを渡すだけで済みます。

```ts:packages/ui/src/pull-to-refresh-logic.ts（抜粋）
const NON_TEXT_INPUT_TYPES = new Set(["button", "checkbox", "color", "file", "hidden", "image", "radio", "range", "reset", "submit"]);

export function isTextEntry(el: { tagName: string; type?: string; isContentEditable?: boolean }): boolean {
  if (el.isContentEditable) return true;
  const tag = el.tagName.toLowerCase();
  if (tag === "textarea" || tag === "select") return true;
  if (tag === "input") return !NON_TEXT_INPUT_TYPES.has((el.type ?? "text").toLowerCase());
  return false;
}
```

テストは、境目の値（79px と 80px）や、上向き・横向きの動きを中心に書いています。

```ts:packages/ui/src/pull-to-refresh-logic.test.ts（抜粋）
describe("classifyGesture（縦の下向きの動きだけを引っぱりとみなす）", () => {
  it("動きが小さいうちは決めない", () => {
    expect(classifyGesture(3, 5)).toBe("undecided");
  });
  it("下向きで、縦の動きが横より大きければ引っぱり", () => {
    expect(classifyGesture(4, 30)).toBe("pull");
  });
  it("横の動きのほうが大きければ（横の表のスワイプなど）反応しない", () => {
    expect(classifyGesture(40, 20)).toBe("ignore");
  });
  it("上向き（ページを下へ読み進める動き）には反応しない", () => {
    expect(classifyGesture(0, -30)).toBe("ignore");
  });
});

describe("releaseAction（離したときにすること）", () => {
  it("引っぱりが足りなければ、何もしない", () => {
    expect(releaseAction(PULL_THRESHOLD_PX - 1, false)).toBe("none");
    expect(releaseAction(PULL_THRESHOLD_PX - 1, true)).toBe("none");
  });
  it("十分に引っぱれば、ふだんはすぐ更新する", () => {
    expect(releaseAction(PULL_THRESHOLD_PX, false)).toBe("reload");
  });
  it("解いている途中なら、確認を出す", () => {
    expect(releaseAction(PULL_THRESHOLD_PX + 20, true)).toBe("confirm");
  });
});
```

`packages/ui` には自分の Vitest の設定を置かず、アプリの側の `vitest.config.ts` の `include` に `"../../packages/ui/src/**/*.test.ts"` を足して、アプリの `npm run test` から一緒に動かしています。

## 4. 「解いている途中」の印を共有する（useLeaveGuard）

### 4-1. なぜ React の state ではなく、モジュールの変数なのか

引っぱって更新の部品は `layout.tsx` に、解答画面はページの中にあります。この2つは親子の関係で値を受け渡しできません（間にたくさんの部品がある）。そこで、印は**モジュールの変数**（ファイルのいちばん外側に書いた変数。同じアプリの中では、どこから読んでも同じ1つの値になる）に持つことにしました。

```ts:packages/ui/src/leave-guard.ts（抜粋）
/** 立っている印（キー：印を立てた部品ごとの Symbol、値：確認ダイアログに出す説明の文） */
const guards = new Map<symbol, string>();

export function isLeaveGuarded(): boolean {
  return guards.size > 0;
}

export function leaveGuardMessage(): string | null {
  let last: string | null = null;
  // Map は入れた順に並ぶので、最後の値が「いちばん新しく立てた印」になる
  for (const message of guards.values()) last = message;
  return last;
}
```

印を `boolean` 1つにせず、**部品ごとに別の `Symbol` をキーにした `Map`** にしているのは、同じ画面に印を立てる部品が2つあるときに、1つが外した拍子にもう1つの印まで消えないようにするためです。

### 4-2. フックの形にして、外し忘れをなくす

印の立て外しは `useEffect` の中で行います。`useEffect` が返す後片付けの関数は、値が変わる直前と、部品が消えるときに必ず呼ばれるので、そこで印を外せば「外し忘れ」が起きません。

```ts:packages/ui/src/leave-guard.ts（抜粋）
export function useLeaveGuard(active: boolean, message: string): void {
  useEffect(() => {
    if (!active) return;
    const key = Symbol("leave-guard");
    guards.set(key, message);
    syncDataset(); // <html data-leave-guard="on"> にも書く（開発者ツールや E2E で確かめやすくするため）
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      guards.delete(key);
      syncDataset();
      if (guards.size === 0) window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [active, message]);
}
```

同じ印で、ブラウザの再読み込みボタンやタブを閉じる操作のときの **beforeunload の確認**も出すようにしました。それまでは解答画面ごとに beforeunload を直接書いていましたが、この1か所にまとめています（理由は次の節）。

### 4-3. 説明の文で「何が消えるか」を伝える

ブラウザの beforeunload の確認は、文章をこちらで変えられません。一方、画面の中のダイアログなら、**読み込み直すと何が消えて、何が残るか**を具体的に書けます。そこで、`useLeaveGuard` の2つめの引数に、画面ごとの説明の文を渡すようにしました。

たとえば AWS AI プラクティショナーの模擬試験の画面では、ログインしているかどうかで文を変えています。ログイン中は途中の解答をサーバーに保存していますが、ゲストはどこにも保存していないからです。

```tsx:apps/aif/src/components/ExamRunner.tsx（抜粋）
useLeaveGuard(
  phase === "solving" || phase === "submitting",
  sessionId
    ? "途中の解答はサーバーに保存しているので、読み込み直したあと「続きから再開する」で続けられます。ただし、最後に選んだ答えは保存が間に合わずに消えることがあります。模擬試験の残り時間は、読み込み直すあいだも進みます。"
    : "ゲストで解いているときは、途中の解答を保存していません。読み込み直すと、選んだ答えがすべて消えて、最初からになります。",
);
```

基本情報 科目B の解答画面は、解答をこまめに保存していて続きから解けるので、文もそれに合わせています。

```tsx:apps/fe/src/app/exam/[sessionId]/ExamScreen.tsx（抜粋）
useLeaveGuard(
  phase === "ready",
  "解答はこまめに保存しているので、読み込み直しても続きから解けます。ただし、読み込み直すあいだも残り時間は進みます。通信の状態によっては、最後に選んだ答えが保存されていないことがあります。",
);
```

1問ずつ解く画面や、用語の練習の画面でも、同じように `useLeaveGuard(条件, 文)` を1行呼ぶだけです。

## 5. 確認は `<dialog>` で出す

### 5-1. `window.confirm` を使わなかった理由

確認の小窓は `window.confirm` でも出せますが、次の理由で `<dialog>` を使いました。

- 見た目がアプリと合わない
- アプリ内ブラウザでは出ないことがある
- 説明の文を、見出し・本文・ボタンに分けて読みやすく書けない

`<dialog>` は `showModal()` で開くと、Tab キーの移動がダイアログの中だけになり、Esc キーで閉じられます。アクセシビリティの面でも、自分で作るより確実です。

### 5-2. state と開け閉めをそろえる

`showModal()` は、要素が描かれたあとでないと呼べません。そこで、確認の文を state に入れ、`useEffect` でダイアログを開け閉めしています。Esc キーで閉じられたとき（`cancel` イベント）も、ブラウザに閉じさせずに state を変えて閉じるので、state と実際の開け閉めがずれません。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
const [confirmMessage, setConfirmMessage] = useState<string | null>(null); // 閉じていれば null
const dialogRef = useRef<HTMLDialogElement>(null);

useEffect(() => {
  const dialog = dialogRef.current;
  if (!dialog) return;
  if (confirmMessage !== null && !dialog.open) dialog.showModal();
  if (confirmMessage === null && dialog.open) dialog.close();
}, [confirmMessage]);

// ……

<dialog
  ref={dialogRef}
  aria-labelledby="pull-to-refresh-title"
  aria-describedby="pull-to-refresh-message"
  onCancel={(e) => {
    e.preventDefault();
    setConfirmMessage(null);
  }}
>
  <h2 id="pull-to-refresh-title">ページを読み込み直しますか？</h2>
  <p id="pull-to-refresh-message">{confirmMessage}</p>
  <button type="button" onClick={() => setConfirmMessage(null)}>やめる</button>
  <button type="button" onClick={() => { setStatus("refreshing"); reloadWithoutLeavePrompt(); }}>更新する</button>
</dialog>
```

（実際のコードには Tailwind CSS のクラスが付いていますが、ここでは省いています）

**「やめる」を先（左）に置いている**のもポイントです。`showModal()` で開くと最初のボタンにフォーカスが移るので、うっかり Enter キーを押しても、消えないほうになります。

### 5-3. beforeunload の確認と重ねて出さない

ここで1つ困ったことがありました。ダイアログで「更新する」を選んで `location.reload()` を呼ぶと、beforeunload の合図が走ります。解いている途中の印は立ったままなので、**ブラウザの確認まで重ねて出てしまう**のです。利用者はもう「更新する」を選んでいるのに、もう一度聞かれることになります。

そこで、`leave-guard.ts` に「確認なしで読み込み直す」関数を用意し、その間だけ beforeunload の確認を止めるようにしました。beforeunload の扱いを1か所にまとめたのは、このためです。

```ts:packages/ui/src/leave-guard.ts（抜粋）
let bypassing = false;

export function reloadWithoutLeavePrompt(): void {
  bypassing = true;
  window.location.reload();
}

function onBeforeUnload(e: BeforeUnloadEvent): void {
  if (bypassing || guards.size === 0) return;
  e.preventDefault();
  e.returnValue = ""; // 古いブラウザ向けの書き方（これがないと確認を出さないブラウザがある）
}
```

:::note warn
**iPhone の Safari は、beforeunload の確認の画面を出しません。** そのため、iPhone で「解いている途中に更新してよいか」を聞けるのは、この自作のダイアログだけです。beforeunload だけに頼っていると、iPhone の利用者は何の確認もなく答えを失うことになります。
:::

## 6. 引っぱっているあいだの印とアクセシビリティ

引っぱっているあいだは、画面の上の中央に「↓ 引っぱって更新」、十分に引っぱると「↑ 離すと更新」の印を出します。**色ではなく、矢印の向きと文字で状態を伝える**ようにしました。

同じ文を `aria-live`（変わったら読み上げる場所）にも入れて、読み上げソフトにも状態を伝えています。見た目の印のほうは `aria-hidden` にして、二重に読み上げないようにしました。

```tsx:packages/ui/src/PullToRefresh.tsx（抜粋）
const STATUS_TEXT: Record<PullStatus | "refreshing", string> = {
  idle: "",
  pulling: "↓ 引っぱって更新",
  ready: "↑ 離すと更新",
  refreshing: "読み込み直しています…",
};

// 読み上げソフト向け（見た目には出さない）
<p role="status" aria-live="polite" className="sr-only">{text}</p>

// 見た目の印。指の動きに合わせて下へずらす
{status !== "idle" && (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed left-1/2 z-50 ..."
    style={{ top: "calc(env(safe-area-inset-top) + 8px)", transform: `translate(-50%, ${status === "refreshing" ? 24 : offset}px)` }}
  >
    {text}
  </div>
)}
```

`env(safe-area-inset-top)` は、iPhone の画面の上の切り欠き（カメラなど）の高さです。印がそこに隠れないように足しています。

## 7. Playwright で指の操作を再現して確かめる

最後に、画面の通し確認（E2E）です。Playwright には「指で引っぱる」操作がないので、**Chrome の開発用の窓口（CDP ＝ Chrome DevTools Protocol）の `Input.dispatchTouchEvent`** で、本物の指の合図（touchstart → touchmove → touchend）を送りました。

`hasTouch: true` を付けて、さわれる画面の端末として開くのが大事です。これがないと、ページに touch の合図が届きません。

```ts:apps/aif/tests/e2e/pull-refresh.spec.ts（抜粋）
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

async function pull(page: Page, distance: number, dx = 0, start = { x: 195, y: 160 }) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: start.x, y: start.y }] });
  const steps = 10;
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: start.x + (dx * i) / steps, y: start.y + (distance * i) / steps }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await cdp.detach();
}
```

10回に分けて少しずつ動かしているのは、最初の数 px で「縦か横か」を決める判定（`classifyGesture`）を、実際の指の動きに近い形で通すためです。

### 読み込み直したかの見分け方

「本当に読み込み直したか」は、`window` にしるしを置いて、それが消えたかで見分けました。読み込み直すと、JavaScript の値はすべて初めからになるからです。

```ts:apps/aif/tests/e2e/pull-refresh.spec.ts（抜粋）
async function mark(page: Page) {
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    (window as unknown as { __beforeReload?: boolean }).__beforeReload = true;
  });
}

async function marked(page: Page): Promise<boolean> {
  return page.evaluate(() => (window as unknown as { __beforeReload?: boolean }).__beforeReload === true);
}

test("いちばん上で下へ引っぱって離すと、読み込み直す", async ({ page }) => {
  await page.goto("/");
  await mark(page);
  const loaded = page.waitForEvent("load");
  await pull(page, 160);
  await loaded;
  expect(await marked(page)).toBe(false);
});
```

### 解いている途中の確認と、beforeunload が重ならないこと

いちばん確かめたかったのは、「解いている途中なら確認が出る」「やめると残る」「更新するとブラウザの確認は重ねて出ない」の3つです。ブラウザの確認（beforeunload）が出たかどうかは、`page.on("dialog")` で集めて、最後に空であることを確かめています。

```ts:apps/aif/tests/e2e/pull-refresh.spec.ts（抜粋）
test("解いている途中は確認が出る。やめると残り、更新すると読み込み直す", async ({ page }) => {
  const dialogs: string[] = [];
  page.on("dialog", async (d) => {
    dialogs.push(d.type());
    await d.accept();
  });
  // ……（練習を始めて、1問選んでおく）
  await expect(page.locator("html")).toHaveAttribute("data-leave-guard", "on");
  await mark(page);

  // 引っぱる → 確認ダイアログ。読み込み直していない
  await pull(page, 160);
  const confirm = page.getByRole("dialog", { name: "ページを読み込み直しますか？" });
  await expect(confirm).toBeVisible();
  await expect(confirm.getByRole("button", { name: "やめる" })).toBeFocused();
  await confirm.getByRole("button", { name: "やめる" }).click();
  await expect(confirm).toBeHidden();
  expect(await marked(page)).toBe(true);

  // もう一度引っぱって「更新する」→ 読み込み直す
  await pull(page, 160);
  const loaded = page.waitForEvent("load");
  await confirm.getByRole("button", { name: "更新する" }).click();
  await loaded;
  expect(await marked(page)).toBe(false);
  // 画面の中で「更新する」を選んだので、ブラウザの確認（beforeunload）は出ない
  expect(dialogs).toEqual([]);
});
```

`useLeaveGuard` が `<html data-leave-guard="on">` を書いておいたおかげで、「印が立ったか」をテストから簡単に確かめられました。ほかに、「引っぱりが足りない・横に動かしたときは読み込み直さない」「問題一覧の板が開いているあいだは反応しない」も確かめています。

:::note warn
この E2E は CDP を使うので、Chromium でしか動きません。iPhone の Safari の動き（PWA・アプリ内ブラウザでの見え方など）は、実機で確かめる必要があります。
:::

## まとめ

| やったこと | ポイント |
| --- | --- |
| ブラウザ自体の機能と二重にしない | `<html>` に `overscroll-behavior-y: none`、引っぱり中の `touchmove`（`passive: false`）で `preventDefault` |
| まちがって更新しない | いちばん上でないとき・ダイアログやメニューが開いているとき・入力中・横スクロールの表や固定の部品の上では受け付けない。10px までは縦か横かを決めない |
| 判定を純粋な関数に | `classifyGesture`・`pullStatus`・`pullOffset`・`releaseAction`・`isTextEntry` を分けて Vitest で確かめる |
| 途中の印を共有 | `useLeaveGuard(条件, 説明の文)`。モジュールの変数（`Map<symbol, string>`）に持ち、後片付けで外す |
| 確認は `<dialog>` | 何が消えるかを画面ごとの文で伝える。「やめる」を先に置く。「更新する」のあとは beforeunload を止める |
| iPhone | Safari は beforeunload の確認を出さないので、画面の中の確認が頼り |
| E2E | CDP の `Input.dispatchTouchEvent` で指を再現。`window` のしるしで読み込み直しを見分ける |

「引っぱって更新」は小さな機能ですが、ブラウザの標準の動き・iPhone の Safari の制約・入力途中のデータの守り方が絡み合っていて、作ってみると考えることが多い機能でした。PWA にしたら更新できなくなった、という方の参考になればうれしいです。

## 作ったサイト

この記事の部品は、資格試験の無料の演習サイト「スタディしけん」で使っています（すべて無料です）。スマホで模擬試験を解いている途中に、画面を下へ引っぱってみると、確認のダイアログが出ます。

- 入口（試験を選ぶページ）：https://study-shiken.com
- 基本情報技術者試験 科目B：https://fe.study-shiken.com
- AWS 認定 AI プラクティショナー：https://aif.study-shiken.com

## 参考

- [overscroll-behavior（MDN）](https://developer.mozilla.org/ja/docs/Web/CSS/Reference/Properties/overscroll-behavior)
- [<dialog>: ダイアログ要素（MDN）](https://developer.mozilla.org/ja/docs/Web/HTML/Reference/Elements/dialog)
- [Window: beforeunload イベント（MDN）](https://developer.mozilla.org/ja/docs/Web/API/Window/beforeunload_event)
- [EventTarget.addEventListener() の passive（MDN）](https://developer.mozilla.org/ja/docs/Web/API/EventTarget/addEventListener)
- [Input.dispatchTouchEvent（Chrome DevTools Protocol）](https://chromedevtools.github.io/devtools-protocol/tot/Input/#method-dispatchTouchEvent)
