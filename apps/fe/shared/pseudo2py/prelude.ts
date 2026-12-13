/*
  ================================================================
  擬似言語 → Python の翻訳：訳した Python の先頭に置く「補助の関数」
  ================================================================
  擬似言語と Python では、同じ計算でも結果や表示が違うところがあります。

    ・余り　　… 擬似言語（このアプリの実行エンジン）の「−7 mod 2」は −1（符号は割られる数に合わせる）。
                Python の「-7 % 2」は 1（符号は割る数に合わせる）。
    ・出力　　… 擬似言語は true / false / 未定義 / {1, 2, 3} と出力する。
                Python の print は True / False / None / [1, 2, 3] と出力する。
                実数も、擬似言語は「4」「0.3」（有効数字 10 桁に丸める）、Python は「4.0」「0.30000000000000004」。

  訳した Python を python3 で動かした出力が、もとの擬似言語をこのアプリで動かした出力と同じになるように、
  違いを埋める小さな関数を Python で書いて、訳したプログラムの先頭に置きます。
  置くのは、そのプログラムで実際に使うものだけです（整数と文字列だけを出力するプログラムには、何も置きません）。
  関数の中身は、実行エンジン（shared/pseudo/values.ts の formatValue・formatNumber と、
  interpreter.ts の mod の計算）と同じ結果になるように書いています。
*/

/** 補助の関数の名前。利用者の変数と重ならないように、emitter.ts の「使えない名前」にも入れています */
export const TO_TEXT = "to_text";
export const REMAINDER = "remainder";

/**
 * 余りの関数（Python のコード。1行ずつの配列）。
 * abs(a) % abs(b) で大きさを求めてから、符号を a に合わせます。整数でも実数でも、エンジンと同じ値になります。
 */
export const REMAINDER_LINES: string[] = [
  `def ${REMAINDER}(a, b):`,
  "    # 擬似言語の「a mod b」「a ÷ b の余り」。余りの符号を、割られる数 a に合わせる（-7 と 2 なら -1）。",
  "    # Python の a % b は、割る数 b に合わせる（-7 % 2 は 1）ので、負の数では結果が変わる",
  "    r = abs(a) % abs(b)",
  "    return -r if a < 0 else r",
];

/**
 * 値を「出力する」と同じ形の文字列にする関数（Python のコード）。
 *   nested … 配列やインスタンスの中の値なら True（中の文字列は " で囲む。数の 1 と文字の "1" を見分けるため）
 *   path   … いま書いている途中の配列・インスタンス（自分自身を指す循環で、止まらなくならないように）
 * 配列は先頭の 20 個まで、インスタンスの入れ子は 3 段まで（エンジンと同じ決まり）。
 */
export const TO_TEXT_LINES: string[] = [
  `def ${TO_TEXT}(value, nested=False, path=()):`,
  "    # 値を、擬似言語の「出力する」と同じ形の文字列にする（true / false / 未定義 / {1, 2, 3} など）",
  "    if value is None:",
  '        return "未定義"',
  "    if isinstance(value, bool):",
  '        return "true" if value else "false"',
  "    if isinstance(value, int):",
  "        return str(value)",
  "    if isinstance(value, float):",
  '        value = float(f"{value:.10g}")  # 有効数字 10 桁に丸める（0.1 + 0.2 を 0.3 と出すため）',
  "        if value.is_integer():",
  "            return str(int(value))  # 4.0 は 4 と出す",
  "        text = repr(value)",
  '        if "e" in text:  # とても小さい数の書き方を、擬似言語の側にそろえる',
  '            text = f"{value:.16f}".rstrip("0") if abs(value) >= 1e-6 else text.replace("e-0", "e-")',
  "        return text",
  "    if isinstance(value, str):",
  "        return f'\"{value}\"' if nested else value",
  "    if isinstance(value, list):",
  "        if any(value is outer for outer in path):",
  '            return "{…}"',
  `        parts = [${TO_TEXT}(v, True, path + (value,)) for v in value[:20]]`,
  "        if len(value) > 20:",
  '            parts.append(f"…（全部で{len(value)}個）")',
  '        return "{" + ", ".join(parts) + "}"',
  "    # ここまでのどれでもなければ、クラスのインスタンス：クラス名{メンバ変数: 値, …}",
  "    name = type(value).__name__",
  "    depth = sum(1 for outer in path if not isinstance(outer, list))",
  "    if depth >= 3 or any(value is outer for outer in path):",
  '        return name + "{…}"',
  `    members = [f"{key}: {${TO_TEXT}(v, True, path + (value,))}" for key, v in vars(value).items()]`,
  '    return name + "{" + ", ".join(members) + "}"',
];
