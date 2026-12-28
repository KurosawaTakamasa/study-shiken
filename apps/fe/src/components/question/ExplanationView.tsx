/*
  ================================================================
  ExplanationView：正解と解説を表示する部品
  ================================================================
  正解・出題のねらい・解説・選択肢ごとの解説（正解の行を強調）を表示します。
  学校用アプリ（2026_ymg_fe/index.html の explHtml 関数）と同じ並びです。
  M11 から、トレース表（traceTable）がある問題は、解説と選択肢ごとの解説の間に表で表示します。

  正解・解説（QuestionKey）は、採点が終わって「見てよい」と分かってから
  サーバーが渡すものです（CLAUDE.md の「絶対に守るルール」1）。
  この部品を、提出前の解答画面で使ってはいけません。
  今は開発用のプレビュー画面（/preview）で使い、M1 で結果画面でも使います。

  ■ 見出しで3つに区切る（2026-12-01 UI の見直し。参考：過去問道場の、答えたあとの「分類」「正解」「解説」の見出し）
    答えたあとに出る内容を、次の3つの見出しで区切ります。どこに何が書いてあるかが、ひと目で分かるようにするためです。
      分類 … 分野・細かい分野・難易度（classification を渡したときだけ）
      正解 … 正解の記号と、あなたの答えの ◯×（yourAnswer を渡したときだけ、あなたの答えも出す）
      解説 … 出題のねらい・解説・トレース表・選択肢ごとの解説
    解説は、薄い色の付いた枠（背景 #f6f8fb と左の線）に入れて、問題文（白い紙に黒い文字。本番の CBT に近い見た目）と
    区別し、長い文章でも読みやすくします。問題文の見た目は変えていません。
    3つの見出しは headingLevel の段（h3 か h4）、その中の「出題のねらい」などの見出しは1段下（h4 か h5）にします。
*/

import { LessonMovie } from "@study-shiken/ui/LessonMovie";

import { traceTableToBlock } from "@/lib/trace-table";
import {
  CATEGORY_LABELS,
  DIFFICULTY_LABELS,
  SUB_CATEGORY_LABELS,
  type Category,
  type Choice,
  type Difficulty,
  type QuestionBody,
  type QuestionKey,
  type SubCategory,
} from "@/types/question";

import { BlockView } from "./BlockView";
import { InlineText } from "./InlineText";
import { RunProgramLink } from "./RunProgramLink";
import styles from "./question.module.css";

/**
 * 正解と解説を表示する。
 *
 * @param props.questionKey 正解・解説のデータ
 *   （名前を key にしないのは、key が React で特別な意味を持つ名前で、部品に渡せないため）
 * @param props.fontScale 文字の大きさの倍率（%）。100 が標準
 * @param props.headingLevel 「分類」「正解」「解説」の見出しを h3 と h4 のどちらで出すか。省略したら h4。
 *   その中の「出題のねらい」などの見出しは、1段下（h4 か h5）になります
 * @param props.classification 問題の分類（分野・細かい分野・難易度。問題本文にある情報）。省略したら「分類」の見出しを出さない
 * @param props.yourAnswer あなたの答えと正誤（採点の結果）。省略したら、正解の記号だけを出す
 *   （chosen が null なら「未解答」と出す。模擬試験で答えずに提出した問題のため）
 * @param props.hideAim true なら「出題のねらい」を出さない。省略したら出す。
 *   今日の1問のページ（/q/<問題ID>）は、ねらいを「この問題のポイント」として閉じずに上に出すので、
 *   開いた中でもう一度同じ文が出ないようにするため（2026-12-13 の SEO の直し）
 * @param props.program 問題の ID と問題文の部品。渡すと、プログラムのある問題では、トレース表の下に
 *   「このプログラムを実行する」のリンク（RunProgramLink）を出す（2026-12-13。省略したら出さない）
 *
 * ■ headingLevel を選べるようにした理由（2026-11-29 SEO の点検）
 *   見出し（h1〜h6）は、本の章・節のように、1段ずつ下がるのが正しい形です（h2 の次にいきなり h4 にしない）。
 *   検索エンジンや読み上げソフトは、この段の並びでページの組み立てを読み取ります。
 *   結果の画面のように、解説が h3 の下に入るところは h4 のまま、
 *   今日の1問のページ（/q/<問題ID>）のように h2 のすぐ下に入るところは h3 にします。見た目は同じです（question.module.css）。
 */
export function ExplanationView({
  questionKey,
  fontScale = 100,
  headingLevel = 4,
  classification,
  yourAnswer,
  hideAim = false,
  program,
}: {
  questionKey: QuestionKey;
  fontScale?: number;
  headingLevel?: 3 | 4;
  classification?: { category: Category; subCategory: SubCategory; difficulty: Difficulty };
  yourAnswer?: { chosen: Choice | null; correct: boolean };
  hideAim?: boolean;
  program?: Pick<QuestionBody, "id" | "blocks">;
}) {
  const { answer, aim, expl, choiceNotes, traceTable, movie } = questionKey; // 分割代入＝オブジェクトの項目を、同じ名前の変数に取り出す書き方
  // Heading は "h3" か "h4" という文字。<Heading> と書くと、そのタグになる（BlockView と同じ）
  const Heading = `h${headingLevel}` as const;
  // 「解説」の中の見出しは、1段下にする（h3 の下なら h4、h4 の下なら h5）
  const subLevel = (headingLevel + 1) as 4 | 5;
  const SubHeading = `h${subLevel}` as const;

  return (
    <div className={styles.expl} style={{ fontSize: `${fontScale}%` }} data-testid="explanation">
      {classification && (
        <section data-expl-section="classification">
          <Heading className={styles.explSection}>分類</Heading>
          <p>
            {CATEGORY_LABELS[classification.category]}　／　{SUB_CATEGORY_LABELS[classification.subCategory]}　／　難易度：
            {DIFFICULTY_LABELS[classification.difficulty]}
          </p>
        </section>
      )}

      <section data-expl-section="answer">
        <Heading className={styles.explSection}>正解</Heading>
        <p>
          正解：<b>{answer}</b>
          {yourAnswer && (
            <>
              　あなたの答え：<b>{yourAnswer.chosen ?? "未解答"}</b>
              {/*
                色だけでなく「正解」「不正解」の文字でも示す（色の見分けがつきにくい人にも伝わるように）。
                上の正誤の帯（「◯ 正解」「正解です」など）と同じ言い方にすると、同じ文字が2回並ぶので、
                ここでは「ア（不正解）」のように、答えに添える形にする
              */}
              <span className={yourAnswer.correct ? styles.verdictOk : styles.verdictNg}>
                {yourAnswer.correct ? "（正解）" : "（不正解）"}
              </span>
            </>
          )}
        </p>
      </section>

      <section data-expl-section="explanation">
        <Heading className={styles.explSection}>解説</Heading>
        {/* 薄い色の付いた枠。問題文（白い紙）と見分けやすくし、長い解説を読みやすくする */}
        <div className={styles.explBox}>
          {/* 動画解説（ある問題だけ。採点のあとに API が足す）。見出しの見た目は .expl の決まり（■）に合わせるので、部品のクラスは付けない */}
          <LessonMovie movie={movie} headingLevel={subLevel} headingClassName="" />
          {!hideAim && (
            <>
              <SubHeading>出題のねらい</SubHeading>
              <p>
                <InlineText text={aim} />
              </p>
            </>
          )}

          {expl.map((block, i) => (
            <BlockView key={i} block={block} headingLevel={subLevel} />
          ))}

          {/*
            トレース表（M11）。アルゴリズムの問題の多くに付いています。
            解説の文を読んだあとに、変数の値の移り変わりを表で確かめられるよう、
            解説の後ろ・選択肢ごとの解説の前に置きます。
            traceTable がない問題（セキュリティの問題など）では、見出しごと出しません。
          */}
          {traceTable && (
            <section aria-label="トレース表" data-trace-table>
              <SubHeading>トレース表</SubHeading>
              <BlockView block={traceTableToBlock(traceTable)} />
            </section>
          )}

          {/* 問題のプログラムを /playground で動かすリンク（プログラムのない問題では、部品が何も出さない） */}
          {program && <RunProgramLink questionId={program.id} blocks={program.blocks} />}

          <SubHeading>選択肢ごとの解説</SubHeading>
          {/*
            スマホ（640px 未満）では、CSS で表の形をやめ、1行を1つの枠にして「ア　解説の文…」と、記号の後ろに文を続ける
            （question.module.css の .notes。2026-12-12）。表のままだと、記号の列（「イ（正解）」の幅）の分だけ文の列が細くなり、
            390px の画面で文の幅が 153px（1行に約11文字）しかなかったため。
            role="table" などをはっきり書いておくのは、CSS で display を変えると、ブラウザによっては
            「表である」ことが読み上げソフトに伝わらなくなるためです（role を書いておけば、表のまま伝わる）。
          */}
          <table className={styles.notes} role="table">
            <tbody role="rowgroup">
              {choiceNotes.map(([choice, note]) => (
                // 正解の行は、背景色に加えて「（正解）」の文字でも区別する（色が見分けにくい人のため）
                <tr key={choice} role="row" className={choice === answer ? styles.right : undefined}>
                  <td role="cell">
                    {choice}
                    {choice === answer && "（正解）"}
                  </td>
                  <td role="cell">
                    <InlineText text={note} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
