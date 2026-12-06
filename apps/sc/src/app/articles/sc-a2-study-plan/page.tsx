/*
  ================================================================
  /articles/sc-a2-study-plan：支援士 科目A-2（午前Ⅱ）の勉強の進め方と1か月の計画
  ================================================================
  科目A-2 を4週間で仕上げる計画の例を、分野ごとの出題の割合から優先順位を決めて示す記事です
  （2026-12-06。検索語の調査 docs/research/sc/seo-keywords-2026-12-06.md の 2章の3）。
  令和8年度後期の日程（科目A群 2027-02-20〜03-02）から逆算できるようにした（この時期にだけ書ける切り口）。

  ■ 根拠
    - 日程・時間・問題数・合格基準は IPA の公式（申込受付期間及び試験実施期間のページ・試験要綱 Ver.5.6・新制度の発表）で
      確かめたもの（docs/research/sc/official-facts.md 2章、src/lib/ipa-sources.ts の kikan・youkou・newSystem）。
    - 分野ごとの割合は、このサイトで過去問 13回・325問を分けて数えたもの（既存の記事 sc-a2-topics と同じ数字）。
    - 4週間の割り振り・1日の時間は、公式の決まりではなく、このサイトの考え方の例。本文でもそう書く。
      「何時間で合格できる」とは書かない（人によって違い、言い過ぎになるため）。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SRC } from "@/lib/ipa-sources";

const SLUG = "sc-a2-study-plan";
export const metadata = articleMetadata(SLUG);

/** 本文の中のサイト内リンクの見た目（下線で、色だけに頼らずリンクだと分かるように） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "科目A-2 は何問正解すれば基準に届きますか？",
    answerText:
      "今の制度の基準は 100点満点で60点です。科目A-2 は25問で、試験要綱では1問4点なので、15問の正解が基準の目安になります。2027年度からの新制度の配点と合格基準は、まだ発表されていません。",
  },
  {
    question: "1か月で間に合いますか？",
    answerText:
      "これまでの勉強や仕事の経験によって、必要な時間は大きく違います。この記事の4週間の計画は、ほかの情報処理技術者試験などでセキュリティとネットワークの基本を学んだことがある人を想定した例です。基本から学ぶ人は、第1週の力試しの結果を見て、期間を長めにとってください。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      sources={[SRC.kikan, SRC.youkou, SRC.newSystem, SRC.pastQuestions, SRC.menjoA1]}
      toc={[
        { id: "goal", title: "ゴール：25問中15問を、時間内に安定してとる" },
        { id: "schedule", title: "令和8年度後期の日程から逆算する" },
        { id: "priority", title: "分野の割合から優先順位を決める" },
        { id: "plan", title: "4週間の計画の例" },
        { id: "daily", title: "1日の進め方" },
        { id: "start", title: "今日からはじめる" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        情報処理安全確保支援士試験（SC）の科目A-2（令和7年度までの名前は午前Ⅱ）を、4週間で仕上げる計画の例です。
        分野ごとの出題の割合から優先順位を決め、令和8年度後期の試験の日程から逆算します。
        計画は、このサイトの考え方の例で、公式の決まりではありません。このサイトは IPA とは関係のない、非公式の学習サイトです。
      </p>

      <ArticleSection id="goal" title="ゴール：25問中15問を、時間内に安定してとる">
        <p>
          今の制度の科目A-2 は、四肢択一の25問・40分です。試験要綱では1問4点で、基準は 100点満点の60点なので、<strong>25問中15問</strong>が目安です。
          2027年度からの新制度では、科目A-2 は25問・35分になる予定です（配点と基準はまだ発表されていません）。
        </p>
        <p>
          ねらいは「ぎりぎり15問」ではなく、本番の緊張や見たことのない問題があっても<strong>安定して18問前後</strong>とれる力です。
          科目A-1 か科目A-2 が基準に届かないと、科目B は採点されないためです。
        </p>
      </ArticleSection>

      <ArticleSection id="schedule" title="令和8年度後期の日程から逆算する">
        <ArticleTable
          caption="令和8年度後期の日程（IPA の発表）"
          head={["できごと", "日程"]}
          rows={[
            ["申込の受付", "2027年1月27日〜2月27日"],
            ["科目A-1・科目A-2 の試験", "2027年2月20日〜3月2日（期間の中で会場と日時を予約）"],
            ["科目B の試験", "2027年3月16日〜3月28日"],
            ["合格発表", "2027年6月ごろ"],
          ]}
        />
        <p>
          科目A群を2月下旬に受けるなら、<strong>1月下旬から4週間</strong>が、この記事の計画に合います。
          12月から始めれば、科目B に回せる時間を多くとれます。今の制度の科目B（記述式）は令和8年度で終わる予定なので、
          後期は今の形で受けられる最後の機会になる予定です。日程は変わることがあるので、
          <Ext href={SRC.kikan.url}>IPA の申込受付期間及び試験実施期間のページ</Ext>
          で確かめてください。
        </p>
        <p className="text-sm text-sub">
          科目A-1 は、応用情報技術者試験の合格などで免除できる場合があります（
          <Ext href={SRC.menjoA1.url}>IPA の科目A-1 試験免除のページ</Ext>
          ）。この記事は科目A-2 だけを扱います。
        </p>
      </ArticleSection>

      <ArticleSection id="priority" title="分野の割合から優先順位を決める">
        <p>
          このサイトで、過去13回・325問を分野で分けて数えた割合です（IPA が公表した数字ではありません）。
          約7割がセキュリティ、1割強がネットワークで、ここで点をとれるかが決め手です。
        </p>
        <ArticleTable
          caption="分野ごとの割合と、計画での扱い（割合はこのサイトの分類）"
          head={["分野", "割合", "計画での扱い"]}
          rows={[
            ["セキュリティ", "69%", "第1〜3週の中心。くり返し出る論点から"],
            ["ネットワーク", "11%", "第2週。メール・DNS・802.1X とプロトコルの基本"],
            ["データベース", "5%", "第3週の後半。SQL の実行結果など、くり返し出る論点だけ"],
            ["システム監査", "4%", "第3週の後半。内部統制・監査の指摘事項"],
            ["開発・サービスマネジメントなど", "10%", "第3週の後半。アジャイル・テストの技法・可用性の計算"],
          ]}
        />
        <p>
          くり返し出る論点の一覧は
          <Link href="/articles/sc-a2-topics" className={LINK}>
            科目A-2 の頻出論点と勉強のしかた
          </Link>
          の記事にあります。
        </p>
      </ArticleSection>

      <ArticleSection id="plan" title="4週間の計画の例">
        <ArticleTable
          caption="4週間の計画の例（このサイトの考え方）"
          head={["週", "やること", "使うもの"]}
          rows={[
            [
              "第1週",
              "力試しで弱い分野を見つける。そのあと、いちばん多い暗号・認証・PKI（SAML・PKI・CRYPTREC など）を固める",
              <>
                <Link href="/sets/sc-mock-01" className={LINK}>
                  模擬試験 第1回
                </Link>
                ・
                <Link href="/articles/sc-a2-crypto-auth" className={LINK}>
                  暗号・認証・PKI の記事
                </Link>
                ・
                <Link href="/sets/sc-p1-01" className={LINK}>
                  分野1の練習
                </Link>
              </>,
            ],
            [
              "第2週",
              "ネットワークセキュリティとネットワーク（OP25B・DNSSEC・802.1X・ファイアウォール・スパニングツリー）",
              <>
                <Link href="/articles/sc-a2-network" className={LINK}>
                  ネットワークの記事
                </Link>
                ・
                <Link href="/sets/sc-p3-01" className={LINK}>
                  分野3の練習
                </Link>
                ・
                <Link href="/sets/sc-p6-01" className={LINK}>
                  分野6の練習
                </Link>
              </>,
            ],
            [
              "第3週",
              "攻撃手法・Web・管理と制度を固め、後半でデータベース・開発・監査のくり返し出る論点を押さえる",
              <>
                <Link href="/articles/sc-a2-attacks-web" className={LINK}>
                  攻撃手法と Web の記事
                </Link>
                ・
                <Link href="/articles/sc-a2-management-law" className={LINK}>
                  管理・制度の記事
                </Link>
                ・
                <Link href="/practice" className={LINK}>
                  分野2・4・5・7 の練習
                </Link>
              </>,
            ],
            [
              "第4週",
              "本番と同じ時間で通しで解く。間違えた問題だけを解き直す",
              <>
                <Link href="/mock" className={LINK}>
                  模擬試験 第2〜4回
                </Link>
                ・
                <Ext href={SRC.pastQuestions.url}>IPA の過去問</Ext>
              </>,
            ],
          ]}
        />
        <p>
          IPA が公開している過去問（令和7年度秋期まで）も、仕上げに役立ちます。科目A-2 では、前の回とほぼ同じ問題がもう一度出ることがあるためです。
        </p>
      </ArticleSection>

      <ArticleSection id="daily" title="1日の進め方">
        <p>平日1時間・週末2時間ほどを想定した、1日の進め方の例です。</p>
        <Bullets
          items={[
            "10問解く（分野別の練習なら1回分）。分からない問題も、いったん答えを選ぶ。",
            "解説を読み、間違えた問題は「なぜその選択肢が誤りか」を自分の言葉で1行に書く。答えの記号ではなく、しくみを覚えるためです。",
            "前の日に間違えた問題を、もう一度解く。2回続けて正解したら、その論点は合格にする。",
          ]}
        />
        <p>
          時間を計るのは第4週からで十分です。最初のうちは、1問ずつしくみを理解することを優先してください。
          新制度の1問あたりの時間は約1.4分（35分で25問）です。
        </p>
      </ArticleSection>

      <ArticleSection id="start" title="今日からはじめる">
        <p>
          まずは模擬試験の第1回で、今の力と弱い分野を確かめるところから始めましょう。結果の画面で、分野ごとの正解の数が分かります。
        </p>
        <ArticleCta title="第1週：力試しから" href="/sets/sc-mock-01" label="模擬試験 第1回を解く（登録なし）">
          新しい制度の科目A-2 と同じ25問・35分の模擬試験です。第1回は登録しなくても解けます。無料の登録をすると、すべての回が解け、結果が記録に残ります。
        </ArticleCta>
        <p className="text-sm text-sub">
          2027年度からの科目B の形については、
          <Link href="/articles/sc-kamoku-b-multiple-choice" className={LINK}>
            新制度の科目B（選択式12問）の解き方の見通し
          </Link>
          の記事にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
