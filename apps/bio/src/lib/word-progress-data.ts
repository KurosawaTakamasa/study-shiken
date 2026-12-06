/*
  ================================================================
  用語を覚えた記録の項目の名前と、純粋な読み方（G-6 で word-progress.ts から分けた）
  ================================================================
  localStorage には触りません。API の Worker（apps/api。ブラウザの window がない場所）も、
  src/lib/backup-spec.ts を通してこのファイルを読むためです。
  localStorage の説明と、読み書きする関数は src/lib/word-progress.ts にあります（word-progress.ts は、このファイルの中身もそのまま出しています）。
*/

import { sanitizeProgress, type Progress } from "@study-shiken/bio-core/spaced";

/** localStorage の項目の名前 */
export const WORDS_KEY = "study-shiken-bio-words-v1";

/**
 * 保存されていた文字を、記録として読む（純粋な関数。localStorage がなくても単体テストできる）。
 *
 * @param raw localStorage から読んだ文字（なければ null）
 * @param known 今のデータにある用語の slug（ない用語の記録は捨てる）
 */
export function parseProgress(raw: string | null, known?: ReadonlySet<string>): Progress {
  if (!raw) return {};
  try {
    return sanitizeProgress(JSON.parse(raw), known);
  } catch {
    return {};
  }
}
