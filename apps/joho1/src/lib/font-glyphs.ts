/*
  ================================================================
  フォントのファイルに、ある字が入っているかを調べる（SNS 用の画像〈OGP 画像〉のため）
  ================================================================
  用語・論点のページの SNS 用の画像は、同梱のフォント（src/assets/fonts/ の Noto Sans JP。よく使う漢字〈JIS 第1水準〉とかなだけを入れたもの）
  で文字を描きます。入っていない字（第2水準の漢字・「Ⅰ」など）を描くと「□」になってしまうので、
  描く前にこの関数で調べ、入っていない字があるときは別の書き方にします（src/lib/og-label-image.tsx）。

  ■ フォントのファイルのしくみ（TrueType）
    ファイルの頭に「表（テーブル）の目次」があり、その中の cmap という表に「文字の番号（Unicode）→ 形の番号（グリフ）」の対応が入っています。
    形の番号が 0 の字は「その字の形がない」という意味です。ここでは cmap の中の、よく使われる2つの形式
    （format 4 ＝ よく使う範囲の字、format 12 ＝ すべての範囲の字）だけを読みます。
    数はすべて「ビッグエンディアン」（大きい桁が先）で並んでいるので、DataView の getUint16 などで読みます（既定がビッグエンディアン）。

  サーバー（ビルドのとき）でだけ使います。利用者の入力は読みません（このサイトのフォントのファイルだけ）。
*/

/**
 * フォントのファイルから、入っている字の番号（Unicode）の集まりを作る。
 *
 * @param data フォントのファイルの中身（TrueType。.ttf）
 * @returns 入っている字の判定をする関数（字の番号を受け取り、入っていれば true）
 */
export function glyphChecker(data: Uint8Array): (codePoint: number) => boolean {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  // 表の目次：4バイトめから表の数、12バイトめから1つ16バイトずつ（名前4・検査用の数4・場所4・長さ4）
  const numTables = view.getUint16(4);
  let cmap = -1;
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    const tag = String.fromCharCode(view.getUint8(rec), view.getUint8(rec + 1), view.getUint8(rec + 2), view.getUint8(rec + 3));
    if (tag === "cmap") cmap = view.getUint32(rec + 8);
  }
  if (cmap < 0) return () => false;

  // cmap の中の「対応表」を探す。format 12 があればそれを、なければ format 4 を使う
  const count = view.getUint16(cmap + 2);
  let f4 = -1;
  let f12 = -1;
  for (let i = 0; i < count; i++) {
    const rec = cmap + 4 + i * 8;
    const sub = cmap + view.getUint32(rec + 4);
    const format = view.getUint16(sub);
    if (format === 12 && f12 < 0) f12 = sub;
    if (format === 4 && f4 < 0) f4 = sub;
  }

  if (f12 >= 0) {
    // format 12：字の番号の「始め・終わり・最初の形の番号」の組（12バイト）が並ぶ
    const groups = view.getUint32(f12 + 12);
    const ranges: [number, number][] = [];
    for (let i = 0; i < groups; i++) {
      const g = f12 + 16 + i * 12;
      ranges.push([view.getUint32(g), view.getUint32(g + 4)]);
    }
    return (cp) => ranges.some(([s, e]) => cp >= s && cp <= e);
  }
  if (f4 < 0) return () => false;

  // format 4：区間（segment）ごとに、終わり・始め・足す数・別の表への場所 の4つの並びがある
  const segX2 = view.getUint16(f4 + 6);
  const endAt = f4 + 14;
  const startAt = endAt + segX2 + 2; // 終わりの並びのあとに、2バイトの空き（reservedPad）
  const deltaAt = startAt + segX2;
  const rangeAt = deltaAt + segX2;
  return (cp) => {
    if (cp > 0xffff) return false;
    for (let i = 0; i < segX2 / 2; i++) {
      const end = view.getUint16(endAt + i * 2);
      if (cp > end) continue;
      const start = view.getUint16(startAt + i * 2);
      if (cp < start) return false;
      const delta = view.getUint16(deltaAt + i * 2);
      const rangeOffset = view.getUint16(rangeAt + i * 2);
      if (rangeOffset === 0) return ((cp + delta) & 0xffff) !== 0;
      const glyphAt = rangeAt + i * 2 + rangeOffset + (cp - start) * 2;
      const glyph = view.getUint16(glyphAt);
      return glyph !== 0;
    }
    return false;
  };
}

/**
 * 文字の中で、フォントに入っていない字を返す（空白・改行は数えない）。
 *
 * @param text 調べる文字
 * @param has glyphChecker が返した関数
 * @returns 入っていない字の並び（重なりなし）
 */
export function missingGlyphs(text: string, has: (codePoint: number) => boolean): string[] {
  const out = new Set<string>();
  for (const ch of text) {
    if (/\s/.test(ch)) continue;
    if (!has(ch.codePointAt(0)!)) out.add(ch);
  }
  return [...out];
}
