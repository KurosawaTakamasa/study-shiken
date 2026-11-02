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

