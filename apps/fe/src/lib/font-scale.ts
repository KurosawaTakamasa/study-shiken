/*
  ================================================================
  useFontScale：問題文の文字の大きさを読み書きするフック（M5）
  ================================================================
  解答画面・1問ずつモード・結果画面で、同じ文字の大きさを使うための部品です。
  docs/spec/03-features.md 2-2。

  ■ どこに保存するか
    - だれでも：このブラウザの localStorage（src/lib/guest-storage.ts の loadFontScale・saveFontScale）
    - ログイン中の人は、それに加えてサーバーの UserSettings にも保存する（updateMySettings）
      → 別のパソコンやスマホでログインしても、同じ大きさで表示できるようにするため

  ■ 読むとき
    1. ブラウザで表示が始まるまでは 100（標準）を返す
       （サーバーには localStorage もログイン情報もないので、最初の表示を「どこでも同じ値」にそろえ、
        サーバーとブラウザで表示が食い違う〈ハイドレーションのエラー〉のを防ぐため）
    2. 表示が始まったら、localStorage の値を使う（すぐ読めるので、まずこれで表示する）
    3. ログイン中なら、サーバーの値を読みに行き、あればそれに切り替える（localStorage にも入れておく）

  ■ 変えるとき
    localStorage にはすぐ保存し、サーバーには「少し待ってから、最後の値だけ」送ります（デバウンス）。
    デバウンス（debounce）＝ 続けて何度も起きる操作を、落ち着いてから1回だけ処理するしくみ。
    スライダーを動かすと、1秒の間に何回も値が変わるので、そのたびに送ると API を呼びすぎるためです。
    サーバーへの保存に失敗しても、画面の操作は止めません（localStorage には保存できているため）。
*/

import { useEffect, useRef, useState } from "react";

import { fetchMySettings, isSignedIn, saveFontScaleSetting } from "@/lib/api";
import { FONT_SCALE_MAX, FONT_SCALE_MIN, loadFontScale, saveFontScale } from "@/lib/guest-storage";
import { useMounted } from "@/lib/use-mounted";

/** 最後に変えてから、サーバーに送るまでに待つ時間（ミリ秒） */
const SAVE_DELAY_MS = 800;

/*
  今サーバーに送っている途中の保存（モジュールの中で1つだけ持つ変数）。
  画面を移ったとき、前の画面の保存が終わる前に次の画面がサーバーの値を読むと、
  古い値が返ってきて、変えたばかりの大きさが元に戻ってしまいます。
  そこで、読む前にこの保存が終わるのを待ちます。
*/
let saving: Promise<void> = Promise.resolve();

/**
 * サーバーに文字の大きさを保存する（ログイン中のときだけ）。失敗しても例外は出さない。
 *
 * @param scale 保存する文字の大きさ（%）
 */
function sendToServer(scale: number): void {
  saving = (async () => {
    try {
      if (await isSignedIn()) await saveFontScaleSetting(scale);
    } catch (e) {
      // 保存できなくても、このブラウザ（localStorage）には残っているので、画面の操作は続けられる
      console.warn("文字の大きさをサーバーに保存できませんでした", e);
    }
  })();
}

/**
 * ログイン中なら、サーバーに保存してある文字の大きさを読む。
 *
 * @returns サーバーの値。ログインしていない・保存していない・読めなかった・範囲の外なら null
 */
async function loadFromServer(): Promise<number | null> {
  try {
    await saving; // 送っている途中の保存があれば、終わるのを待つ（古い値を読まないため）
    if (!(await isSignedIn())) return null;
    const { fontScale } = await fetchMySettings();
    // サーバーでも確かめて保存していますが、念のため、範囲の外の値は使わない
    if (fontScale === null || !Number.isInteger(fontScale)) return null;
    return fontScale >= FONT_SCALE_MIN && fontScale <= FONT_SCALE_MAX ? fontScale : null;
  } catch {
    return null; // 読めなくても、localStorage の値で表示を続ける
  }
}

/**
 * 文字の大きさ（%）と、変える関数を返す。
 * ブラウザで表示が始まるまでは 100（標準）を返す（サーバーとブラウザで表示が食い違わないように）。
 *
 * @returns [今の大きさ, 大きさを変える関数（localStorage と、ログイン中ならサーバーにも保存する）]
 */
export function useFontScale(): [number, (scale: number) => void] {
  const mounted = useMounted();
  const [changed, setChanged] = useState<number | null>(null); // この画面で変えた値（変えていなければ null）
  const [fromServer, setFromServer] = useState<number | null>(null); // サーバーから読んだ値（なければ null）
  const scale = changed ?? fromServer ?? (mounted ? loadFontScale() : 100);

  /*
    useRef ＝ 再表示（レンダリング）をまたいで値を覚えておく箱。中身を変えても再表示は起きない。
    ここでは「まだ送っていない値」と「デバウンスのタイマー」を覚えておきます。
    userChanged は、サーバーの値が届く前に利用者が大きさを変えていたら、
    サーバーの（古い）値で上書きしないようにするための印です。
  */
  const pending = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userChanged = useRef(false);

  // 最初に1回だけ：ログイン中なら、サーバーの値を読む
  useEffect(() => {
    let cancelled = false; // 読み終わる前に画面を離れたら、結果を使わない
    void loadFromServer().then((value) => {
      if (cancelled || value === null || userChanged.current) return;
      saveFontScale(value); // 次からは、読み込みを待たずにこの値で表示できるように
      setFromServer(value);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  /*
    画面を離れるとき：待っている途中の値があれば、待たずにすぐ送る。
    （送らずに捨てると、スライダーを動かしてすぐ画面を移ったときに、サーバーに保存されないため）
  */
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
      if (pending.current !== null) sendToServer(pending.current);
      pending.current = null;
    };
  }, []);

  /**
   * 文字の大きさを変える。すぐに表示と localStorage に反映し、サーバーへは少し待ってから送る。
   *
   * @param next 新しい文字の大きさ（%）
   */
  function update(next: number) {
    userChanged.current = true;
    setChanged(next);
    saveFontScale(next);

    // 前のタイマーを取り消して、待ち直す（最後の値だけを送るため）
    pending.current = next;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      if (pending.current !== null) sendToServer(pending.current);
      pending.current = null;
    }, SAVE_DELAY_MS);
  }

  return [scale, update];
}
