/*
  ================================================================
  /articles/kamoku-b-overview：記事「基本情報 科目Bとは？」
  ================================================================
  科目Bの全体像（形式・出題範囲・科目Aとの関係・合格の条件・以前の試験との違い）を1ページで説明する記事です。
  ほかの記事への入口（親の記事）にもなります。

  ■ 書いてあることの根拠
    制度や数字は、docs/research/fe-kamoku-b-facts-2026-11-14.md（IPA の公式資料で確かめた事実集）にあることだけを
    書いています。以前の試験（午前・午後）の時間と問題数は、IPA の 2022年4月25日のページで 2026-11-15 に確かめました。
    「公式には書かれていないこと」（何問正解で合格か、など）は、書かれていないと分かるように書いています。
    制度が変わったら、本文と、src/lib/articles.ts の updated（更新日）を直します。

  ■ 句読点
    記事の本文は、画面の文言と同じ「、」「。」です（CLAUDE.md「文章の書き方」）。
*/

import Link from "next/link";

import {
  ArticleCta,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  type Source,
  type TocItem,
} from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";

/** この記事の名前（URL と、src/lib/articles.ts の一覧で使う） */
const SLUG = "kamoku-b-overview";

// 題名・説明・正規の URL・SNS のカード（src/lib/articles.ts）
export const metadata = articleMetadata(SLUG);

const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 目次（下の ArticleSection の id・見出しと同じものを書く） */
const TOC: TocItem[] = [
  { id: "format", title: "科目Bはどんな試験か" },
  { id: "scope", title: "出題範囲：アルゴリズムとプログラミング、情報セキュリティ" },
  { id: "kamoku-a", title: "科目Aとの関係と、合格の条件" },
  { id: "changes", title: "以前の午後試験から変わったこと" },
  { id: "schedule", title: "受験の時期と、これからの予定" },
  { id: "difficulty", title: "科目Bの練習が難しい理由" },
  { id: "start", title: "何から始めればよいか" },
];

/** 出典（IPA の公式資料） */
const SOURCES: Source[] = [
  {
    label: "IPA 試験要綱 Ver.5.6（試験時間・出題数・採点方式・出題範囲）",
    url: "https://www.ipa.go.jp/shiken/syllabus/rcu1hd00000141gq-att/youkou_ver5_6.pdf",
  },
  { label: "IPA 基本情報技術者試験（FE）のページ", url: "https://www.ipa.go.jp/shiken/kubun/fe.html" },
  {
    label: "IPA 基本情報技術者試験・情報セキュリティマネジメント試験の制度変更（2022年4月25日）",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2022/20220425.html",
  },
  {
    label: "IPA 試験で使用する情報技術に関する用語・プログラム言語など Ver.5.1（擬似言語の記述形式）",
    url: "https://www.ipa.go.jp/shiken/syllabus/doe3um0000002djj-att/shiken_yougo_ver5_1.pdf",
  },
  { label: "IPA 公開問題（情報セキュリティマネジメント試験・基本情報技術者試験）", url: "https://www.ipa.go.jp/shiken/mondai-kaiotu/sg_fe/koukai/index.html" },
  { label: "IPA 統計情報（基本情報技術者試験）", url: "https://www.ipa.go.jp/shiken/reports/toukei_fe.html" },
  { label: "IPA スケジュール、手数料など", url: "https://www.ipa.go.jp/shiken/mousikomi/schedule.html" },
  { label: "IPA 科目A試験免除制度 基本情報技術者試験（FE）", url: "https://www.ipa.go.jp/shiken/about/menjo-fe.html" },
  {
    // IPA から申込みの業務を任されている会社のページ（科目A・科目Bを別の日に受けられないこと、終了後の評価点の表示）
    label: "株式会社シー・ビー・ティ・ソリューションズ 基本情報技術者試験（IPA の申込み業務の委託先）",
    url: "https://cbt-s.com/examinee/examination/fe",
  },
  {
    label: "IPA CBT 方式で実施する試験の2027年1月以降の実施予定について（2026年11月5日）",
    url: "https://www.ipa.go.jp/shiken/2026/cbt-202701-yotei.html",
  },
  {
    label: "IPA 試験の見直しの検討状況について（2026年3月31日）",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2025/20260331.html",
  },
];

/** 記事「基本情報 科目Bとは？」のページ */
export default function KamokuBOverviewArticle() {
  return (
    <ArticlePage slug={SLUG} toc={TOC} sources={SOURCES} checked="2026年11月14日">
      <p>
        基本情報技術者試験（FE）は、科目Aと科目Bの2つの試験でできています。このうち科目Bは、プログラムを読んで考える問題と、
        情報セキュリティの問題が出る試験です。この記事では、科目Bの形式・出題範囲・合格の条件を、IPA（独立行政法人情報処理推進機構）の
        公式資料をもとにまとめます。
      </p>

      <ArticleSection id="format" title="科目Bはどんな試験か">
        <p>
          科目Bは、<strong>100分で20問</strong>を解く試験です。選択問題はなく、20問すべてに答えます。問題ごとに、いくつかの選択肢から1つを選ぶ形式（多肢選択式）です。
        </p>
        <ArticleTable
          caption="科目Aと科目Bの形式"
          head={["", "試験時間", "出題数", "形式", "問われること"]}
          rows={[
            ["科目A", "90分", "60問", "四肢択一", "知識"],
            ["科目B", "100分", "20問", "多肢選択式", "技能"],
          ]}
        />
        <p>
          試験は、試験会場のパソコンに表示された問題に答える CBT（Computer Based Testing）方式で行われます。日時と会場は、申し込むときに自分で選びます。
          {/* CBT の当日の流れや時間の使い方は、時間配分の記事に寄せる。同じ話を2つの記事にくわしく書くと、
              検索で「CBT」の語を2つの記事が取り合い、どちらも上がりにくくなるため（docs/research/seo-gsc-2026-11-23.md） */}
          CBT 方式での当日の流れと100分の使い方は、
          <Link href="/articles/kamoku-b-time-management" className={LINK}>
            科目Bの時間配分
          </Link>
          の記事で説明しています。
        </p>
        <p>
          なお、試験要綱には、20問のうち評価に使われるのは19問で、残りの1問は「今後出題する問題を評価するため」に使われる、と書かれています。
          どの問題がそれに当たるかは分からないので、受験する側は20問すべてを同じように解くことになります。
        </p>
      </ArticleSection>

      <ArticleSection id="scope" title="出題範囲：アルゴリズムとプログラミング、情報セキュリティ">
        <p>
          20問の内訳は、試験要綱で<strong>「アルゴリズムとプログラミング」が16問、「情報セキュリティ」が4問</strong>と決められています。
          アルゴリズムの問題の解き方は
          <Link href="/articles/kamoku-b-algorithm" className={LINK}>
            科目Bアルゴリズムの解き方
          </Link>
          、情報セキュリティの問題の読み方は
          <Link href="/articles/kamoku-b-security" className={LINK}>
            科目Bの情報セキュリティ
          </Link>
          の記事で説明しています。
        </p>
        <p>出題範囲は、次の5つです（試験要綱「科目B 試験の出題範囲」から、主な内容を抜き出しました）。</p>
        <ArticleTable
          caption="科目Bの出題範囲"
          head={["項目", "主な内容"]}
          rows={[
            ["1. プログラミング全般", "要求仕様の把握、プログラムの実装、既存のプログラムの解読と変更、処理の流れや変数の変化の想定、テスト、誤りの特定と修正"],
            ["2. プログラムの処理の基本要素", "型、変数、配列、代入、算術演算、比較演算、論理演算、選択処理、繰返し処理、手続・関数の呼出し"],
            ["3. データ構造及びアルゴリズム", "再帰、スタック、キュー、木構造、グラフ、連結リスト、整列、文字列処理"],
            ["4. プログラミングの諸分野への適用", "数理・データサイエンス・AI などの分野を題材としたプログラム"],
            ["5. 情報セキュリティの確保", "マルウェアからの保護、バックアップ、ログ取得及び監視、脆弱性管理、利用者アクセスの管理、運用状況の点検 など"],
          ]}
        />
        {/*
          表の「3. データ構造及びアルゴリズム」に出てくる分野ごとに、詳しく説明した記事へリンクします（2026-11-25 の SEO の更新）。
          なぜ：この記事は「基本情報 科目b」のような大きな語を受け持つ入口のページです。入口から分野ごとの記事へ
          リンクすると、読む人が次に読む記事を見つけやすくなり、検索エンジンにも記事どうしの関係が伝わります。
          リンクの文字には「二分探索」「ソート」など、その分野で検索するときの語を入れています。
        */}
        <p>
          よく出る分野は、それぞれ記事で読み方を説明しています。
          <Link href="/articles/kamoku-b-search" className={LINK}>
            線形探索・二分探索の読み方
          </Link>
          、
          <Link href="/articles/kamoku-b-sort" className={LINK}>
            整列（バブルソート・選択ソート・挿入ソート）
          </Link>
          、
          <Link href="/articles/kamoku-b-recursion" className={LINK}>
            再帰の読み方
          </Link>
          、
          <Link href="/articles/kamoku-b-data-structures" className={LINK}>
            スタック・キュー・連結リストの読み方
          </Link>
          、
          <Link href="/articles/kamoku-b-tree-graph" className={LINK}>
            二分木・グラフの読み方
          </Link>
          、
          <Link href="/articles/kamoku-b-class" className={LINK}>
            クラス（オブジェクト指向）の読み方
          </Link>
          の記事があります。
        </p>
        <p>
          プログラムは、C や Java のような実際のプログラム言語ではなく、<strong>擬似言語</strong>（試験のために決められた書き方）で書かれています。
          書き方の決まり（代入は「←」、選択処理は if 〜 endif、繰返しは while 〜 endwhile や for 〜 endfor など）は、IPA が「擬似言語の記述形式」として公開していて、問題冊子にも載っています。
          このサイトの
          <Link href="/playground" className={LINK}>
            擬似言語を動かすページ
          </Link>
          では、擬似言語のプログラムをブラウザの中で実行して、変数の値の移り変わりを確かめられます。
          記号の一覧と読み違えやすい点は、
          <Link href="/articles/kamoku-b-pseudocode" className={LINK}>
            擬似言語の読み方の記事
          </Link>
          にまとめています。
        </p>
        <p>
          配列の要素番号がいくつから始まるかは、記述形式では決められていません。多くの問題では、問題文の中に「配列の要素番号は1から始まる」のような注記があります。
          問題を解くときは、この注記を読み落とさないことが大切です。
        </p>
      </ArticleSection>

      <ArticleSection id="kamoku-a" title="科目Aとの関係と、合格の条件">
        <p>
          科目Aと科目Bは、<strong>同じ日に続けて</strong>受けます。科目Aが終わってから科目Bが始まるまでの間に、最長で10分の休憩を取れます。科目Bだけを別の日に受けることはできません。
        </p>
        <p>
          採点は、どちらの科目も IRT（Item Response Theory：項目応答理論）という方式で行われ、1,000点満点の評価点が出ます。
          合格の条件は、<strong>科目Aと科目Bの評価点が、どちらも600点以上</strong>であることです。片方が高くても、もう片方が600点に届かなければ合格になりません。
        </p>
        <p>
          IRT で評価点を出すため、試験要綱では「配点割合はない」とされています。つまり「1問○点」という決まりはなく、
          「何問正解すれば600点になるか」も公式には示されていません。その理由と、練習での目標の考え方は
          <Link href="/articles/kamoku-b-passing-score" className={LINK}>
            科目Bの合格点の記事
          </Link>
          で説明しています。
        </p>
        <p>
          IPA が認定した講座を受けて修了試験に合格すると、科目Aが1年間免除される制度（科目A試験免除制度）もあります。その場合も、科目Bは受ける必要があります。
        </p>
        <ArticleTable
          caption="基本情報技術者試験の合格率（科目A・科目Bの両方で基準点以上だった人の割合）"
          head={["年度", "受験者数", "合格者数", "合格率"]}
          rows={[
            ["令和5年度", "121,611人", "57,278人", "47.1%"],
            ["令和6年度", "133,732人", "54,501人", "40.8%"],
            ["令和7年度", "147,186人", "56,370人", "38.3%"],
          ]}
        />
        <p className="text-sm text-sub">
          IPA の統計資料から。これは試験全体の合格率で、科目Bだけの合格率は、表としては公表されていません。
        </p>
      </ArticleSection>

      <ArticleSection id="changes" title="以前の午後試験から変わったこと">
        <p>
          今の形式は、2023年4月に始まりました。それより前は「午前試験」と「午後試験」に分かれていて、科目Bは、以前の午後試験にあたる位置にあります。
          IPA の発表によると、主に次の点が変わりました。
        </p>
        <ArticleTable
          caption="以前の午後試験と、今の科目B"
          head={["", "以前の午後試験", "今の科目B"]}
          rows={[
            ["試験時間", "150分", "100分"],
            ["出題数と解答数", "11問のうち5問に解答（選択問題あり）", "20問すべてに解答（選択問題なし）"],
            ["問題の大きさ", "大問（長い問題文に、いくつかの設問）", "小問（1問ごとに独立した問題）"],
            ["プログラム言語", "個別のプログラム言語（C、Java、Python、アセンブラ言語、表計算ソフト）による出題があった", "擬似言語に統一"],
            ["実施の時期", "年2回（上期・下期の決まった期間）", "一年を通して、随時"],
          ]}
        />
        <p>このとき、採点も IRT に基づく方式に変わりました。</p>
        <p>
          古い参考書や過去問題集には、以前の午後試験の形式のものがあります。長い問題文を読む大問や、個別のプログラム言語の問題は、今の科目Bには出ません。
          教材を選ぶときは、今の形式（2023年4月以降）に合わせたものかどうかを確かめてください。
        </p>
      </ArticleSection>

      <ArticleSection id="schedule" title="受験の時期と、これからの予定">
        <p>
          基本情報技術者試験は、一年を通して随時行われています。受験手数料は7,500円（税込）です。試験が終わると、その場の画面で評価点を確かめられます。
        </p>
        <p>これから受験する人は、次の2つの予定に注意してください（どちらも IPA の発表によるものです）。</p>
        <Bullets
          items={[
            <>
              <strong>2026年12月28日から、CBT 方式の試験が一時休止されます</strong>（システムの入れ替えのため）。再開は2027年1月下旬の予定です。
              年内に申し込んだ人は、2026年12月27日までに受験する必要があります。再開後の受験料や申込み方法などは、「決まり次第お知らせ」とされています。
              休止期間中の注意点と勉強計画は、
              <Link href="/articles/kamoku-b-cbt-suspension" className={LINK}>
                CBT休止期間の受験計画と対策
              </Link>
              の記事にまとめています。
            </>,
            <>
              IPA は2026年3月に、試験全体の見直しの案を公表しました。新しい制度は2027年度の春ごろに始まる予定とされています。
              案では、基本情報技術者試験は続き、科目Bは100分・20問のままです。出題範囲は表記の一部が変わりますが、「試験で問う知識・技能の範囲そのものに変更はありません」とされています。
              案の段階なので、内容は変わる可能性があります。
            </>,
          ]}
        />
      </ArticleSection>

      <ArticleSection id="difficulty" title="科目Bの練習が難しい理由">
        <p>科目Bは、知識を覚えるだけでは点が取りにくい試験です。公式の情報から分かる範囲でも、練習を難しくしている点が3つあります。</p>
        <Bullets
          items={[
            <>
              <strong>公開されている問題が少ない。</strong>
              IPA が公開しているのは、サンプル問題（20問のセットなど）と、各年度の公開問題です。公開問題は、実際の試験の20問のうち6問だけです。
            </>,
            <>
              <strong>公式の解説がない。</strong>
              公開問題とサンプル問題には解答（正解の記号）はありますが、なぜその答えになるかの解説はありません。
            </>,
            <>
              <strong>時間に余裕がない。</strong>
              100分で20問なので、1問あたり平均5分です。プログラムの動きを追う問題は時間がかかるので、解き方だけでなく、時間の使い方の練習も必要です。
            </>,
          ]}
        />
        <p>
          そのため、IPA の公開問題・サンプル問題に加えて、今の形式に合わせて作られた、解説つきの問題で練習するのが現実的です。
        </p>
      </ArticleSection>

      <ArticleSection id="start" title="何から始めればよいか">
        <p>おすすめの順番は、次のとおりです。</p>
        <Bullets
          items={[
            "まず、IPA のサンプル問題か、本番と同じ20問のセットを1回解いて、どんな問題が出るかを知る。",
            "擬似言語の書き方と、プログラムの動きを紙の上で追う練習（トレース）を、短い問題でくり返す。",
            "分野ごとに解いて、苦手な分野を見つける。",
            "仕上げに、時間を測って20問を通して解く。",
          ]}
        />
        <p>
          つまずき方ごとの勉強の進め方は
          <Link href="/articles/kamoku-b-study-method" className={LINK}>
            科目B対策の勉強法
          </Link>
          、トレースのやり方は
          <Link href="/articles/kamoku-b-trace" className={LINK}>
            科目Bのトレースのやり方
          </Link>
          、時間の使い方は
          <Link href="/articles/kamoku-b-time-management" className={LINK}>
            科目Bの時間配分
          </Link>
          の記事で説明しています。IPA が公開している問題（公開問題・サンプル問題）の一覧は
          <Link href="/articles/kamoku-b-past-questions" className={LINK}>
            科目Bの過去問はどこにある？
          </Link>
          、受験日から逆算した計画の立て方は
          <Link href="/articles/kamoku-b-study-time" className={LINK}>
            科目Bの勉強時間の目安
          </Link>
          の記事にまとめています。
        </p>
        <ArticleCta title="まず1回、本番と同じ形式で解いてみる" href="/sets/mock-01" label="模擬試験 第1回を解く（無料）">
          <p>
            このサイトの模擬試験は、本番と同じ20問（アルゴリズムとプログラミング16問・情報セキュリティ4問）・100分です。全17回すべて無料で、第1〜3回は会員登録をしなくても解けます。全問に解説があります。
          </p>
        </ArticleCta>
        <p className="text-sm text-sub">
          短い時間で試したいときは、5問だけの
          <Link href="/practice" className={LINK}>
            練習セット
          </Link>
          もあります（こちらもすべて無料。第1〜5回は会員登録なしで解けます）。
        </p>
      </ArticleSection>
    </ArticlePage>
  );
}
