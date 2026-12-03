/*
  ================================================================
  情報処理安全確保支援士（SC）の問題の型
  ================================================================
  ほかの試験と同じく、1問を2つのファイルに分けます（docs/spec/15-sc.md 5-4）。

    body … 問題文・表・選択肢など。画面（ブラウザ）に送ってよい部分
    key  … 正解・解説・事実を確かめた記録。サーバーだけが読み、答えを出したあとにだけ画面へ返す部分

  分ける理由は、正解と解説をブラウザに先に送らないためです（CLAUDE.md の「絶対に守るルール」1）。
  ブラウザに届いたデータは、開発者ツールでだれでも見られるので、解く前に正解が分かってしまいます。

  ■ 問題の種類（3つ）
    1. 科目A-2 の四肢択一（subject: "a2"）
       - 自作の問題 … ID は sc-a2-0001 の形
       - IPA の過去問 … ID は sc-r07a-01 の形（令和7年度 秋期 午前Ⅱ 問1）。body に出典（source）を必ず持つ
         （IPA は「出典を明記すれば許諾なしで使ってよい」としている。開発者の決定 Q2。docs/research/sc/official-facts.md 4章）
    2. 科目B の1問1答（subject: "b", kind: "single"）… 短い事例と問い、選択肢 4〜8つ。ID は sc-b-0001 の形
    3. 科目B の1問3答（subject: "b", kind: "set"）… 長い事例（表・ログ・プログラムつき）に、設問が3つ。ID は sc-b-0001 の形
       （新制度の科目B は 1問1答 8問＋1問3答 4問。IPA のサンプル問題の注記）

  ■ 「ブロック」（Block）
    問題文の下や事例の中に置く、段落・箇条書き・表・コード（プログラム・設定・ログ）の部品です。
    画面では React で「文字として」書き出し、HTML として流し込みません（CLAUDE.md のルール7の考え方）。
    事例の中に HTML や JavaScript のコードがあっても、画面で動いてしまうことはありません。
*/

import type { ExplBlock } from "@study-shiken/cert-core/explanation";

import type { KanaLabel, ScLevel, Subject } from "./spec";

/** 問題の状態（draft ＝ 下書き、reviewed ＝ 確認済み、published ＝ 公開済み） */
export type ScStatus = "draft" | "reviewed" | "published";

/** コードのかたまりの言語（等幅で出すだけで、色分けはしない。科目B で読ませる材料の種類） */
export const SC_CODE_LANGS = ["text", "html", "javascript", "java", "python", "sql", "json", "yaml", "http", "log", "config"] as const;
/** コードの言語の型 */
export type ScCodeLang = (typeof SC_CODE_LANGS)[number];

/** 段落 */
export type ParaBlock = { t: "p"; text: string };
/** 小見出し（事例の「〔現状のシステム〕」のような区切り） */
export type HeadBlock = { t: "h"; text: string };
/** 箇条書き */
export type ListBlock = { t: "ul"; items: string[] };
/** 表（ファイアウォールのルール・アクセスログの集計など。caption は「表1 ○○」の形） */
export type TableBlock = { t: "table"; caption?: string; head: string[]; rows: string[][] };
/** コードのかたまり（プログラム・設定・ログ。等幅・折り返さない。caption は「図1 ○○」の形） */
export type CodeBlock = { t: "code"; lang: ScCodeLang; text: string; caption?: string };

/** 問題文・事例の部品1つ */
export type Block = ParaBlock | HeadBlock | ListBlock | TableBlock | CodeBlock;

/**
 * 解説の部品1つ（AWS AI・AWS 認定と同じ部品 ＋ SC の言語のコード）。
 * AWS 認定の解説のコードは json・yaml・text だけですが、SC の解説では修正したプログラム（Java・JavaScript）や
 * 設定を見せたいので、問題文と同じ言語（SC_CODE_LANGS）を使えるようにします。
 */
export type ScExplBlock = ExplBlock | CodeBlock;

/** IPA の過去問の出典（画面に必ず出す。IPA の利用条件） */
export type PastSource = {
  /** 出典の文（例「令和7年度 秋期 情報処理安全確保支援士試験 午前Ⅱ 問1」）。この形のまま画面に出す */
  label: string;
  /** 改変したときだけ、その内容（例「選択肢の表記を一部改めた」）。IPA の条件で、改変したらその旨を書く */
  modified?: string;
};

/** body に共通の項目 */
type BodyBase = {
  id: string;
  exam: "sc";
  subject: Subject;
  domain: number; //  分野（科目B は題材）の番号。spec.ts の domains
  topic: string; //   テーマ（画面に出す短い題）
  level: ScLevel;
  status: ScStatus;
};

/** 科目A-2 の問題（四肢択一） */
export type A2Body = BodyBase & {
  subject: "a2";
  question: string;
  /** 問題文と選択肢の間に置く表・コード（任意） */
  blocks?: Block[];
  /** 選択肢（ア〜エの4つ） */
  choices: string[];
  /** 過去問のときだけ：出典（画面に必ず出す） */
  source?: PastSource;
};

/** 科目B の1問1答 */
export type BSingleBody = BodyBase & {
  subject: "b";
  kind: "single";
  /** 短い事例（任意） */
  passage?: Block[];
  question: string;
  /** 選択肢（4〜8つ。記号はア〜ク） */
  choices: string[];
};

/** 科目B の1問3答の設問1つ */
export type BPart = { question: string; choices: string[] };

/** 科目B の1問3答 */
export type BSetBody = BodyBase & {
  subject: "b";
  kind: "set";
  /** 長い事例（段落・表・コード・ログ） */
  passage: Block[];
  /** 設問（3つ。すべて答える） */
  parts: BPart[];
};

/** 問題文のファイル（body） */
export type ScBody = A2Body | BSingleBody | BSetBody;

/** 事実を確かめた記録（自作の問題は必ず書く。RFC・NIST・IPA・法令など一次資料だけ） */
export type ScFactCheck = { checkedOn: string; sources: string[] };

/** 過去問を IPA の PDF と照らし合わせた記録（打ち込みの誤りを防ぐため。開発者の決定 Q2） */
export type PastCheck = {
  /** 照らし合わせた IPA の PDF のファイル名（例 2025r07a_sc_am2_qs.pdf） */
  pdf: string;
  /** 照らし合わせた日（YYYY-MM-DD） */
  checkedOn: string;
};

/** 選択肢ごとの解説（[記号, 文]） */
export type ChoiceNote = [KanaLabel, string];

/** 1つの設問の正解と、選択肢ごとの解説 */
export type KeyPart = { answer: KanaLabel[]; choiceNotes: ChoiceNote[] };

/** 正解・解説のファイル（key） */
export type ScKey = {
  id: string;
  /** 正解（科目A-2・1問1答）。["ウ"] の形 */
  answer?: KanaLabel[];
  /** 選択肢ごとの解説（科目A-2・1問1答。すべての選択肢） */
  choiceNotes?: ChoiceNote[];
  /** 1問3答の設問ごとの正解と解説（設問の順） */
  parts?: KeyPart[];
  /** 解説の文 */
  explanation: string;
  /** 読みやすい形の解説（見出し・箇条書き・表・図・コードの部品。AWS 認定と同じ部品） */
  expl?: ScExplBlock[];
  /** 自作の問題：事実を確かめた記録 */
  factCheck?: ScFactCheck;
  /** 過去問：PDF と照らし合わせた記録 */
  pastCheck?: PastCheck;
  /** よく似た問題の ID（同じ回に一緒に入れないために使う） */
  overlapWith?: string[];
  /** 対応する論点の ID（docs/research/sc/topics.md の A1-01 など） */
  topicIds?: string[];
};
