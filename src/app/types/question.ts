/*
================
問題データの「型」定義ファイル
＝＝＝＝＝＝＝＝＝＝
このファイルでは、問題セットや1問ごとのデータが
「どんな項目を持つか」「各項目に何が入るか」を決めている
*/

//----------------------
// 決まった値しか入らない項目
//----------------------

// Field型 「アルゴリズム」、「情報セキュリティ」
export type Field = "アルゴリズム" | "情報セキュリティ";

// Level型　「基礎」、「基礎〜応用」、「応用」
export type Level = "基礎" | "基礎〜応用" | "応用";

// Choice型　「ア」〜「コ」
export type Choice = "ア" | "イ" | "ウ" | "エ" | "オ" | "カ" | "キ" | "ク" | "ケ" | "コ";

// SetGroup型　お試し、5問ミニテスト、本番形式
export type SetGroup = "sample" | "mini" | "full";

//----------------------------
// 問題文・解説文で使う「部品」の型
//----------------------------

// 文章１つだけを持つ部品
export type TextBlock = {
    /*
        lead     ... 問題の最初の指示文
        p        ... 普通の段落
        label    ... 見出しラベル
        setsumon ... 設問分
        code     ... 擬似言語
        cap      ... 図の題名
        note     ... 注記
        h        ... 見出し
    */

    t: "lead" | "p" | "label" | "setsumon" | "code" | "cap" | "note" | "h";
    text: string // {{a}}は空欄の枠、**語句** は太字
};

// 表
export type TableBlock = {
    t: "table";
    head: string[]; // 見出行
    rows: string[]; // 各行
    center?: number[]; // 中央揃えにする列番号、省略可
    caption?: string; // 表の題名、省略可
};

// 枠で囲んだ図（ルールの一覧など）
export type BoxBlock = {
    t: "box";
    lines: string[]; //1要素が1行、「・」で始まる行はぶら下げて表示
    caption?: string;
};

// 図(2分木やグラフなど)、SVGという「図を文字で書く形式」で持っている
export type SvgBlock = {
    t: "svg";
    svg: string; // SVG形式の文字列 <svg ....>....</svg>の文字列そのもの
    caption?: string;
};

// 箇条書き
export type UlBlock = {
    t: "ul";
    items: string[];
};

// 解答群(1行に1つずつ並べる形)
export type ListBlock = {
    t: "list";
    items: string[];
};

// 解答群(横に cols 列並べる形)
export type GridBlock = {
    t: "grid";
    items: [];
    cols?: number; //省略したら4列
};

//解答群(表形式、空欄bとbの組合せを選ぶ問題など)
export type ChoicesBlock = {
    t: "choices";
    head: string[]; // 例: ["a", "b"]
    rows: string[][]; // 例: [["1", "2"], ["3", "4"]]
    center?: number[];
};


// 問題文で使える部品
export type Block = 
    TextBlock | TableBlock | BoxBlock | SvgBlock | ListBlock | GridBlock | ChoicesBlock;      

// 解説で使える部品
export type ExplBlock = 
    TextBlock | TableBlock | SvgBlock | UlBlock;


//----------------------------
// 1問分のデータ型(2つに分けて定義)
//----------------------------
/* 
 ・QuestionBody ... 問題文など「解く前に見せて良い」部分
 ・QuestionKey  ... 正解と解説など「あとでサーバー側だけに置く」部分
*/

// 問題文の部分(解く前に画面に送ってよいデータ)
export type QuestionBody = {
    id: string; //問題ごとに異なるID、正解と結びつけるのに使う
    field: Field; //分野
    level: Level; //難易度
    theme: string; //テーマ(例: 回文の判定)
    blocks: Block[] //問題文(部品を上から順に並べたもの)
};

// 正解と解説部分 (後でサーバー側だけに置くデータ)
export type QuestionKey = {
    id: string; // QuestionBodyのidと同じ
    answer: Choice; //正解の記号
    aim: string; //出題のねらい
    expl: ExplBlock[]; //解説
    choiceNote: [Choice, string]; //選択肢ごとの解説
};

//開発中に両方をまとめて扱うときの型
export type Question = QuestionBody & QuestionKey;


//----------------------------
// 問題セット(1回分のテスト)の型
//----------------------------

// 画面に送る側：問題文だけを持つセット
export type QuestionSetBody = {
    id: string; //セットごとに異なる名前
    group: SetGroup; //お試し、5問ミニテスト、本番形式
    title: string; //画面に表示する名前
    minutes: number; //標準の試験時間(分)、0なら制限なし
    questions: QuestionBody[]; //問題文だけを持つ配列
};

// サーバー側だけに置く側：正解と解説も持つセット
export type QuestionSetKey = {
    id: string; //QuestionSetBodyのidと同じ
    key: QuestionKey[];
};