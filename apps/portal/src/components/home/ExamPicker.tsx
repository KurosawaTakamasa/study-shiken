/*
  ================================================================
  トップの「試験を選ぶ」（全部の試験の小さなカードの一覧。2026-12-13 開発者の決定「案B」）
  ================================================================
  ■ なぜ作ったか
    前のトップは、ヒーロー（試験の名前を7つ並べた長い文）・登録の案内・「目的から選ぶ」の説明で最初の画面がうまり、
    試験のカードは PC でも上から 1010px（最初の画面の外）にありました。来た人がいちばんしたいのは「試験を選ぶ」ことなので、
    見出しのすぐ下に、全部の試験を小さなカードで並べ、1画面の中で「選ぶ → 押す」ができるようにしました。
    くわしいカード（対応の札・できること）・比べる表・記事は、この下の分野ごとのまとまり（CategorySection.tsx）に残しています。

  ■ 並べ方
    分野ごと（情報処理技術者試験・クラウド・AI の資格・共通テスト）に、短い見出しと「だれ向けか」の一言、その下にカード。
    PC の見た目：5列のます目（今の分野は、どれも1段に収まる。いちばん多いクラウド・AI が5つ）。
    スマホ・タブレットの見た目（mob:）：左に小さな色の札、右に名前の、横長の行（1列。640px 以上は2列）。
      カードを横に流す形（HSCROLL）にしないのは、ここは「全部が見渡せる」ことが大事で、隠れたカードがあると選びにくいため。

  ■ 色と大きな文字
    カードの色の札（Thumb）は、各試験のサイトのアクセントの色（--color-exam-<id>。docs/design/brand.md の 8章）。
    入口でカードを選んでサイトへ移ったときに、同じ色で「つながっている」と分かるようにするためです。
    G検定だけは、一覧の ID（"g-kentei"）と色の名前の ID（"gk"）が違うので、examLook で読みかえます（src/lib/mypage-format.ts）。

  だれが見ても同じ中身なので、サーバーで HTML を作る部品（"use client" なし）です。
*/

import { Thumb } from "@study-shiken/ui/MobileParts";
import { PhraseWrap } from "@study-shiken/ui/PhraseWrap";

import { examHref, statusLabel, type ExamCategory, type ExamEntry } from "@/lib/exams";
import { artMotifOfExam, examLook } from "@/lib/mypage-format";

/** カードの外側の見た目（白い面・薄い枠・角の丸み。マウスを乗せると枠が濃くなる） */
const CARD =
  "group flex h-full flex-col overflow-hidden rounded-xl border border-line/70 bg-paper shadow-card transition-colors hover:border-navy mob:flex-row mob:items-center mob:gap-3 mob:p-2";

/**
 * 試験の小さなカード1枚の中身（色の札・名前・一言）。
 *
 * @param props.exam 試験の情報
 */
function PickBody({ exam }: { exam: ExamEntry }) {
  const look = examLook(exam);
  return (
    <>
      {/*
        色の札（飾り。Thumb の中で aria-hidden なので読み上げない）。
        PC では上に横長の帯、スマホでは左に小さな札（幅 80px・高さ 56px）にして、行の高さをおさえる。
        札の幅を 80px にしているのは、いちばん長い文字「JOHO1」が入りきるようにするため。
      */}
      <Thumb
        mark={look.mark}
        color={look.color}
        art={artMotifOfExam(look.exam)}
        kind="exam"
        small
        className="aspect-[3/1] w-full rounded-none mob:aspect-auto mob:h-14 mob:w-20 mob:shrink-0 mob:rounded-lg mob:p-2"
      />
      <span className="flex flex-1 flex-col p-3 mob:p-0">
        {/* 試験名（折り返し方は下の ExamName の説明） */}
        <ExamName name={exam.name} />
        {/*
          できることの1つめ（例：本番と同じ65問・90分の模擬試験）。どの試験かを見分ける手がかりになる。
          PhraseWrap で文節の切れ目で折り返す（「模／擬試験」のように語の途中で折れないように。2026-12-16）
        */}
        <PhraseWrap text={exam.features[0]} className="mt-1 text-xs leading-relaxed text-sub" />
      </span>
    </>
  );
}

/**
 * 小さなカードの試験名。名前に「（…）」の補足があるとき（例：「G検定（ジェネラリスト検定）」）は、
 * 本体と補足を別のかたまりにして、補足を少し小さい文字で2行めに出す（2026-12-13 開発者の依頼「うまく2行にして」）。
 *
 * なぜ分けるのか：ふつうに折り返すと、PC の5列のカードでは「G検定（ジェネラ／リスト検定）」のように
 * 語の途中で折れて3行になっていた。inline-block（中では折り返さない、ひとかたまりの箱）にすると、
 * 折り返すのは「本体」と「補足」の間だけになる。補足を text-sm（14px）にしたのは、
 * 「（ジェネラリスト検定）」の11文字が、いちばん狭いカードの幅（約160px）に1行で入るようにするため。
 *
 * @param props.name 試験名（入口の一覧の name）
 */
function ExamName({ name }: { name: string }) {
  const cls = "leading-snug font-bold text-navy group-hover:underline";
  const at = name.indexOf("（");
  if (at <= 0) {
    /*
      文節の切れ目で折り返す（「ソリューションアーキ／テクト」のように語の途中で折れないように）。
      前は CSS の word-break: auto-phrase にしていたが、Chrome・Edge でしか効かず、Mac の Safari では語の途中で折れていた
      （2026-12-16 開発者の指摘）。PhraseWrap はサーバーで文節の間に折り返しの印を入れるので、どのブラウザでも効く。
    */
    return <PhraseWrap text={name} className={cls} />;
  }
  return (
    <span className={cls}>
      <span className="inline-block">{name.slice(0, at)}</span>
      <span className="inline-block text-sm">{name.slice(at)}</span>
    </span>
  );
}

/**
 * 「試験を選ぶ」の一覧。
 *
 * @param props.groups 分野と、その分野の試験の組（src/lib/exams.ts の groupExamsByCategory）
 * @param props.className 外側に足すクラス（page.tsx で、並びの順番の印 portal-picker を付ける）
 */
export function ExamPicker({ groups, className = "" }: { groups: { category: ExamCategory; exams: ExamEntry[] }[]; className?: string }) {
  return (
    <section aria-labelledby="home-goal" className={`mb-10 ${className}`} data-testid="exam-picker">
      {/*
        id="home-goal" は前の「目的から選ぶ」と同じ（下のタブバーの「試験」と、登録の欄の「先に問題を解いてみる」の移動先）。
        scroll-mt-4 ＝ そこへ移ってきたとき、見出しが画面の端にくっつかないように上を少しあける
      */}
      <h2 id="home-goal" className="section-title mb-4 scroll-mt-4">
        試験を選ぶ
      </h2>
      <div className="space-y-5">
        {groups.map(({ category, exams }) => (
          <div key={category.id} data-testid={`picker-${category.id}`}>
            {/* 分野の名前と、だれ向けか。色の縦線は、下の分野のまとまりの見出しと同じ分野の色（色だけでなく文字でも分ける） */}
            <div className={`mb-2 flex flex-wrap items-baseline gap-x-3 border-l-4 pl-2 ${category.accent.headLeft}`}>
              <h3 className="text-base font-bold text-ink">{category.title}</h3>
              <p className="text-sm text-sub">{category.goal}</p>
            </div>
            <ul className="grid grid-cols-5 gap-3 mob:grid-cols-1 mob:gap-2 mob:sm:grid-cols-2">
              {exams.map((exam) => {
                const href = examHref(exam);
                return (
                  <li key={exam.id}>
                    {href !== null ? (
                      // 別のサイト（サブドメイン）へ移るので、Next.js の Link ではなく、ふつうの <a> を使う
                      <a
                        href={href}
                        className={`${CARD} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sel`}
                        data-testid={`pick-${exam.id}`}
                      >
                        <PickBody exam={exam} />
                      </a>
                    ) : (
                      // 準備中の試験は押せない形で、文字でも「準備中」と伝える（色だけで伝えない）
                      <div className={`${CARD} opacity-70`} data-testid={`pick-${exam.id}`}>
                        <PickBody exam={exam} />
                        <span className="px-3 pb-3 text-xs font-bold text-sub mob:px-0 mob:pb-0">{statusLabel(exam.status)}</span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
