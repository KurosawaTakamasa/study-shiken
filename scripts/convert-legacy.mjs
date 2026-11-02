/*
  ================================================================
  既存アプリの問題データ（.js）を、新しいアプリ用の JSON に変換するスクリプト
  ================================================================
  使い方（プロジェクトのフォルダで実行します）：
    node scripts/convert-legacy.mjs ../2026_ymg_fe/data/mini-06.js

  何をするか：
    1. 「CBT.addSet が呼ばれたら、渡されたデータを受け取る」仕掛けを用意し、
    2. その中で既存の問題ファイルを実行して、データを取り出し、
    3. 問題文（Body）と正解・解説（Key）の2つに分けて、
    4. それぞれ JSON ファイルとして保存します。

  出力先：
    src/data/sets/<セットID>.json … 問題文だけ（画面に送ってよい）
    src/data/keys/<セットID>.json … 正解と解説（あとでサーバー側に移す）
*/

// Node.jsに最初から入っている機能を読み込む
import fs from "node:fs"; //ファイルの読み書き
import path from "node:path"; //ファイルの場所の組み立て
import vm from "node:vm"; //別のプログラムを、隔離された環境で実行する

// -------------------------------------
// 1. コマンドで指定されたファイル名を受け取る
// -------------------------------------
/*
 process.argv は、コマンドに書いた単語が入った配列
    [0] ... node本体の場所
    [1] ... 実行しているスクリプトの場所
    [2] ... コマンドで指定された最初の引数（今回の問題ファイル名）
*/
const inputFile = process.argv[2];

// ファイル名が指定されていなければ、使い方を表示して終了する
if (!inputFile){
    console.log("使い方: node scripts/convert-legacy.mjs <既存の問題ファイル.js>");
    process.exit(1); //異常終了
}

// ------------------------------------------
// 2. 既存の問題ファイルを実行して、データを取り出す
// ------------------------------------------

// 取り出したセットを入れておく配列
const sets = [];

/* 
 問題ファイルを実行するための「箱(コンテキスト)」を作る
 この箱の中に CBT というオブジェクトだけを置き、
 CBT.addSet(データ)が呼ばれたら、そのデータを sets に追加する

 vm を使う理由：
    問題ファイルをそのまま実行すると、このスクリプト本体の変数などに
    触れてしまうおそれがあります。vm の箱の中で実行すれば、
    箱の外にある機能（ファイルの読み書きなど）には手が届きません。
*/

const sandbox = {
    CBT: {
        addSet(set){
            sets.push(set);
        },
    },
};

vm.createContext(sandbox);

// ファイルを文字列として読み込み、箱の中で実行する
const source = fs.readFileSync(inputFile, "utf-8");
vm.runInContext(source, sandbox);

// 1つのファイルには1セットが入っている前提なので、それ以外ならエラーにする
if (sets.length !== 1){
    console.error("エラー: 1つのファイルに1セットだけ入っている前提ですが、見つかったセットの数:", sets.length);
    process.exit(1);
}
const legacy = sets[0];

// -----------------------------------------
// 3. 問題文（Body）と正解・解説（Key）に分ける
// -----------------------------------------
/*
  map は「配列の要素を1つずつ取り出して、新しい形に作り変えた配列を返す」関数です。
  (q, i) の q は1問分のデータ、i は 0 から始まる番号です。

  各問題に「セットID-q番号」という ID を付けて、
  Body と Key を後で結びつけられるようにします（例："mini-06-q1"）。
*/

// idをつける
const questionId = (i) => `${legacy.id}-q${i + 1}`;

// 問題文だけを持つセット (画面に送る側)
const setBody = {
    id: legacy.id,
    group: legacy.group,
    title: legacy.title,
    minutes: legacy.minutes,
    questions: legacy.questions.map((q, i) => ({
        id: questionId(i),
        field: q.field,
        level: q.level,
        theme: q.theme,
        blocks: q.blocks,
    })),
};

// 正解と解説だけを持つセット（あとでサーバー側に置く）
const setKey = {
  id: legacy.id,
  keys: legacy.questions.map((q, i) => ({
    id: questionId(i),
    answer: q.answer,
    aim: q.aim,
    expl: q.expl,
    choiceNotes: q.choiceNotes,
  })),
};


// ----------------------------------------------------------------
// 4. JSON ファイルとして保存する
// ----------------------------------------------------------------
/*
  JSON.stringify(データ, null, 2) は、データを JSON の文字列にします。
  最後の 2 は「字下げを半角スペース2つにして、人が読みやすくする」という指定です。
*/
function writeJson(dir, data){
    // ディレクトリがなければ作る
    if (!fs.existsSync(dir)){
        fs.mkdirSync(dir, { recursive: true });
    }
    
    // ファイル名を作る
    const file = path.join(dir, `${data.id}.json`);

    // JSON形式で書き出す
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8")
    console.log(`書き出しました: ${file}`);
}

writeJson("src/data/sets", setBody);
writeJson("src/data/keys", setKey);

console.log(`「${legacy.title}」を ${legacy.questions.length} 問 変換しました。`);