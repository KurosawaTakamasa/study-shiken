/*
  ================================================================
  /articles/sc-a2-topics：支援士 科目A-2（午前Ⅱ）の頻出論点と勉強のしかた
  ================================================================
  記事の担当の下書き（docs/research/sc/articles/sc-a2-topics.md。2026-12-05）を、記事のページにしたもの。
  中身・数字・出典は下書きのとおりで、言い回しだけを整えた（事実は足さない・変えない）。

  ■ 数字のもと
    分野・論点ごとの問題数は、IPA が公開している午前Ⅱ の過去問（平成31年度春期〜令和7年度秋期の13回・325問）を、
    このサイトで分類して数えたもの（docs/research/sc/am2-all.csv と topics.md）。IPA が公表した数字ではないので、本文にそう書く。

  ■ 書かないもの
    - 過去問の問題文・選択肢（IPA の著作物なので、論点の名前と傾向だけを書く）
    - 問題プールの問題の正解・解説（記事はだれでも読めるため。CLAUDE.md の「絶対に守るルール」1）
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SRC } from "@/lib/ipa-sources";

const SLUG = "sc-a2-topics";
export const metadata = articleMetadata(SLUG);

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "令和8年度の科目A-2 の問題は見られますか？",
    answerText:
      "見られません。CBT 方式になった令和8年度からの試験問題は、IPA が非公開にしています。公開されている過去問は令和7年度秋期までです。",
  },
  {
    question: "科目A-2 を免除できる方法はありますか？",
    answerText:
      "IPA が認定した大学・大学院・専門学校の情報セキュリティの課程を修了した人は、修了の報告から2年以内の受験で科目A-2 が免除になります。この制度は、2027年度の新制度でも変える予定はないとされています。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      sources={[
        SRC.youkou,
        SRC.syllabusList,
        SRC.pastQuestions,
        SRC.syllabusDraft,
        SRC.syllabusDraftPdf,
        SRC.newSystem,
        SRC.menjoA2,
        SRC.disclosure,
      ]}
      toc={[
        { id: "scope", title: "出題の範囲（試験要綱）" },
        { id: "share", title: "分野ごとの出題の割合" },
        { id: "repeat", title: "くり返し出る論点" },
        { id: "new-syllabus", title: "新シラバス案で増える論点" },
        { id: "study", title: "勉強のしかた" },
        { id: "practice", title: "このサイトでの練習のしかた" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        情報処理安全確保支援士試験（SC）の科目A-2（令和7年度までの名前は午前Ⅱ）は、25問・四肢択一の専門知識の科目です。
        基準点は 100点満点の 60点、つまり 25問中15問の正解が目安になります。
      </p>
      <p>
        この記事では、IPA が公開している過去問のうち、<strong>平成31年度春期から令和7年度秋期までの13回・325問</strong>を、
        このサイトで分野と論点ごとに分けて数えた結果をもとに、よく出る論点と勉強のしかたを紹介します。
        分類と数え方はこのサイト独自のもので、IPA が公表したものではありません。
      </p>
      <p>このサイトは IPA とは関係のない、非公式の学習サイトです。</p>

      <ArticleSection id="scope" title="出題の範囲（試験要綱）">
        <p>IPA の試験要綱では、科目A-2 の出題分野は次のように決められています。</p>
        <Bullets
          items={[
            <>
              <strong>重点分野（レベル4）</strong>：セキュリティ、ネットワーク
            </>,
            <>
              <strong>出題範囲（レベル3）</strong>：データベース、システム開発技術、ソフトウェア開発管理技術、サービスマネジメント、システム監査
            </>,
          ]}
        />
        <p>セキュリティは、技術の面と管理の面の両方を含みます。</p>
      </ArticleSection>

      <ArticleSection id="share" title="分野ごとの出題の割合">
        <p>325問を分野で分けると、次のようになりました。</p>
        <ArticleTable
          caption="分野ごとの問題数と割合（13回・325問。このサイトの分類）"
          head={["分野", "問題数", "割合"]}
          rows={[
            ["セキュリティ", "225", "69%"],
            ["ネットワーク", "37", "11%"],
            ["データベース", "15", "5%"],
            ["システム監査", "13", "4%"],
            ["ソフトウェア開発管理技術", "13", "4%"],
            ["システム開発技術", "7", "2%"],
            ["サービスマネジメント", "7", "2%"],
            ["その他", "8", "2%"],
          ]}
        />
        <p>
          約7割がセキュリティです。1回25問の中の並びもほぼ決まっていて、前半の17問前後がセキュリティ、そのあとにネットワークが3問ほど、
          最後にデータベース・開発・サービスマネジメント・システム監査が1〜2問ずつ出ています。
        </p>

        <h3 className="font-bold">セキュリティの中の内訳</h3>
        <p>セキュリティの 225問を、さらに小さく分けた結果です。</p>
        <ArticleTable
          caption="セキュリティの小分類ごとの問題数（225問。このサイトの分類）"
          head={["小分類", "問題数"]}
          rows={[
            ["認証・PKI", "46"],
            ["ネットワークセキュリティ", "42"],
            ["攻撃手法", "40"],
            ["暗号", "27"],
            ["Web セキュリティ", "21"],
            ["セキュリティ管理・規格", "18"],
            ["法規・ガイドライン", "13"],
            ["インシデント対応・フォレンジック", "8"],
            ["マルウェア", "6"],
            ["セキュア開発", "3"],
          ]}
        />
        <p>
          時期で比べると、ネットワークセキュリティは減り（令和元〜3年の20問 → 令和6〜7年の5問）、インシデント対応は少しずつ増えています（2問 → 5問）。
        </p>

        <h3 className="font-bold">問われ方</h3>
        <p>
          計算の問題は 325問中12問（約4%）だけでした。中心は、用語の定義（124問）と仕組みの説明（97問）です。
          規格・法令の内容（37問）や、場面を読んで判断する問題（36問）もあります。
        </p>
      </ArticleSection>

      <ArticleSection id="repeat" title="くり返し出る論点">
        <p>
          13回のうち3回以上出た論点を、分野ごとにまとめました。いちばん多かったのは <strong>SAML によるシングルサインオン（9回）</strong>で、
          ほぼ毎回のように出ています。
        </p>
        <ArticleTable
          caption="13回のうち3回以上出た論点（カッコ内は13回での回数）"
          head={["分野", "くり返し出る論点"]}
          rows={[
            [
              "暗号・認証・PKI",
              "SAML による SSO（9）、CRYPTREC 暗号リスト（6）、CRL（4）、OCSP と VA（4）、PKI の RA の役割（3）、ハッシュ関数の安全性（3）、MAC で確かめられること（3）、OAuth 2.0（3）、耐量子計算機暗号（3）、量子鍵配送（3）、XML 署名の形式（3）",
            ],
            [
              "攻撃手法",
              "サイドチャネル攻撃と耐タンパ性（6）、Smurf 攻撃（4）、リフレクション・増幅型の DDoS（3）、バックスキャッタ（3）、MITB 攻撃（3）、Pass the Hash（3）、IoT のマルウェア（3）、クリプトジャッキング（3）",
            ],
            [
              "ネットワークセキュリティ",
              "OP25B とサブミッションポート（6）、ステートフルインスペクション（4）、DNSSEC（4）、IEEE 802.1X の構成（4）、DNS キャッシュポイズニング（3）、無線 LAN の WPA2・WPA3（3）、CASB（3）",
            ],
            ["Web・セキュア開発", "HSTS（4）、CSRF の対策（3）、Cookie の属性（3）、SQL インジェクションの対策（3）、OS コマンドインジェクション（3）"],
            ["管理・規格・インシデント対応", "フォレンジックの証拠保全の順序（4）、ISMAP（3）、NOTICE（3）"],
            ["ネットワーク", "スパニングツリー（4）、特殊な IP アドレス（4）"],
            [
              "データベース・開発・監査など",
              "内部統制（4）、SQL の実行結果（3）、一貫性制約（3）、アジャイル開発（3）、テストの技法（3）、信頼性設計（3）、サービスの可用性の計算（3）、監査での指摘事項（3）",
            ],
          ]}
        />
        <p className="text-sm text-sub">※ 1問を1つの論点にだけ入れて数えています。</p>

        <h3 className="font-bold">前の回と同じ問題も出る</h3>
        <p>
          科目A-2 では、前の回とほぼ同じ問題がもう一度出ることがあります。たとえば令和3年度春期では、平成31年度春期とほぼ同じ問題が7問ありました。
          令和6〜7年度の間でも、RA の役割、バックスキャッタ、CSRF の対策の3つで、同じような問題がくり返されています。過去問を解く価値が高い科目だといえます。
        </p>
        {/* 2026-12-06：分野ごとの記事へのリンクを足した（SEO の作業。この記事から、論点をくわしく書いた記事へつなぐ） */}
        <p>
          分野ごとの論点を、取り違えやすい点と例題でくわしく整理した記事もあります：
          <Link href="/articles/sc-a2-crypto-auth" className="text-navy underline underline-offset-4 hover:no-underline">
            暗号・認証・PKI
          </Link>
          ／
          <Link href="/articles/sc-a2-network" className="text-navy underline underline-offset-4 hover:no-underline">
            ネットワーク
          </Link>
          ／
          <Link href="/articles/sc-a2-attacks-web" className="text-navy underline underline-offset-4 hover:no-underline">
            攻撃手法と Web
          </Link>
          ／
          <Link href="/articles/sc-a2-management-law" className="text-navy underline underline-offset-4 hover:no-underline">
            管理・制度・インシデント対応
          </Link>
          。4週間で仕上げる計画の例は
          <Link href="/articles/sc-a2-study-plan" className="text-navy underline underline-offset-4 hover:no-underline">
            勉強の進め方と1か月の計画
          </Link>
          にあります。
        </p>

        <h3 className="font-bold">最近（令和6〜7年度）に出てきた論点</h3>
        <p>最近の回では、次のような新しい論点も出ています。</p>
        <Bullets
          items={[
            "クラウド：CASB、CSPM、ISMAP と ISMAP-LIU",
            "AI への攻撃：Adversarial Examples、モデルインバージョン",
            "量子：耐量子計算機暗号（PQC）、量子暗号",
            "ガイドライン：NIST サイバーセキュリティフレームワーク 2.0（GOVERN）、NIST SP 800-63（身元確認）",
            "開発と運用：SBOM、PSIRT、SOAR、UEBA、IoC",
            "認証と攻撃：パスキー、ドメインフロンティング、Pass the Hash",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="new-syllabus" title="新シラバス案で増える論点">
        <p>
          2027年度からの新制度に向けて、IPA は SC のシラバス案 Ver.0.1（2026年8月31日）を公開しています。
          科目A の知識の範囲そのものは変わらないと説明されていますが、用語の例には、近年の技術の動きを反映した新しめの語がはっきり書かれています。
          音声クローン、ML-KEM・ML-DSA、EDR・XDR などは、今の科目A-2 の用語例（追補版 Ver.4.0）には見当たらない語です
          （このサイトで両方の PDF を検索して比べた結果）。
        </p>
        <ArticleTable
          caption="シラバス案 Ver.0.1 に出てくる新しめの語の例"
          head={["テーマ", "シラバス案に出てくる語の例"]}
          rows={[
            ["生成 AI・LLM", "プロンプトインジェクション（直接・間接）、ジェイルブレイク、システムプロンプトの窃取、LLM の脅威への対策"],
            ["AI を悪用した攻撃", "ディープフェイク、音声クローン、攻撃の高度化"],
            ["ゼロトラスト", "ZTNA、マイクロセグメンテーション、NIST SP 800-207、SASE"],
            ["検知と対応", "EDR、XDR"],
            ["暗号", "耐量子計算機暗号（ML-KEM、ML-DSA）"],
            ["脆弱性管理", "SBOM を利用した脆弱性管理"],
          ]}
        />
        <p>
          過去問ではまだ少ない論点ですが、用語例に名前が出ている以上、新制度では出る可能性があります。
          過去問だけでは練習しにくいので、「攻撃（またはしくみ）の名前」と「効く対策」を組みにして、公式の資料で確かめておくと安心です。
        </p>
      </ArticleSection>

      <ArticleSection id="study" title="勉強のしかた">
        <h3 className="font-bold">1. 最初に過去問を2〜3回分解いてみる</h3>
        <p>
          まず今の力を知るために、<Ext href={SRC.pastQuestions.url}>IPA の過去問題のページ</Ext>から最近の回を2〜3回分解きます。
          分野ごとの正解の数を記録しておくと、どこから手をつけるかが決まります。
        </p>

        <h3 className="font-bold">2. くり返し出る論点を、しくみから理解する</h3>
        <p>
          上の表の論点は、選択肢の言い回しを変えて何度も出ています。答えを覚えるのではなく、「SAML では、だれが何に署名するのか」
          「OCSP と CRL は何が違うのか」のように、しくみを自分の言葉で説明できるかで確かめると、形を変えて出ても解けます。
        </p>

        <h3 className="font-bold">3. 前半のセキュリティで点を固める</h3>
        <p>
          約7割がセキュリティなので、ここで安定して点をとれると、15問の基準に届きやすくなります。
          後半のデータベース・開発・監査は、1〜2問ずつと少ないため、くり返し出る論点（内部統制、SQL の実行結果など）にしぼって準備すると効率的です。
        </p>

        <h3 className="font-bold">4. 本番の時間で通しで解く</h3>
        <p>
          新制度では科目A-2 は 35分（今は 40分）になる予定です。1問あたり約1.4分です。
          最後に、本番と同じ時間で 25問を通して解く練習をしておくと、時間配分に慣れられます。
        </p>
      </ArticleSection>

      <ArticleSection id="practice" title="このサイトでの練習のしかた">
        <p>
          このサイトでは、科目A-2 を7つの分野に分けた練習と、25問・35分の模擬試験ができます。
          問題はこのサイトのオリジナルで、くり返し出る論点と新シラバス案の論点の両方を入れています。全問に解説があります。
        </p>
        <ArticleCta title="苦手な分野から練習する" href="/practice" label="科目A-2 の分野別の練習へ">
          7つの分野ごとに、10問ずつ時間の制限なしで解けます。各分野の第1回は、登録しなくても解けます。
        </ArticleCta>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
      </ArticleSection>
    </ArticlePage>
  );
}
