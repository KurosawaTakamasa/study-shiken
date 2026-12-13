/*
  ================================================================
  擬似言語の実行エンジン：外から渡されたクラスの定義を読む
  ================================================================
  問題プールでは、クラスの宣言はプログラムの中に書かれず、問題文の表や文章で説明されます。
  そこで、クラスの定義を「実行の設定」（RunOptions の classes。形は types.ts の PseudoClassDef）として
  外から渡せるようにしています。

  このファイルは、その外から渡された定義を、プログラムの中の「クラス: 名前」の宣言と同じ形
  （ast.ts の ClassDecl）に直します。同じ形にそろえておくと、実行する側（interpreter.ts）は、
  クラスがどちらで定義されたかを気にせずに済みます。

  ■ 渡された定義を、そのまま信じない
    定義は、画面の担当や問題の担当が JSON で手書きします。TypeScript の型の確認は、JSON の中身までは
    届かないので、項目の書き忘れや名前の打ちまちがいが、そのまま入ってくることがあります。
    ここで1つずつ確かめて、「どのクラスの、どこが、どうおかしいか」を日本語で知らせます。
*/

import type { ClassDecl, Expr, Procedure, TypeRef } from "./ast";
import { fail, PseudoFailure } from "./errors";
import { tokenize } from "./lexer";
import { parseProgram, parseSubclassMethods, parseTypeText } from "./parser";
import type { PseudoClassDef, PseudoValue } from "./types";

/**
 * 設定の誤りを知らせる。
 * 設定はプログラムの外にあり、行番号がないので、プログラムの先頭（1行目）のエラーとして返します
 * （設定の globals の誤りと同じ扱い。interpreter.ts の checkPresetGlobals）。
 */
function configError(text: string): never {
  return fail("runtime", 1, `設定で渡したクラスの定義（classes）に誤りがあります。${text}`);
}

/**
 * 名前として使える文字列か（半角の英字か _ で始まり、英字・数字・_ が続く。lexer.ts の名前の決まりと同じ）。
 * /^…$/ は正規表現（文字の並びの型を表す書き方）で、「先頭から末尾までがこの型に合うか」を調べています。
 * __proto__ は、JavaScript のオブジェクトで特別な意味をもつ名前なので、メンバ変数の名前には使えないようにします
 * （メンバ変数の値は、名前をキーにしたオブジェクトに入れるため。types.ts の PseudoInstance の fields）。
 */
function isName(text: unknown): text is string {
  return typeof text === "string" && /^[A-Za-z_][A-Za-z0-9_]*$/.test(text) && text !== "__proto__";
}

/**
 * 型を表す文字列（例："整数型"、"Alarmの配列"）を、型（TypeRef）に直す。
 *
 * @param text 型の文字列
 * @param where エラーの文に出す場所（例：「クラス Sensor のメンバ変数 listeners」）
 */
function toType(text: unknown, where: string): TypeRef {
  if (typeof text === "string") {
    try {
      const type = parseTypeText(tokenize(text));
      if (type) return type;
    } catch (e) {
      // 字句解析の失敗（分からない文字など）は、下の文にまとめて知らせる。それ以外（プログラムの不具合）は上に伝える
      if (!(e instanceof PseudoFailure)) throw e;
    }
  }
  return configError(`${where}の型（type）は、"整数型" "文字列型" "ListElement" "Alarmの配列" のように書きます`);
}

/**
 * メンバ変数の最初の値（init）を、式（AST）に直す。
 * 式にしておくと、インスタンスを作るたびに計算し直すので、配列の初期値（[]）を
 * インスタンスどうしで共有してしまうことがありません（プログラムの中の「← 初期値」と同じ扱いになります）。
 *
 * @param value 最初の値（数・文字列・true/false・null・それらの配列）
 * @param where エラーの文に出す場所
 */
function toExpr(value: PseudoValue, where: string): Expr {
  if (value === null) return { kind: "undef", line: 1 };
  if (typeof value === "number") return { kind: "num", value, line: 1 };
  if (typeof value === "string") return { kind: "str", value, line: 1 };
  if (typeof value === "boolean") return { kind: "bool", value, line: 1 };
  if (Array.isArray(value)) {
    return { kind: "arrayLit", elements: value.map((element) => toExpr(element, where)), line: 1 };
  }
  return configError(`${where}の最初の値（init）には、数・文字列・true/false・配列だけを書けます`);
}

/**
 * メソッドを擬似言語で書いた文字列（methods）を読んで、手続・関数の一覧にする。
 * プログラムを読むのと同じ字句解析・構文解析を使います（eval などで JavaScript として実行することはしません）。
 *
 * @param className クラスの名前（エラーの文に出す）
 * @param source メソッドを書いた文字列
 * @param hasParent 親のあるクラスか。true なら、中の「super(…)」「super.名前(…)」を親クラスの呼出しとして読む
 */
function parseMethods(className: string, source: string, hasParent: boolean): Procedure[] {
  try {
    const tokens = tokenize(source);
    const program = hasParent ? parseSubclassMethods(tokens) : parseProgram(tokens);
    if (program.topLevel.length > 0 || program.classes.length > 0) {
      const line = program.topLevel[0]?.line ?? program.classes[0].line;
      fail("syntax", line, "メソッドの外に文があります。methods には「○add(整数型: n)」のような手続・関数だけを書きます");
    }
    return program.procedures;
  } catch (e) {
    if (!(e instanceof PseudoFailure)) throw e;
    // 文法の誤りの文は「3行目：…」で始まる。それが methods の中の行であることが分かるように書き足す
    return configError(`クラス ${className} のメソッド（methods）の ${e.detail.message}`);
  }
}

/**
 * 外から渡されたクラスの定義1つを、ClassDecl に直す。
 *
 * @param def 外から渡された定義（JSON で書かれたもの。形が正しいとは限らない）
 */
function toClassDecl(def: PseudoClassDef): ClassDecl {
  if (!isName(def.name)) {
    return configError(`クラスの名前（name）は、半角の英字で始まる名前にします（${JSON.stringify(def.name)} になっています）`);
  }
  const className = def.name;
  if (!Array.isArray(def.fields)) {
    return configError(`クラス ${className} のメンバ変数（fields）は、配列で書きます（メンバ変数がなければ []）`);
  }

  const declared: ClassDecl = {
    name: className,
    fields: [],
    ctor: null,
    autoCtor: null,
    methods: [],
    external: true,
    line: 1,
  };

  // 親クラス（継承するときだけ。2026-12-13 に追加）。
  // ここでは名前の形だけを確かめる。その名前のクラスが本当にあるか・たどると輪にならないかは、プログラムの中の
  // クラスも合わせて見ないと分からないので、実行の準備のとき（interpreter.ts の checkInheritance）に確かめる
  if (def.parent !== undefined) {
    if (!isName(def.parent)) {
      return configError(`クラス ${className} の親クラス（parent）は、クラスの名前で書きます（${JSON.stringify(def.parent)} になっています）`);
    }
    if (def.parent === className) {
      return configError(`クラス ${className} の親クラス（parent）が、自分自身になっています`);
    }
    declared.parent = def.parent;
  }
  const hasParent = declared.parent !== undefined;

  // メンバ変数
  for (const field of def.fields) {
    if (!isName(field.name)) {
      return configError(`クラス ${className} のメンバ変数の名前（name）は、半角の英字で始まる名前にします`);
    }
    if (declared.fields.some((f) => f.name === field.name)) {
      return configError(`クラス ${className} のメンバ変数 ${field.name} が2回書かれています`);
    }
    const where = `クラス ${className} のメンバ変数 ${field.name} `;
    declared.fields.push({
      name: field.name,
      type: toType(field.type, where),
      init: field.init === undefined ? null : toExpr(field.init, where),
      line: 1,
    });
  }

  // メソッド（クラスと同じ名前の手続は、コンストラクタ）
  if (def.methods !== undefined) {
    if (typeof def.methods !== "string") {
      return configError(`クラス ${className} のメソッド（methods）は、擬似言語のプログラムを文字列で書きます`);
    }
    for (const procedure of parseMethods(className, def.methods, hasParent)) {
      if (procedure.name === className) {
        if (procedure.returnType) {
          return configError(`クラス ${className} のコンストラクタ（○${className}(…)）には、戻り値の型を書きません`);
        }
        declared.ctor = procedure;
      } else if (declared.fields.some((f) => f.name === procedure.name)) {
        return configError(`クラス ${className} で、${procedure.name} という名前がメンバ変数とメソッドの両方に使われています`);
      } else {
        declared.methods.push(procedure);
      }
    }
  }

  // コンストラクタの引数（引数の値を、決まったメンバ変数に入れるだけのコンストラクタ）
  if (def.constructorParams !== undefined) {
    if (!Array.isArray(def.constructorParams)) {
      return configError(`クラス ${className} のコンストラクタの引数（constructorParams）は、配列で書きます`);
    }
    if (declared.ctor) {
      return configError(
        `クラス ${className} のコンストラクタが、constructorParams と methods の「○${className}(…)」の両方に書かれています（どちらか一方にします）`,
      );
    }
    declared.autoCtor = def.constructorParams.map((param) => {
      if (!isName(param.name)) {
        return configError(`クラス ${className} のコンストラクタの引数の名前（name）は、半角の英字で始まる名前にします`);
      }
      // 親のあるクラスでは、入れる先が「親から引き継いだメンバ変数」のこともある。親の中身はここでは分からないので、
      // そのときの確かめは、実行の準備のとき（interpreter.ts の checkInheritance）に回す
      if (!hasParent && !declared.fields.some((f) => f.name === param.field)) {
        return configError(
          `クラス ${className} のコンストラクタの引数 ${param.name} を入れる先（field）の ${JSON.stringify(param.field)} は、このクラスのメンバ変数にありません`,
        );
      }
      const type = toType(param.type, `クラス ${className} のコンストラクタの引数 ${param.name} `);
      return { name: param.name, type, field: param.field };
    });
  }

  return declared;
}

/**
 * 外から渡されたクラスの定義（RunOptions の classes）を、ClassDecl の一覧に直す。
 *
 * @param defs 外から渡された定義。省略されたときは undefined
 * @returns ClassDecl の一覧（渡されていなければ、空の配列）
 * 形がおかしいときは PseudoFailure を投げます（入口の runPseudo が受け止めて、エラーとして返します）。
 */
export function readClassDefs(defs: PseudoClassDef[] | undefined): ClassDecl[] {
  if (defs === undefined) return [];
  if (!Array.isArray(defs)) return configError("classes は、クラスの定義を並べた配列で書きます");
  return defs.map(toClassDecl);
}
