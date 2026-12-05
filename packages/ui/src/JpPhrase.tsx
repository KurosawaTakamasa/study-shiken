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
      どの文字の間でも折り返し、最後の行に1〜2文字だけ落ちるのは CSS の text-wrap: pretty で防ぎます。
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
    ・React が画面を組み立て終わる（hydration ＝ サーバーで作った HTML に、ブラウザ側の動きをつなぐこと）前に文字を変えると、
      「サーバーの HTML と違う」とエラーになるので、ページの読み込みが終わってから始める。
*/

import { useEffect } from "react";

import { insertPhraseBreaks, stripPhraseBreaks, ZWSP } from "./jp-phrase";

/** この中の文字は触らない（入力欄・プログラム・選択肢など） */
const SKIP = "pre,code,kbd,samp,script,style,noscript,textarea,input,select,option,svg,[contenteditable],.jp-text";

/** 長さに関係なく、いつも文節で折り返すもの（短い文字が入るところ） */
const ALWAYS = "h1,h2,h3,h4,h5,h6,summary,legend,button,a,label,dt,th,[role=tab]";

/** これ以下の文字数のかたまりは「短い文字」として、文節で折り返す（スマホの1行は15〜20文字ほど。4行くらいまで） */
const SHORT_LIMIT = 60;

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
      */
      const fix = (t: Text) => {
        const el = t.parentElement;
        if (!el || done.get(t) === t.data || el.closest(SKIP)) return;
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
          return;
        }
        const next = insertPhraseBreaks(t.data, parse);
        if (next !== t.data) t.data = next;
        done.set(t, t.data);
        // 印は、ALWAYS の要素か（長い段落の中のリンクなどでも、段落全体には付けない）、短い段落そのものに付ける
        const target = always ?? block;
        if (!target.hasAttribute("data-jp")) target.setAttribute("data-jp", "");
      };
      /** ある場所より下の、すべてのテキストノードに印を入れる */
      const fixAll = (root: Node) => {
        if (root.nodeType === Node.TEXT_NODE) return fix(root as Text);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) fix(n as Text);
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

    // ページの読み込みが終わってから始める（上の「安全のための決まり」の hydration のため）
    const begin = () => window.setTimeout(() => void start(), 0);
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      stopped = true;
      observer?.disconnect();
      document.removeEventListener("copy", onCopy);
      window.removeEventListener("load", begin);
    };
  }, []);
  return null;
}
