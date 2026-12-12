"use client";

/*
  ================================================================
  iPhone の Safari で、日本語を文節の切れ目で折り返すための部品（画面には何も出さない）
  ================================================================
  2026-11-30 開発者の依頼「表示がズレる箇所がたくさんある。スマホの画面サイズによってデザインが崩れないようにして」。

  ■ しくみ
    Chrome・Edge は、CSS の word-break: auto-phrase だけで文節の切れ目で折り返せます（jp-wrap.css）。
    iPhone の Safari はこれに対応していないので、この部品が代わりに次のことをします。
      1. ページの文字（テキストノード ＝ HTML の中の文字の部分）を1つずつ見て、「短い文字」なら、文節の切れ目に
         「幅のない空白」（ZWSP）を入れ、その文字の入っているかたまり（段落・見出しなど）に印の属性 data-jp を付ける
      2. <html> に印のクラス jp-phrase-polyfill を付ける。jp-wrap.css は、この印と data-jp があるところだけ
         word-break: keep-all（空白の位置でだけ折り返す）にするので、ZWSP の位置＝文節の切れ目でだけ折り返すようになる

    ■ 短い文字だけにする理由
      問題文・解説のような長い文まで文節で折り返すと、「動き方を、」だけの行ができるなど、行の右端が大きくでこぼこになり、
      かえって読みにくくなりました（2026-11-30 に iPhone と同じエンジンで確かめた）。長い文は、ふつうの日本語の本と同じく
      どの文字の間でも折り返します（行の右端まで詰める。text-wrap: pretty は Safari で行が短くなるのでやめた。jp-wrap.css の 3）。
      「短い」＝ 見出し・ボタン・リンク・項目名など（ALWAYS）か、かたまりの文字が SHORT_LIMIT 文字以下のもの。
      3. あとから画面が変わったとき（ページの移動・問題の切り替えなど）も、MutationObserver
         （ページの中身が変わったことを知らせてくれるブラウザのしくみ）で知り、新しい文字にも同じことをする
    polyfill（ポリフィル）＝ ブラウザにない機能を、JavaScript で後から補うもの。

  ■ 安全のための決まり
    ・auto-phrase に対応しているブラウザ（Chrome など）と、PC の幅（640px 以上）では何もしない（BudouX も読み込まない）。
      Playwright の通し確認（Chrome で動かす）にも影響しない。
    ・文字の中身（nodeValue）と、印の属性（data-jp）だけを変え、HTML の要素は足さない。React が管理している画面を、
      要素ごと作り替えると、React が「知らない要素」でエラーになるため。class ではなく data-jp にしているのは、
      React が class を書き直したときに、印が消えないようにするため（React は、自分が書いていない属性には触らない）。
      React が文字を書き換えたときは、ZWSP が消えるので、3.の監視で入れ直す。
    ・入力欄・プログラムやコードの欄（pre・code）・問題の選択肢など（クラス jp-text）は触らない。
    ・コピーしたときは、ZWSP を取り除いてから貼り付けの文字にする（見えない文字が、貼り付けた先に入らないように）。
    ・React が hydration（サーバーで作った HTML に、ブラウザ側の動きをつなぐこと）を済ませていない文字は触らない。
      下の isHydrated と「■ hydration を待つ理由」を参照。

  ■ hydration を待つ理由（2026-12-13 に直した）
    hydration のとき、React は「サーバーの HTML の文字」と「自分が作るはずの文字」を比べます。その前に ZWSP を入れると、
    文字が合わないので React はエラー（Hydration failed）を出し、その部分を作り直します。作り直しのあいだ、
    ボタンを押しても効かないことがありました（WebKit の開発用サーバーで、生物の1問ずつの「開始する」・情報Ⅰのマーク）。
    以前は「ページの読み込み（load）が終わってから始める」だけにしていましたが、これでは足りません。
    <Suspense> で囲まれた部分は、ページ全体とは別に、あとから hydration されるため、load のあとでもまだ済んでいないことがあるからです。
    そこで、文字1つごとに「React がもう hydration を済ませたか」を確かめ（isHydrated）、済んでいない文字は飛ばして、
    少しあとにもう一度見に行きます（RETRY_MS ごと、RETRY_MAX 回まで）。
    hydration は画面の中身を変えないので MutationObserver では気づけず、こうして見に行くしかありません。
*/

import { useEffect } from "react";

import { insertPhraseBreaks, stripPhraseBreaks, ZWSP } from "./jp-phrase";

/** この中の文字は触らない（入力欄・プログラム・選択肢など） */
const SKIP = "pre,code,kbd,samp,script,style,noscript,textarea,input,select,option,svg,[contenteditable],.jp-text";

/** 長さに関係なく、いつも文節で折り返すもの（短い文字が入るところ） */
const ALWAYS = "h1,h2,h3,h4,h5,h6,summary,legend,button,a,label,dt,th,[role=tab]";

/**
 * これ以下の文字数のかたまりは「短い文字」として、文節で折り返す（スマホの1行は20文字ほど。ほぼ1行に収まる長さまで）。
 * 2026-12-12 に 60 から 24 に下げた。60 だと、解説の「選択肢ごとの理由」のような2〜3行の文まで文節で折り返し、
 * どの行も右端の数文字ぶん手前で折れていた（開発者の指摘「折り返しが早い」）。2行以上になる文は、行の右端まで詰める。
 */
const SHORT_LIMIT = 24;

/**
 * 文字の入っている「かたまり」（段落・見出し・項目など、行を作る要素）を探す。
 * <span> や <strong> のような、文の中の一部（インライン）の要素は飛ばして、外側をたどる。
 *
 * @param el 文字のすぐ外の要素
 * @returns かたまりの要素
 */
function blockOf(el: Element): Element {
  let cur: Element = el;
  while (cur.parentElement && getComputedStyle(cur).display.startsWith("inline")) cur = cur.parentElement;
  return cur;
}

/** 文節の切れ目に印を入れる、と決める画面の幅（jp-wrap.css と同じ 640px 未満） */
const NARROW = "(width < 40rem)";

/** hydration が済んでいない文字があったとき、もう一度見に行くまでの時間（ミリ秒）と、見に行く回数の上限（合わせて約30秒） */
const RETRY_MS = 500;
const RETRY_MAX = 60;

/**
 * React が、この要素・文字の hydration を済ませたか（＝もう ZWSP を入れても、React の「文字の比べ合わせ」と食い違わないか）。
 *
 * React は hydration を済ませた要素と文字に、名前が「__reactFiber$」で始まる印のプロパティを付けます
 * （React の中の決まりで、公開された機能ではありません。もし将来この名前が変わったら、ここは false を返すだけになり、
 * iPhone で文節の折り返しが効かなくなる（ふつうの折り返しに戻る）だけで、画面が壊れることはありません）。
 *
 * @param node 調べる要素か文字
 * @returns 印が付いていれば true
 */
function hasReactMark(node: Node): boolean {
  return Object.keys(node).some((k) => k.startsWith("__reactFiber$"));
}

/**
 * この文字（テキストノード）は、React の hydration が済んでいるか。
 *
 * 次のどちらかなら「済んでいる」とします。
 *   ・文字そのものに印がある（<p>あ<b>い</b></p> の「あ」のように、ほかの要素と並んだ文字は、文字ごとに印が付く）
 *   ・すぐ外の要素に印があり、その要素の中身がこの文字だけ（<h2>見出し</h2> のように中身が文字だけのときは、
 *     React は文字には印を付けず、要素の印を付ける前に中身の文字を比べ終えている）
 * 「外の要素に印があれば済み」とだけにしないのは、<p> の中に直接 <Suspense> があると、<p> は済んでいても、
 * <Suspense> の中の文字はまだ済んでいないことがあるからです。
 * React が作っていない文字（ほかのスクリプトが入れたものなど）は、いつまでも false になり、触りません。
 *
 * @param t 調べる文字
 * @returns 済んでいれば true
 */
function isHydrated(t: Text): boolean {
  if (hasReactMark(t)) return true;
  const el = t.parentElement;
  return !!el && el.childNodes.length === 1 && hasReactMark(el);
}

/**
 * 印を入れる部品。各アプリの layout.tsx に1つ置く。画面には何も出さない。
 *
 * @returns null（画面には何も出さない）
 */
export function JpPhrase() {
  useEffect(() => {
    // Chrome など、CSS だけで文節の折り返しができるブラウザでは何もしない
    if (typeof CSS !== "undefined" && CSS.supports("word-break", "auto-phrase")) return;
    if (!window.matchMedia(NARROW).matches) return;

    let stopped = false;
    let observer: MutationObserver | null = null;
    /** もう一度見に行く予約を取り消す（start の中で中身を入れる。部品が消えるときに呼ぶ） */
    let clearRetry = () => {};
    /** 自分で入れた後の文字（これと同じなら、もう一度は処理しない。監視が自分の書き換えにも反応するため） */
    const done = new WeakMap<Text, string>();

    /** コピーした文字から ZWSP を取り除く */
    const onCopy = (e: ClipboardEvent) => {
      const s = window.getSelection()?.toString() ?? "";
      if (!s.includes(ZWSP) || !e.clipboardData) return;
      e.clipboardData.setData("text/plain", stripPhraseBreaks(s));
      e.preventDefault();
    };

    const start = async () => {
      // BudouX（日本語のモデル）は、ここで初めて読み込む（Chrome・PC では読み込まない）
      const { Parser, jaModel } = await import("budoux");
      if (stopped) return;
      const parser = new Parser(jaModel);
      const parse = (s: string) => parser.parse(s);

      /*
        テキストノード1つに印を入れる（短い文字のときだけ）。

        ■ 印（data-jp）を付ける場所（2026-12-05 に直した）
          data-jp を付けたところは word-break: keep-all になり、ZWSP（と句読点）の位置でしか折り返さなくなります。
          そのため、ZWSP を入れていない長い文に data-jp が付くと、「，」「。」のところでしか折り返せず、
          iPhone で問題文が読点ごとに不自然に改行されました（開発者の報告。AIB の1問ずつの画面）。
          原因は2つありました。
            1. 見出し・リンクなど（ALWAYS）の短い文字が、長い段落の「中の一部」（インライン）のとき、
               その外側の長い段落そのものに data-jp を付けていた
            2. 1問ずつの画面のように、同じ段落の文字が「短い文 → 長い文」に入れ替わったとき、前に付けた data-jp が残っていた
          そこで、
            ・ALWAYS の中の文字は、段落ではなく ALWAYS の要素そのものに data-jp を付ける
            ・段落の文字が長くなったら、その段落の data-jp を外し、前に入れた ZWSP も取り除く

        受け取る値：t 調べる文字
        返す値：React の hydration がまだで、今回は飛ばしたときだけ true（あとでもう一度見に行く目印）
      */
      const fix = (t: Text): boolean => {
        const el = t.parentElement;
        if (!el || done.get(t) === t.data || el.closest(SKIP)) return false;
        // hydration が済むまでは触らない（ファイルの先頭の「■ hydration を待つ理由」）。done にも入れず、次に見に来たときに処理する
        if (!isHydrated(t)) return true;
        done.set(t, t.data);
        const always = el.closest(ALWAYS);
        const block = blockOf(el);
        const short = !!always || (block.textContent ?? "").replaceAll(ZWSP, "").length <= SHORT_LIMIT;
        if (!short) {
          // 長い文：ふつうの折り返しに戻す（前に短かったときの印が残らないように）
          block.removeAttribute("data-jp");
          const plain = stripPhraseBreaks(t.data);
          if (plain !== t.data) t.data = plain;
          done.set(t, t.data);
          return false;
        }
        const next = insertPhraseBreaks(t.data, parse);
        if (next !== t.data) t.data = next;
        done.set(t, t.data);
        // 印は、ALWAYS の要素か（長い段落の中のリンクなどでも、段落全体には付けない）、短い段落そのものに付ける
        const target = always ?? block;
        if (!target.hasAttribute("data-jp")) target.setAttribute("data-jp", "");
        return false;
      };

      /*
        hydration がまだで飛ばした文字があったら、RETRY_MS あとにページ全体をもう一度見る（RETRY_MAX 回まで）。
        済んだ文字は done に入っているので、2回目からは、まだの文字だけが実際に処理されます。
        上限を決めているのは、React が作っていない文字（ずっと「まだ」のまま）があっても、見に行き続けないようにするためです。
      */
      let retries = 0;
      let retryTimer: number | undefined;
      const retryLater = () => {
        if (retryTimer !== undefined || retries >= RETRY_MAX) return;
        retryTimer = window.setTimeout(() => {
          retryTimer = undefined;
          retries += 1;
          if (!stopped) fixAll(document.body);
        }, RETRY_MS);
      };
      clearRetry = () => window.clearTimeout(retryTimer);

      /** ある場所より下の、すべてのテキストノードに印を入れる（hydration がまだの文字があれば、あとでもう一度） */
      const fixAll = (root: Node) => {
        let waiting = false;
        if (root.nodeType === Node.TEXT_NODE) waiting = fix(root as Text);
        else {
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) if (fix(n as Text)) waiting = true;
        }
        if (waiting) retryLater();
      };

      fixAll(document.body);
      document.documentElement.classList.add("jp-phrase-polyfill");

      // あとから変わった文字にも入れる。まとめて1回で処理するため、次の描画の前（requestAnimationFrame）まで待つ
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
      document.addEventListener("copy", onCopy);
    };

    /*
      ページの読み込み（load）が終わってから始める。BudouX の読み込みと最初の処理で、ページの表示を遅らせないため。
      hydration が済んだかどうかは、これでは保証されないので、文字ごとに isHydrated で確かめる。
    */
    const begin = () => window.setTimeout(() => void start(), 0);
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      stopped = true;
      observer?.disconnect();
      clearRetry();
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("load", begin);
    };
  }, []);
  return null;
}
