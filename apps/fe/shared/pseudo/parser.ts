/*
  ================================================================
  擬似言語の実行エンジン：構文解析（parser）
  ================================================================
  構文解析とは、トークン（単語）の並びを、プログラムの構造（AST。ast.ts）に組み立てる処理です。
  ここで「endif がない」「かっこが閉じていない」などの文法の誤りを見つけます。

  ■ 方法：再帰下降構文解析
    文法の規則1つにつき関数を1つ作り、関数が関数を呼ぶ形で読み進める方法です。
    たとえば if 文を読む関数は、条件を読む関数（式）と、中身を読む関数（文の並び）を呼びます。
    中身にまた if 文があれば、同じ関数がもう一度呼ばれます（再帰）。
    特別な道具なしで書けて、読めば文法がそのまま分かるので、この方法にしています。

  ■ 文法の根拠
    (1) IPA「擬似言語の記述形式」（docs/research/fe-kamoku-b-facts-2026-11-14.md の 6 にまとめ）
        宣言、代入、if / elseif / else / endif、while / endwhile、do 〜 while、for / endfor、
        演算子の優先順位、配列、未定義、注釈。
    (2) 問題プールの本文（content/questions/body の 160 問のプログラム）の実際の書き方
        記述形式が「各問題の中で示される」としている for の制御記述や、出力・配列の操作などの
        日本語で書く部分は、問題プールで使われている形に合わせています（各関数のコメントに実例の問題番号）。

  ■ 演算子の優先順位（IPA の記述形式の表。上ほど先に計算する）
      1. ( )  .（メンバ）  [ ]（配列の要素）  手続・関数の呼出し
      2. not  ＋  －（単項：値1つに付ける）
      3. ×  ÷  mod
         （累乗「a の b 乗」は記述形式の表にない。このアプリでは 1 と同じ「後ろに付くもの」として、× より先に計算する）
      4. ＋  －
      5. ≠  ≦  ≧  ＜  ＝  ＞
      6. and
      7. or
    優先順位の低いものを読む関数が、高いものを読む関数を呼ぶ形（parseOr → parseAnd → … → parsePrimary）に
    すると、できあがる木は自然に「優先順位の高い演算が下（先に計算）」になります。

  ■ 手続・関数の中身の範囲
    記述形式には手続の終わりを表す語（endfunction など）がありません。
    そこで、○ の行より右に字下げされた行を「中身」とし、字下げが ○ と同じかそれより左に戻ったら
    「中身の終わり」とします（問題プールのプログラムは、すべてこの形で書かれています）。

  ■ クラスの宣言（このアプリで決めた書き方）
    IPA の記述形式には、クラスを宣言する書き方の決まりがありません。問題プールでも、クラスはプログラムの
    中には書かれず、問題文の表で「メンバ変数 val（整数型）」「コンストラクタ ListElement(整数型: v)」
    「メソッド add(整数型: n)」のように説明されます。そこで、その表をそのまま字下げして並べた形に決めました。

        クラス: Counter
          整数型: value ← 0            ← メンバ変数（ふつうの変数の宣言と同じ書き方。初期値は省略できる）
          ○Counter(整数型: v)          ← コンストラクタ（クラスと同じ名前の手続。省略できる）
            value ← v
          ○add(整数型: n)              ← メソッド（ふつうの手続・関数と同じ書き方）
            value ← value + n

    決めた理由：
      ・「クラス:」は「大域:」と同じ「語 + :」の形にして、すでにある書き方とそろえた
      ・範囲は、手続・関数の中身と同じく字下げで決める（終わりを表す語を新しく増やさない）
      ・メンバ変数とメソッドは、すでに知っている「変数の宣言」「○ の手続・関数」と同じ書き方にして、
        新しく覚えることを「クラス: 名前」の1行だけにした
      ・コンストラクタは、問題プールの表の書き方（Point(整数型: x0, 整数型: y0)）に合わせて、クラスと同じ名前にした
    メソッドとコンストラクタの中では、自分のメンバ変数を名前だけ（value）で読み書きできます
    （問題プールの説明「value に n を加える」と同じ言い方になるように）。

  ■ クラスの継承（このアプリで決めた書き方。2026-12-13 に追加）
    継承＝すでにあるクラス（親クラス）のメンバ変数・メソッドを引き継いで、新しいクラス（子クラス）を作ること。
    IPA の記述形式には、継承の書き方の決まりもありません。そこで、クラスの名前のあとに、かっこで親を書く形に決めました。

        クラス: Animal
          文字列型: name
          ○Animal(文字列型: n)
            name ← n
          ○文字列型: voice()
            return "…"
          ○show()
            name + "：" + voice() を出力する

        クラス: Dog（Animal を継承）      ← Dog は Animal の子クラス（半角のかっこ (Animal を継承) でも、「継承する」でもよい）
          整数型: tricks ← 0             ← 子クラスで足すメンバ変数
          ○Dog(文字列型: n, 整数型: t)
            super(n)                     ← 親クラスのコンストラクタを呼ぶ
            tricks ← t
          ○文字列型: voice()             ← 親と同じ名前のメソッドを書くと、上書き（オーバーライド）になる
            return "ワン"
          ○show()
            super.show()                 ← 親クラスのメソッドを呼ぶ（上書きする前の show）
            tricks を出力する

    決めた理由：
      ・「クラス: 名前」の1行に、かっこの説明を足すだけにした。継承しないクラスの書き方は、何も変わらない
        （「クラス: 名前」のあとは行の終わり、という今までの文法と食い違わない。かっこがあるときだけ親を読む）
      ・「（Animal を継承）」は、問題文や教科書の言い方「クラス Dog は，クラス Animal を継承する」を、そのまま
        かっこに入れた形。記号（: や < や extends）を新しく覚えなくても、読めば意味が分かる
      ・かっこは、日本語の文の中で自然に打てる全角「（ ）」と、半角「( )」のどちらでもよい（lexer.ts が同じ記号にそろえる）
      ・親クラスの呼出しは super にした。Java・Python など、授業で習う言語がどれも super を使っていて、
        Python との相互の変換（super().__init__(n) ⇔ super(n)、super().show() ⇔ super.show()）でも1対1に対応する。
        「親クラス名(n)」という書き方にしなかったのは、それがすでに「親クラスのインスタンスを新しく作る」
        という意味で使われているため（ListElement(5) と同じ形）
      ・super を特別に読むのは、親のあるクラスのメソッド・コンストラクタの中だけ。それ以外の場所では、
        今までどおり、ふつうの名前として読む（今まで動いていたプログラムの意味を変えないため）
    実行のときの決まり（引き継ぎ・上書き・多態）は、interpreter.ts の先頭の「クラスの継承」に書いてあります。
*/

import type { BinaryOp, ClassDecl, Expr, IfBranch, Procedure, Program, Stmt, TypeRef } from "./ast";
import { fail, PseudoFailure } from "./errors";
import type { Token } from "./lexer";

/** 基本の型の名前（これ以外で型の位置に書かれた名前は、クラスの名前として扱う） */
const BASE_TYPES = ["整数型", "実数型", "文字型", "文字列型", "論理型"];

/** ブロック（if・while・for の中身）を閉じたり区切ったりする語。対応が合わないときのエラーの判定に使う */
const BLOCK_END_WORDS = ["elseif", "else", "endif", "endwhile", "endfor"];

/** 記号の比較演算子 → AST の演算子 */
const RELATIONAL_OPS: Record<string, BinaryOp> = {
  "=": "=",
  "≠": "≠",
  "<": "<",
  "≦": "≦",
  ">": ">",
  "≧": "≧",
};

/**
 * トークンの並びを読んで、プログラムの構造（AST）を作る。
 *
 * @param tokens tokenize() の結果
 * @returns プログラム全体（手続・関数の外の文と、手続・関数の一覧）
 * 文法の誤りがあれば PseudoFailure（kind: "syntax"）を投げます。
 */
export function parseProgram(tokens: Token[]): Program {
  return new Parser(tokens).parseProgram();
}

/**
 * 親のあるクラスのメソッドを書いた文字列（設定の classes の methods）を読む。
 * parseProgram との違いは、どの手続・関数の中でも「super(…)」「super.名前(…)」を、親クラスの呼出しとして読むことです
 * （プログラムの中の「クラス: Dog（Animal を継承）」の中身を読むときと同じ扱い。classes.ts から使います）。
 *
 * @param tokens メソッドを書いた文字列を tokenize() した結果
 */
export function parseSubclassMethods(tokens: Token[]): Program {
  return new Parser(tokens, true).parseProgram();
}

/**
 * 型だけが書かれた文字列（例：「整数型」「ListElement」「Alarmの配列」）を読む。
 * 設定で外から渡されたクラスの定義（classes.ts）で、メンバ変数や引数の型を読むのに使います。
 *
 * @param tokens 型の文字列を tokenize() した結果
 * @returns 型。型として読めないとき（型のあとに余分な語があるときを含む）は null
 */
export function parseTypeText(tokens: Token[]): TypeRef | null {
  return new Parser(tokens).parseTypeOnly();
}

/**
 * 構文解析の本体。
 * 「いま何番目のトークンを見ているか（pos）」を覚えておく必要があるので、クラス（データと関数をまとめたもの）にしています。
 */
class Parser {
  private readonly tokens: Token[];
  /** いま見ているトークンの位置 */
  private pos = 0;
  /** いま読んでいる場所が、繰返し（while・do・for）の何重目の中か。「繰返し処理を終了する」が使えるかの確認用 */
  private loopDepth = 0;
  /** 「改行を出力する」を読んだか（Program の lineOutput になる。2026-12-13 に追加） */
  private usesNewline = false;
  /**
   * いま読んでいる場所で、super を「親クラスの呼出し」として読むか。
   * 親のあるクラスの中身を読んでいる間だけ true にします（parseClass）。それ以外では false のままなので、
   * super という名前の変数や手続を使っているプログラムがあっても、今までどおりに読めます。
   */
  private superAllowed: boolean;

  /**
   * @param tokens tokenize() の結果
   * @param superAllowed はじめから super を親クラスの呼出しとして読むか（parseSubclassMethods だけが true にする）
   */
  constructor(tokens: Token[], superAllowed = false) {
    this.tokens = tokens;
    this.superAllowed = superAllowed;
  }

  // ---------------------------------------------------------------
  // トークンを見る・進めるための小さな関数
  // ---------------------------------------------------------------

  /** いま見ているトークン（offset を指定すると、その分だけ先のトークン）。終わりを越えたら eof を返す */
  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  /** いまのトークンを返して、1つ先へ進む */
  private next(): Token {
    const token = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    return token;
  }

  /** いま（または offset 先）のトークンが、指定の記号か */
  private isSym(text: string, offset = 0): boolean {
    const token = this.peek(offset);
    return token.kind === "sym" && token.text === text;
  }

  /** いま（または offset 先）のトークンが、指定の日本語の語句か */
  private isJp(text: string, offset = 0): boolean {
    const token = this.peek(offset);
    return token.kind === "jp" && token.text === text;
  }

  /** いま（または offset 先）のトークンが、指定の英語の予約語か */
  private isKw(text: string, offset = 0): boolean {
    const token = this.peek(offset);
    return token.kind === "kw" && token.text === text;
  }

  /** トークンを、エラーメッセージに出す言い方にする */
  private describe(token: Token): string {
    if (token.kind === "newline") return "行の終わり";
    if (token.kind === "eof") return "プログラムの終わり";
    if (token.kind === "str") return `"${token.text}"`;
    return `「${token.text}」`;
  }

  /** 文法の誤りとして投げる（行と桁は、指定したトークンの位置） */
  private error(token: Token, text: string): never {
    return fail("syntax", token.line, text, token.column);
  }

  /** 指定の記号があることを確かめて進む。なければエラー */
  private expectSym(text: string, context: string): Token {
    if (!this.isSym(text)) {
      const token = this.peek();
      this.error(token, `${context}「${text}」が必要ですが、${this.describe(token)}があります`);
    }
    return this.next();
  }

  /** 指定の日本語の語句があることを確かめて進む。なければエラー */
  private expectJp(text: string, context: string): Token {
    if (!this.isJp(text)) {
      const token = this.peek();
      this.error(token, `${context}「${text}」が必要ですが、${this.describe(token)}があります`);
    }
    return this.next();
  }

  /**
   * 閉じかっこがあることを確かめて進む。
   * なければ「開いたかっこの行」を示してエラーにします（閉じ忘れは、開いた場所を見るほうが直しやすいため）。
   */
  private expectClose(open: Token, close: string): void {
    if (!this.isSym(close)) {
      const token = this.peek();
      fail(
        "syntax",
        open.line,
        `「${open.text}」に対応する「${close}」がありません（${this.describe(token)}の手前で必要です）`,
        open.column,
      );
    }
    this.next();
  }

  /** 名前（変数・手続などの名前）を読む。なければエラー */
  private expectIdent(what: string): Token {
    const token = this.peek();
    if (token.kind === "kw") {
      this.error(token, `「${token.text}」は決まった意味のある語なので、${what}には使えません`);
    }
    if (token.kind !== "ident") {
      this.error(token, `${what}が必要ですが、${this.describe(token)}があります`);
    }
    return this.next();
  }

  /** 改行を読み飛ばす（空行や、文と文の間） */
  private skipNewlines(): void {
    while (this.peek().kind === "newline") this.next();
  }

  /** 文の終わり（改行かプログラムの終わり）であることを確かめる。余分な語があればエラー */
  private endOfStatement(): void {
    const token = this.peek();
    if (token.kind === "eof") return;
    if (token.kind !== "newline") {
      this.error(token, `行の終わりに余分な${this.describe(token)}があります（1行に1つの文を書きます）`);
    }
    this.next();
  }

  // ---------------------------------------------------------------
  // プログラム全体・手続と関数
  // ---------------------------------------------------------------

  /** プログラム全体を読む：○ で始まれば手続・関数、「クラス」で始まればクラスの宣言、それ以外は手続・関数の外の文 */
  parseProgram(): Program {
    const program: Program = { topLevel: [], procedures: [], classes: [] };
    for (;;) {
      this.skipNewlines();
      const token = this.peek();
      if (token.kind === "eof") break;
      if (this.isJp("クラス")) {
        const declared = this.parseClass();
        if (program.classes.some((c) => c.name === declared.name)) {
          fail("syntax", declared.line, `クラス ${declared.name} が2回宣言されています`);
        }
        program.classes.push(declared);
        continue;
      }
      if (this.isSym("○")) {
        const procedure = this.parseProcedure();
        if (program.procedures.some((p) => p.name === procedure.name)) {
          /*
            問題文では、別々のクラスの同じ名前のメソッドを、1つのプログラムに「// クラス Source のメソッド」のような
            注釈を付けて並べることがある（alg-0249）。そのまま貼ると、ここで止まるので、クラスごとに分けて書く方法を添える
            （2026-12-13 に追加）
          */
          fail(
            "syntax",
            procedure.line,
            `手続・関数 ${procedure.name} が2回宣言されています。別々のクラスのメソッドなら、「クラス: 名前」の行の下に字下げして、クラスごとに分けて書きます`,
          );
        }
        program.procedures.push(procedure);
        continue;
      }
      this.rejectStrayBlockEnd(token);
      program.topLevel.push(this.parseStatement(false));
    }
    // クラスと手続・関数に同じ名前があると、「ListElement(5)」がインスタンスを作るのか、手続を呼ぶのか、分からなくなる。
    // 実行する前に分かる誤りなので、文法の誤りとして知らせる（設定で渡したクラスとの重なりは、実行の準備のときに調べる）
    for (const declared of program.classes) {
      if (program.procedures.some((p) => p.name === declared.name)) {
        fail("syntax", declared.line, `${declared.name} という名前が、クラスと手続・関数の両方に使われています`);
      }
    }
    // 「改行を出力する」があるときだけ印を付ける（ないプログラムの Program の形は、今までと変えない）
    if (this.usesNewline) program.lineOutput = true;
    return program;
  }

  /**
   * クラスの宣言を読む（書き方と、そう決めた理由は、ファイルの先頭の「クラスの宣言」「クラスの継承」を参照）。
   *   クラス: 名前                       … 継承するときは「クラス: 名前（親の名前 を継承）」
   *     型: メンバ変数 [← 初期値]        … 何行でも
   *     ○名前(型: 引数, …)              … コンストラクタ（クラスと同じ名前。1つまで）
   *     ○[戻り値の型:] メソッド名(…)     … 何個でも
   * 「クラス」の行より右に字下げされた行が続く間を、クラスの中身とします（手続・関数の中身と同じ決め方）。
   */
  private parseClass(): ClassDecl {
    const mark = this.next(); // クラス
    this.expectSym(":", "クラスの宣言は「クラス: ListElement」のように書きます。「クラス」のあとに");
    const name = this.expectIdent("クラスの名前");

    // 継承：「（親の名前 を継承）」。かっこがなければ、継承しないクラス（今までどおり）
    let parent: Token | null = null;
    if (this.isSym("(")) {
      const open = this.next();
      const hint = "継承は「クラス: Dog（Animal を継承）」のように書きます。";
      parent = this.expectIdent(`${hint}親クラスの名前`);
      if (parent.text === name.text) {
        this.error(parent, `クラス ${name.text} は、自分自身を継承できません（かっこの中には、親クラスの名前を書きます）`);
      }
      this.expectJp("を", `${hint}親クラスの名前のあとに`);
      if (!this.isJp("継承") && !this.isJp("継承する")) {
        const token = this.peek();
        this.error(token, `${hint}「を」のあとに「継承」が必要ですが、${this.describe(token)}があります`);
      }
      this.next();
      this.expectClose(open, ")");
    }
    this.endOfStatement();

    const declared: ClassDecl = {
      name: name.text,
      fields: [],
      ctor: null,
      autoCtor: null,
      methods: [],
      external: false,
      line: mark.line,
    };
    // parent は、継承するときだけ置く（継承しないクラスの ClassDecl を、今までとまったく同じ形にしておくため）
    if (parent) declared.parent = parent.text;
    // 親のあるクラスの中身を読む間だけ、super を親クラスの呼出しとして読む（読み終わったら、もとに戻す）
    const outerSuperAllowed = this.superAllowed;
    this.superAllowed = parent !== null;
    /**
     * メンバ変数とメソッドで、同じ名前が2回出てきたらエラーにする（p.x がどちらを指すか分からなくなるため）。
     * __proto__ という名前も使えないようにする（セキュリティ）。JavaScript のオブジェクトで特別な意味をもつ名前で、
     * メンバ変数の値は名前をキーにしたオブジェクトに入れるためです。設定で外から渡すクラスの決まり
     * （classes.ts の isName）とそろえています。実行する側でも、この名前で困らない作りにしてあります（interpreter.ts の emptyFields）
     */
    const rejectDuplicate = (memberName: string, line: number) => {
      if (memberName === "__proto__") fail("syntax", line, "__proto__ は、メンバ変数・メソッドの名前には使えません");
      const used = declared.fields.some((f) => f.name === memberName) || declared.methods.some((m) => m.name === memberName);
      if (used) fail("syntax", line, `クラス ${name.text} の中で、${memberName} という名前が2回使われています`);
    };

    for (;;) {
      this.skipNewlines();
      const token = this.peek();
      if (token.kind === "eof" || token.column <= mark.column) break;

      if (this.isSym("○")) {
        const procedure = this.parseProcedure();
        if (procedure.name === name.text) {
          // クラスと同じ名前の手続＝コンストラクタ
          if (declared.ctor) fail("syntax", procedure.line, `クラス ${name.text} のコンストラクタが2回書かれています`);
          if (procedure.returnType) {
            fail("syntax", procedure.line, `コンストラクタ（クラスと同じ名前の手続）には、戻り値の型を書きません（「○${name.text}(…)」と書きます）`);
          }
          declared.ctor = procedure;
        } else {
          rejectDuplicate(procedure.name, procedure.line);
          declared.methods.push(procedure);
        }
        continue;
      }

      if (this.isTypeStart()) {
        // メンバ変数：ふつうの変数の宣言と同じ書き方なので、同じ関数で読んで、名前・型・初期値を取り出す
        const stmt = this.parseDeclaration(false, token);
        if (stmt.kind !== "decl") continue;
        for (const item of stmt.items) {
          rejectDuplicate(item.name, stmt.line);
          declared.fields.push({ name: item.name, type: stmt.type, init: item.init, line: stmt.line });
        }
        continue;
      }

      this.error(
        token,
        "クラスの中には、メンバ変数の宣言（例：「整数型: val」）と、メソッド（○ で始まる手続・関数）だけを書けます",
      );
    }

    this.superAllowed = outerSuperAllowed;

    // 中身が空のクラスは、字下げの忘れのことが多いので知らせる。
    // ただし、継承したクラスは、親から引き継いだものだけで成り立つので、中身がなくてもよい
    if (declared.fields.length === 0 && declared.methods.length === 0 && !declared.ctor && !parent) {
      fail(
        "syntax",
        mark.line,
        `クラス ${name.text} の中身がありません。メンバ変数やメソッドは、「クラス:」の行より右に字下げ（行の先頭に空白）して書きます`,
        mark.column,
      );
    }
    return declared;
  }

  /** 対応する if・while・for がないのに endif などが出てきたら、エラーにする */
  private rejectStrayBlockEnd(token: Token): void {
    if (token.kind === "kw" && BLOCK_END_WORDS.includes(token.text)) {
      const opener = token.text === "endwhile" ? "while" : token.text === "endfor" ? "for" : "if";
      this.error(token, `「${token.text}」に対応する ${opener} がありません`);
    }
  }

  /**
   * 手続・関数の宣言を読む。
   *   ○手続名(型: 引数, …)          … 値を返さない「手続」
   *   ○戻り値の型: 関数名(型: 引数, …) … 値を返す「関数」
   * 根拠：IPA の記述形式「○手続名又は関数名」。型と引数の書き方は問題プールの実例
   *       （例：alg-0022「○整数型: gcd(整数型: a, 整数型: b)」、alg-0012「○add(整数型: x)」）。
   */
  private parseProcedure(): Procedure {
    const mark = this.next(); // ○
    this.loopDepth = 0;

    // 戻り値の型があるか（「型: 名前(」の形か）を、先読みして確かめる
    let returnType: TypeRef | null = null;
    if (this.isTypeStart()) {
      returnType = this.parseType();
      this.expectSym(":", "戻り値の型のあとに");
    }
    const name = this.expectIdent("手続・関数の名前");
    const open = this.expectSym("(", `手続・関数 ${name.text} の名前のあとに`);

    // 引数：「型: 名前」を「,」で区切って並べる（引数がなければ、すぐ「)」）
    const params: Procedure["params"] = [];
    if (!this.isSym(")")) {
      for (;;) {
        if (!this.isTypeStart()) {
          this.error(this.peek(), "引数は「整数型: n」のように、型と名前を「:」で区切って書きます");
        }
        const type = this.parseType();
        this.expectSym(":", "引数の型のあとに");
        const param = this.expectIdent("引数の名前");
        if (params.some((p) => p.name === param.text)) {
          this.error(param, `引数 ${param.text} が2回書かれています`);
        }
        params.push({ name: param.text, type });
        if (!this.isSym(",")) break;
        this.next();
      }
    }
    this.expectClose(open, ")");
    this.endOfStatement();

    // 中身：○ の行より右に字下げされた行が続く間
    const body: Stmt[] = [];
    for (;;) {
      this.skipNewlines();
      const token = this.peek();
      if (token.kind === "eof" || this.isSym("○") || token.column <= mark.column) break;
      this.rejectStrayBlockEnd(token);
      body.push(this.parseStatement(true));
    }
    if (body.length === 0) {
      fail(
        "syntax",
        mark.line,
        `手続・関数 ${name.text} の中身がありません。中身の行は、○ の行より右に字下げ（行の先頭に空白）して書きます`,
        mark.column,
      );
    }
    return { name: name.text, params, returnType, body, line: mark.line };
  }

  // ---------------------------------------------------------------
  // 型
  // ---------------------------------------------------------------

  /**
   * 型だけを読む（parseTypeText の本体）。
   * 型で始まっていない、または型のあとに余分な語があるときは null を返します。
   */
  parseTypeOnly(): TypeRef | null {
    this.skipNewlines();
    const first = this.peek();
    const startsWithType = (first.kind === "jp" && BASE_TYPES.includes(first.text)) || first.kind === "ident";
    if (!startsWithType) return null;
    const type = this.parseType();
    this.skipNewlines();
    return this.peek().kind === "eof" ? type : null;
  }

  /**
   * いまの位置から型が始まるか（＝宣言の始まりか）を、進まずに確かめる。
   *   整数型 … のような基本の型で始まる
   *   Name: …         クラスの型（例：ListElement: p）
   *   Nameの配列: …    クラスの配列（例：Orderの配列: orders。alg-0141）
   *   Name型: … ／ Name型の配列: …   クラスの名前に「型」を付けた形（alg-0226「Visitor型の配列: roster」。2026-12-13 に追加）
   */
  private isTypeStart(): boolean {
    const token = this.peek();
    if (token.kind === "jp" && BASE_TYPES.includes(token.text)) return true;
    if (token.kind !== "ident") return false;
    // クラスの名前のあとの「型」は、あってもなくてもよい。あるときは、そのぶん1つ先から「:」や「の配列」を探す
    const at = this.isJp("型", 1) ? 2 : 1;
    if (this.isSym(":", at)) return true;
    return this.isJp("の", at) && (this.isJp("配列", at + 1) || this.isJp("二次元配列", at + 1)) && this.isSym(":", at + 2);
  }

  /**
   * 型を読む。
   *   整数型 ／ 整数型の配列 ／ 整数型の二次元配列 ／ 整数型配列の配列（alg-0040 など。配列を要素にもつ配列）
   * 「〜の二次元配列」と「〜配列の配列」は、どちらも「配列の配列」として同じに扱います
   * （行ごとに長さが違ってもよい。グラフの隣接リスト {{2, 3}, {4}, {}} のような実例があるため）。
   */
  private parseType(): TypeRef {
    const first = this.next();
    const base = first.text;
    let shape: TypeRef["shape"] = "scalar";
    let text = base;
    // クラスの名前のあとの「型」（Visitor型）：「整数型」「文字列型」にそろえた書き方。意味は「Visitor」と同じなので、
    // base（クラスの名前）には入れず、表示用の text にだけ残す（問題プールに実例：alg-0226、alg-0228）
    if (first.kind === "ident" && this.isJp("型")) {
      this.next();
      text += "型";
    }
    if (this.isJp("配列") && this.isJp("の", 1) && this.isJp("配列", 2)) {
      // 整数型配列の配列
      this.next();
      this.next();
      this.next();
      shape = "array2";
      text += "配列の配列";
    } else if (this.isJp("の") && this.isJp("配列", 1)) {
      this.next();
      this.next();
      shape = "array";
      text += "の配列";
      if (this.isJp("の") && this.isJp("配列", 1)) {
        // 整数型の配列の配列
        this.next();
        this.next();
        shape = "array2";
        text += "の配列";
      }
    } else if (this.isJp("の") && this.isJp("二次元配列", 1)) {
      this.next();
      this.next();
      shape = "array2";
      text += "の二次元配列";
    }
    return { base, shape, text };
  }

  // ---------------------------------------------------------------
  // 文
  // ---------------------------------------------------------------

  /**
   * 文を1つ読む。最初のトークンで、どの種類の文かを決める。
   *
   * @param inProcedure 手続・関数の中なら true（「大域:」は外にしか書けないので、その確認に使う）
   */
  private parseStatement(inProcedure: boolean): Stmt {
    const token = this.peek();

    if (token.kind === "kw") {
      switch (token.text) {
        case "if":
          return this.parseIf(inProcedure);
        case "while":
          return this.parseWhile(inProcedure);
        case "do":
          return this.parseDoWhile(inProcedure);
        case "for":
          return this.parseFor(inProcedure);
        case "return":
          return this.parseReturn();
        default:
          break;
      }
    }

    // 繰返し処理を終了する（alg-0066 など。いちばん内側の繰返しを抜ける）
    if (this.isJp("繰返し処理を終了する") || this.isJp("繰り返し処理を終了する")) {
      this.next();
      if (this.loopDepth === 0) {
        this.error(token, "「繰返し処理を終了する」は、while・do・for の繰返しの中でだけ使えます");
      }
      this.endOfStatement();
      return { kind: "break", line: token.line };
    }

    // 大域: 型: 名前 …（alg-0012 など。手続・関数の外で宣言し、どの手続・関数からも使える変数）
    if (this.isJp("大域")) {
      this.next();
      if (inProcedure) {
        this.error(token, "「大域:」の宣言は、手続・関数の外（字下げなし）に書きます");
      }
      this.expectSym(":", "「大域」のあとに");
      if (!this.isTypeStart()) {
        this.error(this.peek(), "「大域:」のあとには「整数型: cnt」のように、型と変数名を書きます");
      }
      return this.parseDeclaration(true, token);
    }

    if (this.isTypeStart()) return this.parseDeclaration(false, token);

    // クラスの宣言は、プログラムのいちばん外側にだけ書ける（外側の「クラス」は parseProgram が先に読むので、ここに来るのは中に書いたとき）
    if (this.isJp("クラス")) {
      this.error(token, "「クラス:」の宣言は、手続・関数や if・繰返しの外（字下げなし）に書きます");
    }

    return this.parseSimpleStatement();
  }

  /**
   * 変数の宣言を読む：型: 名前 [← 初期値] {, 名前 [← 初期値]}
   * 根拠：IPA の記述形式「型名: 変数名」。「,」で複数並べる形と「← 初期値」は問題プールの実例
   *       （例：「整数型: i, j」「整数型: cnt ← 0」）。
   */
  private parseDeclaration(global: boolean, first: Token): Stmt {
    const type = this.parseType();
    this.expectSym(":", `型 ${type.text} のあとに`);
    const items: { name: string; init: Expr | null }[] = [];
    for (;;) {
      const name = this.expectIdent("変数の名前");
      let init: Expr | null = null;
      if (this.isSym("←")) {
        this.next();
        init = this.parseExpr();
      }
      items.push({ name: name.text, init });
      if (!this.isSym(",")) break;
      this.next();
    }
    this.endOfStatement();
    return { kind: "decl", global, type, items, line: first.line };
  }

  /** 条件「( 式 )」を読む（if・elseif・while で共通） */
  private parseCondition(keyword: string): Expr {
    const open = this.expectSym("(", `${keyword} のあとに条件を囲む`);
    const cond = this.parseExpr();
    this.expectClose(open, ")");
    return cond;
  }

  /**
   * ブロック（if・while・for の中身）の文を、閉じる語が出てくるまで読む。
   *
   * @param opener ブロックを開いたトークン（if・while・for・do）。エラーの行に使う
   * @param closers ここで止まる語（例：if なら ["elseif", "else", "endif"]）。最後の1つが「閉じる語」
   * @param inProcedure 手続・関数の中なら true
   * @param stopAt 追加の止まる条件（do 〜 while の終わりの while の判定に使う）
   * @param closerLabel エラーメッセージに出す「閉じる語」。省略時は closers の最後の1つ
   */
  private parseBlock(
    opener: Token,
    closers: string[],
    inProcedure: boolean,
    stopAt?: (token: Token) => boolean,
    closerLabel?: string,
  ): Stmt[] {
    const body: Stmt[] = [];
    const closer = closerLabel ?? closers[closers.length - 1];
    for (;;) {
      this.skipNewlines();
      const token = this.peek();
      if (stopAt && stopAt(token)) return body;
      if (token.kind === "kw" && closers.includes(token.text)) return body;
      // プログラムが終わった、または次の手続・関数が始まったのに、まだ閉じていない
      if (token.kind === "eof" || this.isSym("○")) {
        fail("syntax", opener.line, `この ${opener.text} に対応する ${closer} がありません`, opener.column);
      }
      // 別の種類の閉じる語が来た（例：if の中身の途中に endwhile）
      if (token.kind === "kw" && BLOCK_END_WORDS.includes(token.text)) {
        this.error(
          token,
          `「${token.text}」がありますが、${opener.line}行目の ${opener.text} がまだ ${closer} で閉じられていません`,
        );
      }
      body.push(this.parseStatement(inProcedure));
    }
  }

  /**
   * if 文を読む。
   *   if (条件1) 処理1  elseif (条件2) 処理2 …  else 処理n  endif
   * 根拠：IPA の記述形式（elseif は何回でも、else は1回まで。どちらも省略できる）。
   */
  private parseIf(inProcedure: boolean): Stmt {
    const ifToken = this.next();
    const closers = ["elseif", "else", "endif"];
    const branches: IfBranch[] = [];
    let elseBody: Stmt[] | null = null;

    const cond = this.parseCondition("if");
    this.endOfStatement();
    branches.push({ cond, body: this.parseBlock(ifToken, closers, inProcedure), line: ifToken.line });

    while (this.isKw("elseif")) {
      const elseifToken = this.next();
      const elseifCond = this.parseCondition("elseif");
      this.endOfStatement();
      branches.push({
        cond: elseifCond,
        body: this.parseBlock(ifToken, closers, inProcedure),
        line: elseifToken.line,
      });
    }
    if (this.isKw("else")) {
      this.next();
      this.endOfStatement();
      elseBody = this.parseBlock(ifToken, ["endif"], inProcedure);
    }
    this.next(); // endif（parseBlock が endif の手前で止まっているので、必ず endif）
    this.endOfStatement();
    return { kind: "if", branches, elseBody, line: ifToken.line };
  }

  /** while 文を読む：while (条件) 処理 endwhile（IPA の記述形式：前判定の繰返し） */
  private parseWhile(inProcedure: boolean): Stmt {
    const whileToken = this.next();
    const cond = this.parseCondition("while");
    this.endOfStatement();
    this.loopDepth += 1;
    const body = this.parseBlock(whileToken, ["endwhile"], inProcedure);
    this.loopDepth -= 1;
    this.next(); // endwhile
    this.endOfStatement();
    return { kind: "while", cond, body, line: whileToken.line };
  }

  /**
   * do 〜 while 文を読む：do 処理 while (条件)（IPA の記述形式：後判定の繰返し。問題プールには実例なし）
   *
   * 終わりの「while (条件)」と、中身に書かれた普通の while 文（endwhile で閉じる）は、同じ語で始まります。
   * そこで、字下げで見分けます：do と同じ桁か、それより左にある while を「do の終わり」とします。
   *     do
   *       while (…)     ← do より右にあるので、中身の while 文
   *       endwhile
   *     while (…)       ← do と同じ桁なので、do の終わり
   */
  private parseDoWhile(inProcedure: boolean): Stmt {
    const doToken = this.next();
    this.endOfStatement();
    this.loopDepth += 1;
    // closers（止まる語）は空にして、「do と同じ桁か左にある while」のときだけ止まるようにする。
    // closers に "while" を入れると、中身の while 文でも止まってしまうためです。
    const body = this.parseBlock(
      doToken,
      [],
      inProcedure,
      (token) => token.kind === "kw" && token.text === "while" && token.column <= doToken.column,
      "while (条件)",
    );
    this.loopDepth -= 1;
    const whileToken = this.next(); // parseBlock が止まるのは終わりの while の手前だけなので、必ず while
    const cond = this.parseCondition("while");
    this.endOfStatement();
    return { kind: "doWhile", body, cond, condLine: whileToken.line, line: doToken.line };
  }

  /**
   * for 文を読む：for (変数 を 初めの値 から 終わりの値 まで 増分 ずつ増やす) 処理 endfor
   * 「ずつ減らす」と書くと、値を減らしながら繰り返します。
   * 根拠：IPA の記述形式は「制御記述の書き方は各問題の中で示される」としており、
   *       問題プールでは 126 個の for がすべてこの形です（例：alg-0011「for (i を dataの要素数 から 2 まで 1 ずつ減らす)」）。
   */
  private parseFor(inProcedure: boolean): Stmt {
    const forToken = this.next();
    const hint = "for は「for (i を 1 から n まで 1 ずつ増やす)」のように書きます。";
    const open = this.expectSym("(", `${hint}for のあとに`);
    const variable = this.expectIdent("繰返しに使う変数の名前");
    this.expectJp("を", `${hint}変数 ${variable.text} のあとに`);
    const from = this.parseExpr();
    this.expectJp("から", `${hint}初めの値のあとに`);
    const to = this.parseExpr();
    this.expectJp("まで", `${hint}終わりの値のあとに`);
    const step = this.parseExpr();
    let direction: "up" | "down";
    if (this.isJp("ずつ増やす")) direction = "up";
    else if (this.isJp("ずつ減らす")) direction = "down";
    else {
      const token = this.peek();
      this.error(token, `${hint}増分のあとに「ずつ増やす」か「ずつ減らす」が必要ですが、${this.describe(token)}があります`);
    }
    this.next();
    this.expectClose(open, ")");
    this.endOfStatement();
    this.loopDepth += 1;
    const body = this.parseBlock(forToken, ["endfor"], inProcedure);
    this.loopDepth -= 1;
    this.next(); // endfor
    this.endOfStatement();
    return { kind: "for", varName: variable.text, from, to, step, direction, body, line: forToken.line };
  }

  /** return 文を読む：「return 式」か、値を返さない「return」だけ（alg-0012 に実例） */
  private parseReturn(): Stmt {
    const token = this.next();
    let value: Expr | null = null;
    if (this.peek().kind !== "newline" && this.peek().kind !== "eof") value = this.parseExpr();
    this.endOfStatement();
    return { kind: "return", value, line: token.line };
  }

  /**
   * 式で始まる文を読む。式を1つ読んでから、そのあとに続く語で種類を決める。
   *
   *   式 ← 式                              代入
   *   式 の末尾 に 式 [の値] を追加する      配列の末尾に追加（alg-0012「valの末尾 に x を追加する」、
   *                                         alg-0160「queue の末尾に t の値を追加する」）
   *   式 の末尾の要素を削除する              配列の末尾を削除（alg-0020）
   *   式 の先頭の要素を削除する              配列の先頭を削除（alg-0160）
   *   式 の先頭 に 式 [の値] を追加する      配列の先頭に追加（配信専用の問題 sns-0114 の形）
   *   式 [の値] と 式 [の値] を入れ替える     2つの値を入れ替える（sns-0134 の形）
   *   式 [の値] を出力する                  出力（alg-0014「cnt の値を出力する」、alg-0073「p を出力する」）
   *   式 の戻り値を出力する                  出力（alg-0095「pop() の戻り値を出力する」）
   *   式 と 式 をこの順に出力する            出力（alg-0143）。区切りは「と」「，」「,」
   *   … をこの順にコンマ区切りで出力する     1つにまとめて出力（alg-0029）
   *   … をこの順に続けて出力する／連結して出力する   つなげて出力（alg-0057）
   *   式 の全ての要素 … を出力する          配列の要素を1つずつ出力（alg-0187「tmp の全ての要素と moves をこの順に出力する」。
   *                                         2026-12-13 に追加。outputItem を参照）
   *   手続名(引数)                          手続の呼出し
   */
  private parseSimpleStatement(): Stmt {
    const first = this.peek();

    /*
      「空白を出力する」「改行を出力する」（alg-0252。2026-12-13 に追加）。
      「空白」「改行」は値（式）ではないので、式を読む前に、この3語の並びかどうかを見る。
      「改行を出力する」があるプログラムは、出力を行ごとにまとめる（Program の lineOutput、interpreter.ts の output を参照）
    */
    if ((this.isJp("空白") || this.isJp("改行")) && this.isJp("を", 1) && this.isJp("出力する", 2)) {
      const what = this.isJp("空白") ? "space" : "newline";
      this.next();
      this.next();
      this.next();
      this.endOfStatement();
      if (what === "newline") this.usesNewline = true;
      return { kind: "outputSpecial", what, line: first.line };
    }

    const expr = this.parseExpr();

    // 代入
    if (this.isSym("←")) {
      this.next();
      this.requireAssignable(expr, first);
      const value = this.parseExpr();
      this.endOfStatement();
      return { kind: "assign", target: expr, value, line: first.line };
    }

    // 配列の末尾・先頭の操作
    if (this.isJp("の") && this.isJp("末尾", 1)) {
      this.next();
      this.next();
      if (this.isJp("に")) {
        this.next();
        const value = this.parseExpr();
        this.skipValueSuffix();
        this.expectJp("を", "追加する値のあとに");
        this.expectJp("追加する", "「を」のあとに");
        this.endOfStatement();
        return { kind: "append", target: expr, value, line: first.line };
      }
      this.expectJp("の", "「末尾」のあとに「に 値 を追加する」か");
      this.expectJp("要素", "「末尾の」のあとに");
      this.expectJp("を", "「末尾の要素」のあとに");
      this.expectJp("削除する", "「末尾の要素を」のあとに");
      this.endOfStatement();
      return { kind: "removeLast", target: expr, line: first.line };
    }
    if (this.isJp("の") && this.isJp("先頭", 1)) {
      this.next();
      this.next();
      // 「dqの先頭に 1 を追加する」：末尾に追加（上）と同じ並びで、「末尾」が「先頭」になった形。
      // 配信専用の問題（sns-0114）で、両端から出し入れするキュー（両端キュー）を表すのに使われている
      if (this.isJp("に")) {
        this.next();
        const value = this.parseExpr();
        this.skipValueSuffix();
        this.expectJp("を", "追加する値のあとに");
        this.expectJp("追加する", "「を」のあとに");
        this.endOfStatement();
        return { kind: "prepend", target: expr, value, line: first.line };
      }
      this.expectJp("の", "「先頭」のあとに「に 値 を追加する」か");
      this.expectJp("要素", "「先頭の」のあとに");
      this.expectJp("を", "「先頭の要素」のあとに");
      this.expectJp("削除する", "「先頭の要素を」のあとに");
      this.endOfStatement();
      return { kind: "removeFirst", target: expr, line: first.line };
    }

    // 2つの値の入れ替え（「と」で始まるので、同じく「と」を使う出力の文より先に試す）
    const swap = this.tryParseSwap(expr, first);
    if (swap) return swap;

    // 出力
    if (this.isJp("を") || this.isJp("と") || this.isSym(",") || this.isValueSuffix() || this.isAllElements()) {
      const items: Expr[] = [this.outputItem(expr)];
      while (this.isJp("と") || this.isSym(",")) {
        this.next();
        items.push(this.outputItem(this.parseExpr()));
      }
      this.expectJp("を", "出力する値のあとに");
      if (this.isJp("この順に")) this.next();
      let mode: "each" | "comma" | "concat" = "each";
      if (this.isJp("コンマ区切りで")) {
        this.next();
        mode = "comma";
      } else if (this.isJp("続けて") || this.isJp("連結して")) {
        this.next();
        mode = "concat";
      }
      this.expectJp("出力する", "出力の文は「x を出力する」「a と b をこの順に出力する」のように書きます。ここに");
      this.endOfStatement();
      return { kind: "output", items, mode, line: first.line };
    }

    // 手続の呼出し（superCall は、親クラスのコンストラクタ・メソッドの呼出し：「super(n)」「super.show()」）
    if (expr.kind === "call" || expr.kind === "methodCall" || expr.kind === "superCall") {
      this.endOfStatement();
      return { kind: "call", expr, line: first.line };
    }

    const token = this.peek();
    if (token.kind === "newline" || token.kind === "eof") {
      this.error(
        first,
        "この行は、何をする文なのか分かりません（代入は「x ← 1」、出力は「x を出力する」、呼出しは「f(x)」のように書きます）",
      );
    }
    return this.error(token, `ここに${this.describe(token)}は書けません`);
  }

  /**
   * 「a[1] と a[2] の値を入れ替える」を試しに読む（1つ目の式 left は読んだあと）。
   * 配信専用の問題 sns-0134 で、隣どうしの要素を入れ替える整列（バブルソートなど）に使われている形です。
   * 「の値」はどちらの式のあとにも付けてよく、省いてもかまいません（「a と b を入れ替える」）。
   *
   * 出力の文「a と b をこの順に出力する」も「式 と 式 を …」で始まるので、「を」の次が「入れ替える」で
   * なかったときは、読んだ位置を元に戻して null を返します（parseRelational と同じバックトラック）。
   *
   * @param left 1つ目の式（読み終わっているもの）
   * @param first 文の最初のトークン（エラーの場所と、文の行番号に使う）
   * @returns 入れ替えの文。入れ替えの形でなければ null
   */
  private tryParseSwap(left: Expr, first: Token): Stmt | null {
    const saved = this.pos;
    this.skipValueSuffix();
    if (!this.isJp("と")) {
      this.pos = saved;
      return null;
    }
    this.next();
    const rightToken = this.peek();
    let right: Expr;
    try {
      right = this.parseExpr();
      this.skipValueSuffix();
    } catch (e) {
      // 文法の誤り以外（プログラムの不具合など）は、そのまま上に伝える。
      // 文法の誤りなら、出力の文として読み直したときに、あらためて分かりやすい文で知らせる
      if (!(e instanceof PseudoFailure)) throw e;
      this.pos = saved;
      return null;
    }
    if (!(this.isJp("を") && this.isJp("入れ替える", 1))) {
      this.pos = saved;
      return null;
    }
    this.next();
    this.next();
    // 入れ替えは「2つの場所に、相手の値を代入する」ことなので、両方とも代入できる式でなければいけない
    this.requireSwappable(left, first);
    this.requireSwappable(right, rightToken);
    this.endOfStatement();
    return { kind: "swap", left, right, line: first.line };
  }

  /**
   * 入れ替える式が、代入できるもの（変数・配列の要素・メンバ変数）かを確かめる。
   * requireAssignable と同じく、さかのぼったもとが変数でなければいけません（1 と 2 は入れ替えられない）。
   */
  private requireSwappable(expr: Expr, token: Token): void {
    if (!this.isPlace(expr)) {
      this.error(token, "入れ替えられるのは、変数・配列の要素・メンバ変数（例：x、data[i]、p.next）だけです");
    }
  }

  /** いまの位置が「の全ての要素」（「のすべての要素」）か（出力の文で、配列のあとに付く言い回し） */
  private isAllElements(): boolean {
    return this.isJp("の") && (this.isJp("全て", 1) || this.isJp("すべて", 1)) && this.isJp("の", 2) && this.isJp("要素", 3);
  }

  /**
   * 出力する値1つ分の、式のあとの言い回しを読む（式は読んだあと）。
   *   式 の値 ／ 式 の戻り値 … 式そのものと同じ意味なので、読み飛ばすだけ
   *   式 の全ての要素        … 配列の要素を1つずつ出力する、という意味なので、式を spread の節で包む
   *
   * @param expr 読み終わっている式
   * @returns 出力の文の items に入れる式
   */
  private outputItem(expr: Expr): Expr {
    if (this.isAllElements()) {
      for (let i = 0; i < 4; i += 1) this.next(); // の・全て・の・要素
      return { kind: "spread", target: expr, line: expr.line };
    }
    this.skipValueSuffix();
    return expr;
  }

  /** いまの位置が「の値」か「の戻り値」か（出力の文で、式のあとに付く言い回し） */
  private isValueSuffix(): boolean {
    return this.isJp("の") && (this.isJp("値", 1) || this.isJp("戻り値", 1));
  }

  /** 「の値」「の戻り値」があれば読み飛ばす（「x の値」は「x」と同じ意味なので、木には残さない） */
  private skipValueSuffix(): void {
    if (this.isValueSuffix()) {
      this.next();
      this.next();
    }
  }

  /**
   * 式が、値を入れられる「場所」（変数・配列の要素・メンバ変数）を表しているか。
   *
   * 式をさかのぼって（data[i] → data、p.next.val → p.next → p）、もとが変数なら場所です。
   * もとが呼出し（関数・メソッドの戻り値）のときは、途中に「メンバ変数」があれば場所とみなします
   * （2026-12-13 に追加。問題プールの alg-0228「q[j].peek().wait ← q[j].peek().wait + 1」の形）。
   * インスタンスは参照で扱うので、戻り値のインスタンスのメンバ変数を書き換えると、同じインスタンスを指している
   * ほかの変数・配列からも見え、意味があるためです。戻り値の配列にそのまま代入する「g()[1] ← 0」は、
   * 今までどおり書けません（途中にメンバ変数がない）。
   *
   * @param expr 確かめる式
   */
  private isPlace(expr: Expr): boolean {
    let root = expr;
    let throughMember = false; // さかのぼる途中に、メンバ変数（.名前）があったか
    while (root.kind === "index" || root.kind === "member") {
      if (root.kind === "member") throughMember = true;
      root = root.target;
    }
    if (root.kind === "var") return true;
    return throughMember && (root.kind === "call" || root.kind === "methodCall" || root.kind === "superCall");
  }

  /**
   * 代入の左側に書けるもの（変数・配列の要素・メンバ変数）かを確かめる。
   * 配列の要素・メンバ変数は、さかのぼったもとが変数でなければいけません（data[i]、p.next.val は書けるが、
   * g()[1] は書けない）。関数の戻り値の配列に代入しても、どの変数にも残らず意味がないうえ、
   * もとの変数が分からないと、入れる値が配列の型に合うかを確かめられないためです。
   * ただし、呼出しの戻り値の「メンバ変数」には代入できます（isPlace を参照）。
   */
  private requireAssignable(expr: Expr, token: Token): void {
    if (!this.isPlace(expr)) {
      this.error(token, "「←」の左には、変数・配列の要素・メンバ変数（例：x、data[i]、p.next）を書きます");
    }
  }

  // ---------------------------------------------------------------
  // 式（優先順位の低い演算から順に、関数が関数を呼ぶ）
  // ---------------------------------------------------------------

  /** 式を1つ読む（いちばん優先順位の低い or から始める） */
  private parseExpr(): Expr {
    return this.parseOr();
  }

  /** or：左から順にまとめる（a or b or c は (a or b) or c） */
  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.isKw("or")) {
      const op = this.next();
      left = { kind: "binary", op: "or", left, right: this.parseAnd(), line: op.line };
    }
    return left;
  }

  /** and */
  private parseAnd(): Expr {
    let left = this.parseRelational();
    while (this.isKw("and")) {
      const op = this.next();
      left = { kind: "binary", op: "and", left, right: this.parseRelational(), line: op.line };
    }
    return left;
  }

  /**
   * 比較。記号で書く形と、日本語で書く形の両方を読む。
   *   a ＝ b、a ≠ b、a ＜ b、a ≦ b、a ＞ b、a ≧ b          IPA の記述形式の関係演算子
   *   a が b と等しい ／ a が b と等しくない               問題プールで最も多い書き方（alg-0002 など）
   *   a が b より大きい（alg-0134）。対になる「より小さい」「以上」「以下」も読む
   *   a が 未定義 ／ a が 未定義でない                     alg-0028、alg-0113 など
   *   a と b が同じ要素を参照している ／ 異なる要素を参照している   alg-0115
   *   a と b が同じインスタンスを参照している ／ 異なるインスタンスを参照している   alg-0194（2026-12-13 に追加。意味は上と同じ）
   */
  private parseRelational(): Expr {
    const left = this.parseAdditive();
    const token = this.peek();

    // 記号の比較
    if (token.kind === "sym" && RELATIONAL_OPS[token.text]) {
      this.next();
      return { kind: "binary", op: RELATIONAL_OPS[token.text], left, right: this.parseAdditive(), line: token.line };
    }

    // 「a が …」
    if (this.isJp("が")) {
      this.next();
      if (this.isJp("未定義でない")) {
        this.next();
        return { kind: "isUndef", operand: left, negate: true, line: token.line };
      }
      // 「a が 未定義」。ただし「a が 未定義 と等しい」と続くときは、下の普通の比較として読む
      if (this.isJp("未定義") && !this.isJp("と", 1)) {
        this.next();
        return { kind: "isUndef", operand: left, negate: false, line: token.line };
      }
      const right = this.parseAdditive();
      const hint = "「が」を使う比較は「a が b と等しい」「a が b と等しくない」「a が b より大きい」のように書きます。";
      if (this.isJp("と")) {
        this.next();
        if (this.isJp("等しい")) {
          this.next();
          return { kind: "binary", op: "=", left, right, line: token.line };
        }
        if (this.isJp("等しくない")) {
          this.next();
          return { kind: "binary", op: "≠", left, right, line: token.line };
        }
        const after = this.peek();
        this.error(after, `${hint}「と」のあとに${this.describe(after)}があります`);
      }
      const words: Record<string, BinaryOp> = { より大きい: ">", より小さい: "<", 以上: "≧", 以下: "≦" };
      const after = this.peek();
      if (after.kind === "jp" && words[after.text]) {
        this.next();
        return { kind: "binary", op: words[after.text], left, right, line: token.line };
      }
      this.error(after, `${hint}ここに${this.describe(after)}があります`);
    }

    // 「a と b が同じ要素を参照している」
    // 出力の文「a と b をこの順に出力する」も「と」で始まるので、いったん読んでみて、
    // 違っていたら元の位置に戻します（このような「試しに読む」方法をバックトラックといいます）。
    if (this.isJp("と")) {
      const saved = this.pos;
      try {
        this.next();
        const right = this.parseAdditive();
        if (this.isJp("が") && (this.isJp("同じ要素を参照している", 1) || this.isJp("同じインスタンスを参照している", 1))) {
          this.next();
          this.next();
          return { kind: "binary", op: "=", left, right, line: token.line };
        }
        if (this.isJp("が") && (this.isJp("異なる要素を参照している", 1) || this.isJp("異なるインスタンスを参照している", 1))) {
          this.next();
          this.next();
          return { kind: "binary", op: "≠", left, right, line: token.line };
        }
      } catch (e) {
        // 文法の誤り以外（プログラムの不具合など）は、そのまま上に伝える
        if (!(e instanceof PseudoFailure)) throw e;
      }
      this.pos = saved;
    }
    return left;
  }

  /**
   * 足し算・引き算（と、ビットごとの論理和 ∨）。
   * ∨ は IPA の記述形式の表にない演算子です。問題プールでは ∧ と << が「問題文の注記つき」で使われ、
   * いつもかっこで囲んで書かれています（alg-0071、alg-0106）。ここでは ∨ を ＋ と同じ優先順位に置いていますが、
   * ビットの演算は、かっこで囲んで書くのが確実です。
   */
  private parseAdditive(): Expr {
    let left = this.parseMultiplicative();
    while (this.isSym("+") || this.isSym("-") || this.isSym("∨")) {
      const op = this.next();
      const right = this.parseMultiplicative();
      left = { kind: "binary", op: op.text as BinaryOp, left, right, line: op.line };
    }
    return left;
  }

  /**
   * 掛け算・割り算・余り（と、ビットごとの論理積 ∧、シフト << >>）。
   *
   * 割り算は2通りあります（問題プールの実例から）。
   *   a ÷ b の商 … 整数の商（alg-0002「(low + high) ÷ 2 の商」。「の商」は直前の ÷ にかかる）
   *   a ÷ b      … そのままの割り算（alg-0059「s ÷ k」＝実数の平均。割り切れなければ小数になる）
   * 「の商」と対になる「a ÷ b の余り」も読み、mod と同じ計算にします（2026-11-21 に追加。
   * 「の商」が使えるのに「の余り」が使えないと、学習者には理由が分からないため）。
   *
   * ■ 負の数のときの商と余り
   *   商は「0 に近いほうへ切り捨て」、余りは「a ＝ b × 商 ＋ 余り」が成り立つ値（符号は a と同じ）です。
   *     7 ÷ 2 の商 → 3、  7 ÷ 2 の余り → 1
   *    −7 ÷ 2 の商 → −3、−7 ÷ 2 の余り → −1（−7 mod 2 も −1）
   *   IPA の記述形式は負の数のときの値を決めていないので、問題を作るときは、負の数で商や余りを
   *   求めない（求めるなら問題文で値を決める）ようにしてください。
   */
  private parseMultiplicative(): Expr {
    let left = this.parseUnary();
    for (;;) {
      const token = this.peek();
      const isOperator =
        this.isSym("×") || this.isSym("÷") || this.isKw("mod") || this.isSym("∧") || this.isSym("<<") || this.isSym(">>");
      if (!isOperator) return left;
      this.next();
      const right = this.parseUnary();
      let op = token.text as BinaryOp;
      if (op === "÷" && this.isJp("の") && this.isJp("商", 1)) {
        this.next();
        this.next();
        op = "quot";
      } else if (op === "÷" && this.isJp("の") && this.isJp("余り", 1)) {
        // 「a ÷ b の余り」：mod と同じ（「の余り」は「の商」と同じく、直前の ÷ にかかる）
        this.next();
        this.next();
        op = "mod";
      }
      left = { kind: "binary", op, left, right, line: token.line };
    }
  }

  /** 単項演算：not 式、＋式、－式（例：−1、−sign、not found） */
  private parseUnary(): Expr {
    const token = this.peek();
    if (this.isKw("not") || this.isSym("+") || this.isSym("-")) {
      this.next();
      return { kind: "unary", op: token.text as "not" | "+" | "-", operand: this.parseUnary(), line: token.line };
    }
    return this.parsePostfix(true);
  }

  /**
   * 後ろに付くもの（後置）を読む：配列の要素 [ ]、メンバ「.」、「の要素数」など。
   *   data[i]、m[i, j]、graph[v][k]        配列の要素（二次元は「行, 列」。IPA の記述形式）
   *   p.next、s.add(a)                     メンバ変数・メソッド（alg-0023、alg-0044 など）
   *   dataの要素数、mの行数、mの列数、sの文字数   長さ（問題プールの実例）
   *   s の i 文字目の文字                   文字列の i 番目の文字（alg-0042 など）
   *   2 の n 乗、2 の (32 − p) 乗            累乗（alg-0232。2026-12-13 に追加）
   *   r の末尾に w と " " をこの順に連結した文字列   文字列をつなげた値（alg-0262。2026-12-13 に追加。tryParseJoined）
   *
   * ■ 累乗の優先順位
   *   「の … 乗」は、すぐ左の値だけにかかります（掛け算より先）。数学の書き方と同じです。
   *     3 × 2 の 4 乗 → 3 × (2 の 4 乗) ＝ 48、  −2 の 2 乗 → −(2 の 2 乗) ＝ −4
   *   指数（乗の左の数）に式を書くときは、かっこで囲みます（「2 の (n − 1) 乗」）。
   *
   * @param allowNo 「の」で始まる言い回しを読むか。「s の i 文字目の文字」の i を読むときは false にする
   *                （i のあとの「文字目」を、i にかかる言い回しと取り違えないため）
   */
  private parsePostfix(allowNo: boolean): Expr {
    let expr = this.parsePrimary();
    for (;;) {
      const token = this.peek();

      if (this.isSym("[")) {
        this.next();
        const indices: Expr[] = [this.parseExpr()];
        while (this.isSym(",")) {
          this.next();
          indices.push(this.parseExpr());
        }
        this.expectClose(token, "]");
        expr = { kind: "index", target: expr, indices, line: token.line };
        continue;
      }

      if (this.isSym(".")) {
        this.next();
        const name = this.expectIdent("「.」のあとのメンバの名前");
        if (this.isSym("(")) {
          const open = this.next();
          const args = this.parseArguments(open);
          expr = { kind: "methodCall", target: expr, name: name.text, args, line: token.line };
        } else {
          expr = { kind: "member", target: expr, name: name.text, line: token.line };
        }
        continue;
      }

      if (allowNo && this.isJp("の")) {
        const after = this.peek(1);
        if (after.kind === "jp" && ["要素数", "行数", "列数", "文字数"].includes(after.text)) {
          this.next();
          this.next();
          expr = {
            kind: "length",
            target: expr,
            what: after.text as "要素数" | "行数" | "列数" | "文字数",
            line: token.line,
          };
          continue;
        }
        // 「s の i 文字目の文字」と「a の n 乗」：「の」の次に値（数・名前・かっこ）が来るのはこの2つの形だけなので、試しに読む
        if (after.kind === "num" || after.kind === "ident" || (after.kind === "sym" && after.text === "(")) {
          const saved = this.pos;
          this.next();
          const position = this.parsePostfix(false);
          if (this.isJp("文字目")) {
            this.next();
            this.expectJp("の", "「文字目」のあとに");
            this.expectJp("文字", "「文字目の」のあとに");
            expr = { kind: "charAt", target: expr, position, line: token.line };
            continue;
          }
          if (this.isJp("乗")) {
            // 「2 の n 乗」：左の値（expr）を、いま読んだ値（position）の回数だけ掛け合わせる
            this.next();
            expr = { kind: "binary", op: "pow", left: expr, right: position, line: token.line };
            continue;
          }
          this.pos = saved;
        }
        // 「r の末尾に w と " " をこの順に連結した文字列」
        if (after.kind === "jp" && after.text === "末尾" && this.isJp("に", 2)) {
          const joined = this.tryParseJoined(expr, token);
          if (joined) {
            expr = joined;
            continue;
          }
        }
      }
      return expr;
    }
  }

  /**
   * 「r の末尾に w と " " をこの順に連結した文字列」を試しに読む（r は読んだあと。いまの位置は「の」）。
   * 問題プールの alg-0262 で、文字列の後ろに別の文字列をつなげた値を表すのに使われている形です。
   * つなげる値は「と」「，」「,」で区切っていくつでも並べられ、「この順に」は省いてもかまいません。
   *
   * 配列に追加する文「st の末尾 に x を追加する」も「の末尾に」で始まるので、最後が「連結した文字列」で
   * なかったときは、読んだ位置を元に戻して null を返します（tryParseSwap と同じバックトラック）。
   *
   * できあがる木は、新しい種類の節ではなく、すでにある「+」（文字列の連結）の組合せにします：
   *     "" + r + w + " "
   * 先頭に空の文字列 "" を置くのは、どの値も必ず文字列としてつなげるためです（「+」は、どちらかが文字列なら
   * つなげる決まり。"" がないと、数どうしのときに足し算になってしまいます）。
   *
   * @param head つなげる先の式（r）
   * @param token 「の」のトークン（行番号に使う）
   * @returns つなげた文字列を表す式。この形でなければ null
   */
  private tryParseJoined(head: Expr, token: Token): Expr | null {
    const saved = this.pos;
    try {
      this.next(); // の
      this.next(); // 末尾
      this.next(); // に
      const parts: Expr[] = [this.parseExpr()];
      while (this.isJp("と") || this.isSym(",")) {
        this.next();
        parts.push(this.parseExpr());
      }
      if (this.isJp("を")) {
        this.next();
        if (this.isJp("この順に")) this.next();
        if (this.isJp("連結した") && this.isJp("文字列", 1)) {
          this.next();
          this.next();
          let joined: Expr = { kind: "str", value: "", line: token.line };
          for (const part of [head, ...parts]) {
            joined = { kind: "binary", op: "+", left: joined, right: part, line: token.line };
          }
          return joined;
        }
      }
    } catch (e) {
      // 文法の誤り以外（プログラムの不具合など）は、そのまま上に伝える。
      // 文法の誤りなら、追加の文として読み直したときに、あらためて分かりやすい文で知らせる
      if (!(e instanceof PseudoFailure)) throw e;
    }
    this.pos = saved;
    return null;
  }

  /** 呼出しの引数「式, 式, …)」を読む（開きかっこは読んだあと）。引数がなければ空の配列 */
  private parseArguments(open: Token): Expr[] {
    const args: Expr[] = [];
    if (!this.isSym(")")) {
      for (;;) {
        args.push(this.parseExpr());
        if (!this.isSym(",")) break;
        this.next();
      }
    }
    this.expectClose(open, ")");
    return args;
  }

  /** いちばん小さい単位：数・文字列・true/false・未定義・変数・呼出し・( 式 )・{ 配列 } */
  private parsePrimary(): Expr {
    const token = this.next();
    switch (token.kind) {
      case "num":
        return { kind: "num", value: Number(token.text), line: token.line };
      case "str":
        return { kind: "str", value: token.text, line: token.line };
      case "ident":
        // 親のあるクラスの中の super：親クラスのコンストラクタ・メソッドの呼出し
        if (this.superAllowed && token.text === "super") return this.parseSuper(token);
        if (this.isSym("(")) {
          const open = this.next();
          return { kind: "call", name: token.text, args: this.parseArguments(open), line: token.line };
        }
        return { kind: "var", name: token.text, line: token.line };
      case "kw":
        if (token.text === "true" || token.text === "false") {
          return { kind: "bool", value: token.text === "true", line: token.line };
        }
        break;
      case "jp":
        if (token.text === "未定義" || token.text === "未定義の値") return { kind: "undef", line: token.line };
        break;
      case "sym":
        if (token.text === "(") {
          const inner = this.parseExpr();
          this.expectClose(token, ")");
          return inner;
        }
        if (token.text === "{") return this.parseArrayLiteral(token);
        break;
      default:
        break;
    }
    return this.error(token, `ここには値（数・変数・式など）が必要ですが、${this.describe(token)}があります`);
  }

  /**
   * 親クラスの呼出しを読む（super は読んだあと）。
   *   super(引数)        … 親クラスのコンストラクタ
   *   super.名前(引数)    … 親クラスのメソッド
   * メンバ変数は、親から引き継いだものも名前だけで読み書きできるので、「super.name」（かっこなし）の形はありません。
   *
   * @param token super のトークン（行番号と、エラーの場所に使う）
   */
  private parseSuper(token: Token): Expr {
    if (this.isSym("(")) {
      const open = this.next();
      return { kind: "superCall", method: null, args: this.parseArguments(open), line: token.line };
    }
    if (this.isSym(".")) {
      this.next();
      const name = this.expectIdent("「super.」のあとの、親クラスのメソッドの名前");
      if (this.isSym("(")) {
        const open = this.next();
        return { kind: "superCall", method: name.text, args: this.parseArguments(open), line: token.line };
      }
      this.error(
        name,
        `「super.${name.text}」のあとに「(」が必要です。super で呼べるのは親クラスのメソッドだけです（引き継いだメンバ変数は、「${name.text}」と名前だけで使えます）`,
      );
    }
    return this.error(
      token,
      "super は、「super(引数)」（親クラスのコンストラクタ）か「super.名前(引数)」（親クラスのメソッド）の形で使います",
    );
  }

  /**
   * 配列の中身「{ … }」を読む（開きの { は読んだあと）。
   *   {1, 2, 3}、{}、{{1, 2}, {3, 4}}   IPA の記述形式（内側の { } が1行分）
   *   {n個の 0}                         同じ値を n 個（alg-0015「{7個の −1}」）
   *   {n行m列の 0}                      同じ値を n 行 m 列（alg-0054）
   */
  private parseArrayLiteral(open: Token): Expr {
    if (this.isSym("}")) {
      this.next();
      return { kind: "arrayLit", elements: [], line: open.line };
    }
    const first = this.parseExpr();
    if (this.isJp("個")) {
      this.next();
      this.expectJp("の", "「個」のあとに");
      const value = this.parseExpr();
      this.expectClose(open, "}");
      return { kind: "arrayFill", count: first, value, line: open.line };
    }
    if (this.isJp("行")) {
      this.next();
      const cols = this.parseExpr();
      this.expectJp("列", "列の数のあとに");
      this.expectJp("の", "「列」のあとに");
      const value = this.parseExpr();
      this.expectClose(open, "}");
      return { kind: "arrayFill2", rows: first, cols, value, line: open.line };
    }
    const elements: Expr[] = [first];
    while (this.isSym(",")) {
      this.next();
      elements.push(this.parseExpr());
    }
    this.expectClose(open, "}");
    return { kind: "arrayLit", elements, line: open.line };
  }
}
