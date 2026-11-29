/*
  ================================================================
  フォントのファイルに、その文字が入っているかを調べる（用語の SNS 用の画像〈OGP 画像〉のため）
  ================================================================
  SNS 用の画像は、src/assets/fonts の Noto Sans JP（よく使う漢字〈JIS 第1水準〉とかなだけを入れた、小さくしたもの）で描きます。
  入っていない字（第2水準の漢字など）を描くと「□」になってしまうので、用語の名前のすべての字がフォントにあるかを先に調べ、
  ない字があれば、用語の名前を出さない画像にします（src/lib/word-og-image.tsx）。

  ■ しくみ（TrueType のフォントの cmap 表）
    フォントのファイル（.ttf）の中には、「文字の番号（Unicode）→ 字の形の番号（グリフ）」の対応表（cmap）があります。
    この表を読んで、文字の番号に字の形がある（0 でない）かを確かめます。
    よく使われる2つの形（format 4 ＝ よく使う範囲だけ、format 12 ＝ すべての範囲）を読みます。
    外の道具（ライブラリ）を足さずに済むよう、必要なところだけを自分で読んでいます。
*/

/**
 * フォントのファイルから、入っている文字の番号の集まりを作る。
 *
 * @param buf フォントのファイルの中身
 * @returns 入っている文字の番号（Unicode）の集まり
 */
export function fontCodePoints(buf: Uint8Array): Set<number> {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const numTables = v.getUint16(4);
  let cmap = -1;
  // 表の一覧（1つ16バイト：名前4・確かめの値4・場所4・長さ4）から、cmap の場所を探す
  for (let i = 0; i < numTables; i++) {
    const rec = 12 + i * 16;
    const tag = String.fromCharCode(v.getUint8(rec), v.getUint8(rec + 1), v.getUint8(rec + 2), v.getUint8(rec + 3));
    if (tag === "cmap") cmap = v.getUint32(rec + 8);
  }
  const out = new Set<number>();
  if (cmap < 0) return out;

  // cmap の中の小さな表の一覧から、Windows の Unicode の表（3,10 ＝ format 12、3,1 ＝ format 4）を選ぶ
  const n = v.getUint16(cmap + 2);
  let f12 = -1;
  let f4 = -1;
  for (let i = 0; i < n; i++) {
    const rec = cmap + 4 + i * 8;
    const platform = v.getUint16(rec);
    const encoding = v.getUint16(rec + 2);
    const off = cmap + v.getUint32(rec + 4);
    const format = v.getUint16(off);
    if (platform === 3 && encoding === 10 && format === 12) f12 = off;
    if (platform === 3 && encoding === 1 && format === 4) f4 = off;
  }

  if (f12 >= 0) {
    // format 12：「最初の文字・最後の文字・最初のグリフ」の組の並び
    const groups = v.getUint32(f12 + 12);
    for (let g = 0; g < groups; g++) {
      const rec = f12 + 16 + g * 12;
      const start = v.getUint32(rec);
      const end = v.getUint32(rec + 4);
      const glyph = v.getUint32(rec + 8);
      for (let c = start; c <= end; c++) if (glyph + (c - start) !== 0) out.add(c);
    }
    return out;
  }

  if (f4 >= 0) {
    // format 4：範囲（segment）ごとに、終わり・始まり・ずらす数・グリフの並びの場所 を持つ
    const segCount = v.getUint16(f4 + 6) / 2;
    const ends = f4 + 14;
    const starts = ends + segCount * 2 + 2;
    const deltas = starts + segCount * 2;
    const ranges = deltas + segCount * 2;
    for (let s = 0; s < segCount; s++) {
      const end = v.getUint16(ends + s * 2);
      const start = v.getUint16(starts + s * 2);
      const delta = v.getInt16(deltas + s * 2);
      const rangeAt = ranges + s * 2;
      const rangeOffset = v.getUint16(rangeAt);
      for (let c = start; c <= end && c !== 0xffff; c++) {
        let glyph: number;
        if (rangeOffset === 0) glyph = (c + delta) & 0xffff;
        else {
          const at = rangeAt + rangeOffset + (c - start) * 2;
          const raw = v.getUint16(at);
          glyph = raw === 0 ? 0 : (raw + delta) & 0xffff;
        }
        if (glyph !== 0) out.add(c);
      }
    }
  }
  return out;
}

/**
 * 文のすべての字が、フォントに入っているか。
 *
 * @param text 調べる文
 * @param points フォントに入っている文字の番号（fontCodePoints の結果）
 */
export function covers(text: string, points: ReadonlySet<number>): boolean {
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    // 空白は字の形がなくても描ける（すき間になるだけ）
    if (c !== 0x20 && c !== 0x3000 && !points.has(c)) return false;
  }
  return true;
}
