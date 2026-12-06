/*
  ================================================================
  共通テスト（情報Ⅰ・生物）の記録をアカウントに保存するときの決まり（G-6。docs/spec/17-growth.md 4-5）
  ================================================================
  情報Ⅰ・生物のサイトの記録は、ふだんは端末の中（localStorage）にだけあります。
  利用者が「アカウントに保存」を押したときだけ、その記録を D1 の KyotsuRecord の表に写します（routes/kyotsu.ts）。
  このファイルには、表を読み書きしない「純粋な」決まり（どのサイト・どのキーを受け付けるか、大きさの上限、
  届いた記録の確かめ方と、保存してある記録との合わせ方）を置きます。

  ■ 画面と同じ決まりを使う
    どのキーを受け付けるか・中身をどう確かめるか・どう合わせるかは、画面のファイルの書き出し・読み込み（G-1）と同じものを、
    そのまま読み込んで使います（apps/joho1・apps/bio の src/lib/backup-spec.ts。中身は packages/single-core/src/backup.ts）。
    サーバーと画面で決まりを2か所に書くと、片方だけ直したときに食い違い、「保存できたのに読み込めない」が起きるためです。

  ■ 届いた記録は信じない（セキュリティ）
    画面から届く記録は、開発者ツールなどでだれでも書きかえて送れます。そこで、
      1. site は "joho1"・"bio" の2つだけ
      2. キーは、そのサイトの扱い方（backup-spec.ts）にある3つだけ（ほかのキーが1つでもあれば断る）
      3. 大きさは 1件（1キー）256KB・1サイトの合計 1MB まで（とても大きい記録で、D1 を埋められないように）
      4. 中身は、画面が localStorage を読むときと同じ parse で確かめ、形の違う要素は捨ててから保存する
    の順に確かめます。
*/

import { BIO_BACKUP } from "../../../bio/src/lib/backup-spec";
import { JOHO1_BACKUP } from "../../../joho1/src/lib/backup-spec";
import type { BackupKeySpec, BackupSpec } from "@study-shiken/single-core/backup";

import { ApiError } from "./errors";

/** 受け付けるサイト */
export const KYOTSU_SITES = ["joho1", "bio"] as const;
export type KyotsuSite = (typeof KYOTSU_SITES)[number];

/** サイト → 扱い方（どのキーを・どう確かめ・どう合わせるか） */
const SPECS: Record<KyotsuSite, BackupSpec> = { joho1: JOHO1_BACKUP, bio: BIO_BACKUP };

/** 1件（1キー）の大きさの上限（バイト）。記録の上限〈回 100件・1問ずつ 2000件・用語 数百語〉でも1キー 0.15MB ほど */
export const MAX_KYOTSU_RECORD_BYTES = 256 * 1024;
/** 1サイトの合計の大きさの上限（バイト）。G-1 のファイルの上限（MAX_BACKUP_BYTES）と同じ */
export const MAX_KYOTSU_TOTAL_BYTES = 1024 * 1024;
/**
 * 保存の操作の本文の上限（文字数）。合計の上限 1MB に、JSON の飾り（キーの名前・括弧など）の分を少し足したもの。
 * 文字数で先に大まかに断り、正しい大きさ（バイト）は、キーごとに数え直す。
 */
export const MAX_KYOTSU_BODY_LENGTH = MAX_KYOTSU_TOTAL_BYTES + 64 * 1024;

/** 画面に返す、キーごとの数（「回の記録 12件」など。BackupCount と同じ形） */
export type KyotsuCount = { key: string; label: string; unit: string; count: number };

/**
 * 文字列の大きさを、UTF-8 のバイト数で数える（日本語は1文字が3バイトになるので、文字数ではなくバイト数で数える）。
 *
 * @param text 文字列
 * @returns バイト数
 */
export function byteLength(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

/**
 * 届いた site を確かめ、そのサイトの扱い方を返す。
 *
 * @param site 届いた値
 * @returns サイトの名前と扱い方
 * @throws ApiError(400) 知らないサイト
 */
export function specFor(site: unknown): { site: KyotsuSite; spec: BackupSpec } {
  if (typeof site !== "string" || !(KYOTSU_SITES as readonly string[]).includes(site)) {
    throw new ApiError(400, "サイトの指定が正しくありません");
  }
  return { site: site as KyotsuSite, spec: SPECS[site as KyotsuSite] };
}

/**
 * 扱い方から、キーの名前で1つのキーの扱い方を探す。
 *
 * @param spec サイトの扱い方
 * @param key キーの名前
 * @returns キーの扱い方。知らないキーなら undefined
 */
// any ＝ キーごとに中身の形が違うので、ここでは形を決めない（BackupSpec の keys と同じ理由）
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function keySpecOf(spec: BackupSpec, key: string): BackupKeySpec<any> | undefined {
  return spec.keys.find((k) => k.key === key);
}

/**
 * 届いた記録（キー → 中身）を確かめ、parse で形を整えた中身を返す（まだ合わせない）。
 *
 * @param spec サイトの扱い方
 * @param records 届いた records（本文のまま。何が入っているか分からない）
 * @returns キー → 形を整えた中身（届いたキーだけ）
 * @throws ApiError(400) まとまりでない・空・知らないキーがある／ApiError(413) 大きすぎる
 */
export function parseIncoming(spec: BackupSpec, records: unknown): Map<string, unknown> {
  if (records === null || typeof records !== "object" || Array.isArray(records)) {
    throw new ApiError(400, "保存する記録の形が正しくありません");
  }
  const entries = Object.entries(records as Record<string, unknown>);
  if (entries.length === 0) throw new ApiError(400, "保存する記録がありません");

  const out = new Map<string, unknown>();
  let total = 0;
  for (const [key, value] of entries) {
    const k = keySpecOf(spec, key);
    // 知らないキーは捨てずに断る（画面のふつうの使い方では送られないので、送られてきたら何かがおかしいため）
    if (!k) throw new ApiError(400, "保存できない種類の記録が含まれています");
    const text = JSON.stringify(value) ?? "null";
    const bytes = byteLength(text);
    if (bytes > MAX_KYOTSU_RECORD_BYTES) throw new ApiError(413, "記録が大きすぎるため、保存できませんでした");
    total += bytes;
    // parse は localStorage の「文字」を受け取る関数なので、文字にして渡す（画面と同じ関数をそのまま使うため）
    out.set(key, k.parse(text));
  }
  if (total > MAX_KYOTSU_TOTAL_BYTES) throw new ApiError(413, "記録が大きすぎるため、保存できませんでした");
  return out;
}

/**
 * 保存してある記録と、届いた記録を合わせ、表に書く中身（キー → JSON の文字列）と、保存したあとの数を作る。
 *
 * ■ 保存も「合わせる」にする理由
 *   2台の端末（家のパソコンとスマホなど）から交互に保存したとき、あとの保存で前の端末の記録が消えないようにするためです。
 *   合わせ方は、ファイルの読み込みの「合わせる」と同じ決まり（同じ記録は重ねない・新しい順に上限まで など）です。
 *
 * @param spec サイトの扱い方
 * @param stored 表にある記録（キー → JSON の文字列）
 * @param incoming parseIncoming の結果
 * @returns writes … キー → 表に書く JSON の文字列（届いたキーだけ）、counts … 保存したあとのキーごとの数（扱い方の並びの順）
 * @throws ApiError(413) 合わせたあとの大きさが上限を超える
 */
export function mergeForSave(
  spec: BackupSpec,
  stored: ReadonlyMap<string, string>,
  incoming: ReadonlyMap<string, unknown>,
): { writes: Map<string, string>; counts: KyotsuCount[] } {
  const writes = new Map<string, string>();
  const counts: KyotsuCount[] = [];
  let total = 0;
  for (const k of spec.keys) {
    const base = k.parse(stored.get(k.key) ?? null);
    const value = incoming.has(k.key) ? k.merge(base, incoming.get(k.key)) : base;
    const text = JSON.stringify(value);
    const bytes = byteLength(text);
    if (bytes > MAX_KYOTSU_RECORD_BYTES) throw new ApiError(413, "記録が大きすぎるため、保存できませんでした");
    total += bytes;
    if (incoming.has(k.key)) writes.set(k.key, text);
    counts.push({ key: k.key, label: k.label, unit: k.unit, count: k.count(value) });
  }
  if (total > MAX_KYOTSU_TOTAL_BYTES) throw new ApiError(413, "記録が大きすぎるため、保存できませんでした");
  return { writes, counts };
}

/**
 * 表から読んだ記録を、画面に返す形（キー → 中身）にする。知らないキーの行は返さない
 * （キーの一覧を減らしたあとに、古い行が残っていても返さないため）。
 *
 * @param spec サイトの扱い方
 * @param rows 表の行（key と payload）
 * @returns records … キー → 中身、counts … キーごとの数
 */
export function toResponse(spec: BackupSpec, rows: readonly { key: string; payload: string }[]): { records: Record<string, unknown>; counts: KyotsuCount[] } {
  const records: Record<string, unknown> = {};
  const counts: KyotsuCount[] = [];
  for (const k of spec.keys) {
    const row = rows.find((r) => r.key === k.key);
    if (!row) continue;
    // 表の payload は保存のときに parse で整えたものだが、念のためもう一度 parse を通す（壊れていても 500 にしない）
    const value = k.parse(row.payload);
    records[k.key] = value;
    counts.push({ key: k.key, label: k.label, unit: k.unit, count: k.count(value) });
  }
  return { records, counts };
}
