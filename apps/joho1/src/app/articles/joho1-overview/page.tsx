/*
  ================================================================
  /articles/joho1-overview：共通テスト「情報Ⅰ」とは？ 試験の日程・時間・配点と大問の形
  ================================================================
  試験の日程・時間割・試験時間と配点・解答の方式・出題の方針・出題範囲をまとめた記事。
  制度と数字は、大学入試センターの公式の資料（src/lib/exam-facts.ts の SOURCES と、下の YOUKOU・YORYO）で
  2026-11-29 に確かめたものだけを書き、末尾に出典を載せます。
  大問の形（第1問〜第4問の配点）は公式の発表ではなく、これまでの試験の形（docs/spec/12-joho1.md 3-2）なので、
  本文でそう分かるように書いています。平均点は確かめていないので書きません（12-joho1.md 3-3）。
  部品の使い方は src/components/article/ArticlePage.tsx。
*/

import Link from "next/link";

import {
  ArticleCta,
  ArticleFaq,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  type FaqItem,
  type Source,
} from "@/components/article/ArticlePage";
import { articleMetadata, formatArticleDate } from "@/lib/articles";
import { FACTS_CHECKED, SOURCES } from "@/lib/exam-facts";

const SLUG = "joho1-overview";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** この記事の出典（すべて 2026-11-29 に中身を確かめた） */
const ARTICLE_SOURCES: Source[] = [
  { label: SOURCES.r9.title, url: SOURCES.r9.url },
  {
    label: "令和9年度 大学入学共通テスト実施要項（大学入試センター・PDF）",
    url: "https://www.dnc.ac.jp/albums/abm.php?d=753&f=abm00017382.pdf",
  },
  { label: SOURCES.method.title, url: SOURCES.method.url },
  { label: SOURCES.policy.title, url: SOURCES.policy.url },
  {
    label: "令和7年度試験 試作問題「情報」の概要（大学入試センター・PDF）",
    url: "https://www.dnc.ac.jp/albums/abm.php?d=744&f=abm00003141.pdf",
  },
  {
    label: "高等学校学習指導要領（平成30年告示）第2章 第10節 情報（文部科学省・PDF）",
    url: "https://www.mext.go.jp/content/20230120-mxt_kyoiku02-100002604_03.pdf",
  },
];

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "2027年の共通テストで「情報Ⅰ」は何日の何時からですか？",
    answerText:
      "本試験の2日め、2027年1月17日（日）の17時00分〜18時00分です（大学入試センターの令和9年度の実施要項）。数学②のあと、2日めの最後の科目です。",
  },
  {
    question: "第1問〜第4問の配点は公式に決まっていますか？",
    answerText:
      "公式の資料に書かれているのは「60分・100点」までで、大問ごとの配点は発表されていません。第1問20点・第2問30点・第3問25点・第4問25点というのは、これまでの試験の形です。",
  },
  {
    question: "プログラムは Python などで出題されますか？",
    answerText:
      "出題されません。授業で使う言語は学校によって違うため、初めて見ても読める、大学入試センター独自のプログラムの表記が使われます。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      checked={formatArticleDate(FACTS_CHECKED)}
      sources={ARTICLE_SOURCES}
      toc={[
        { id: "what", title: "どんな試験か" },
        { id: "schedule", title: "2027年の日程と時間割" },
        { id: "format", title: "試験時間・配点・答え方" },
        { id: "policy", title: "出題の方針" },
        { id: "range", title: "出題範囲（4つの分野）" },
        { id: "structure", title: "これまでの試験の大問の形" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        大学入学共通テストの「情報Ⅰ」は、高校の必修の科目『情報Ⅰ』の内容から出題される試験です。この記事では、2027年（令和9年度）の試験の日程と時間割、試験時間と配点、出題の方針と範囲を、大学入試センターの資料をもとにまとめます。あわせて、これまでの試験で続いている大問の形も紹介します。
      </p>

      <ArticleSection id="what" title="どんな試験か">
        <p>
          共通テストの教科「情報」の出題科目は『情報Ⅰ』の1つです。令和7年度（2025年1月）の試験から始まった科目で、大学入試センターは、それに向けて試作問題とその概要を公開しています。
        </p>
        <p>
          知識をそのまま答える問題だけでなく、身近な場面の資料やプログラム、データのグラフを読み、その場で考える問題が多いのが特徴です。
        </p>
      </ArticleSection>

      <ArticleSection id="schedule" title="2027年の日程と時間割">
        <ArticleTable
          caption="令和9年度（2027年）の共通テストの日程（大学入試センターの資料より）"
          head={["項目", "内容"]}
          rows={[
            ["本試験", "2027年1月16日（土）・17日（日）"],
            ["情報Ⅰの時間", "2日め（1月17日）の17:00〜18:00。数学②のあとの、2日めの最後の科目"],
            ["追試験・再試験", "2027年1月23日（土）・24日（日）"],
          ]}
        />
        <p>
          情報Ⅰは、2日めの数学①・数学②のあとに受けることになります。1日の最後の60分なので、模擬試験を解くときも、疲れた状態で集中を保つ練習になるよう、夕方の時間に通して解いてみるのもよい方法です。
        </p>
      </ArticleSection>

      <ArticleSection id="format" title="試験時間・配点・答え方">
        <Bullets
          items={[
            "試験時間と配点：60分・100点（「令和9年度 出題教科・科目の出題方法等」）",
            "答え方：共通テストは、主に選択肢から選ぶ形で出題され、解答はマーク方式です（実施要項）",
          ]}
        />
        <p>
          マーク方式なので、空欄（ア・イ・ウ…）ごとに、解答群の番号を選んでマークします。数値を答える空欄では、1桁ずつマークする形がこれまでの試験で使われています。
        </p>
      </ArticleSection>

      <ArticleSection id="policy" title="出題の方針">
        <p>大学入試センターの「問題作成方針」は、『情報Ⅰ』について、おおむね次のことを示しています（要旨）。</p>
        <Bullets
          items={[
            "身の回りや社会のできごとを「情報とその結び付き」として捉え、情報技術を使って問題を見つけ、解決していく過程を大切にする",
            "社会や身近な生活の題材や、受験者が初めて見る資料も使い、情報社会と人との関わりや、情報の科学的な理解をもとに考える力を問う",
            "プログラムは、授業でいろいろな言語が使われることから、初めて見ても分かる大学入試センター独自の表記で出題する",
          ]}
        />
        <p>
          プログラムの表記の読み方は「
          <Link href="/articles/joho1-program-notation" className={LINK}>
            共通テスト「情報Ⅰ」のプログラム表記の読み方
          </Link>
          」でくわしく説明しています。
        </p>
      </ArticleSection>

      <ArticleSection id="range" title="出題範囲（4つの分野）">
        <p>
          「出題方法等」では、とくに書かれていない場合、出題科目の名前にある学習指導要領の科目の内容をまとめたものが出題範囲になる、とされています。『情報Ⅰ』の学習指導要領の内容は、次の4つです。
        </p>
        <ArticleTable
          caption="学習指導要領の『情報Ⅰ』の4つの分野（内容は要旨）"
          head={["分野", "名前", "主な内容（例）"]}
          rows={[
            ["(1)", "情報社会の問題解決", "問題の発見・解決の方法、情報に関する法規や制度、情報セキュリティ、情報モラル"],
            ["(2)", "コミュニケーションと情報デザイン", "メディアとコミュニケーション手段の特性、情報デザインの考え方と方法"],
            ["(3)", "コンピュータとプログラミング", "コンピュータのしくみと情報の内部の表し方、アルゴリズムとプログラミング、モデル化とシミュレーション"],
            ["(4)", "情報通信ネットワークとデータの活用", "ネットワークのしくみとプロトコル、情報セキュリティを守る技術、データの蓄積・管理と収集・整理・分析"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="structure" title="これまでの試験の大問の形">
        <p>
          ここからは公式の発表ではなく、これまでの試験（2025年と2026年の本試験・追試験）で続いている形です。2027年も同じ形になるとは限りません。
        </p>
        <ArticleTable
          caption="これまでの試験の大問の形（公式の発表ではありません）"
          head={["大問", "配点", "中身"]}
          rows={[
            ["第1問", "20点", "4つの分野から出る小問の集まり"],
            ["第2問 A・B", "15点＋15点", "身近な情報システムのしくみ、シミュレーションやデータの表し方など"],
            ["第3問", "25点", "プログラミング（プログラムを読む → 空欄を埋める → 直したり広げたりする）"],
            ["第4問", "25点", "データの活用（表・散布図・箱ひげ図・回帰直線などを読む）"],
          ]}
        />
        <p>
          これまでは全問を解く形で、選ぶ問題はありませんでした。配点の多い第3問（プログラム）と第4問（データの活用）で半分をしめるので、この2つの対策が大切です。第4問の頻出テーマは「
          <Link href="/articles/joho1-data-analysis" className={LINK}>
            データの活用（第4問型）の頻出テーマ
          </Link>
          」にまとめています。
        </p>
        <ArticleCta title="本番と同じ形で解いてみる" href="/mock" label="模擬試験を解く（登録なし）">
          60分・100点、第1問〜第4問の形の模擬試験です。苦手な論点は「
          <Link href="/practice" className={LINK}>
            論点の練習
          </Link>
          」でくり返し解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
