/*
  ================================================================
  /articles/sc-a2-management-law：支援士 午前Ⅱ 管理・制度・インシデント対応の頻出論点
  ================================================================
  科目A-2 の「分野5 セキュリティ管理・規格・法規・インシデント対応」の論点を整理する記事です
  （2026-12-06。検索語の調査 docs/research/sc/seo-keywords-2026-12-06.md の 2章の8）。

  ■ 調べて分かったこと（記事の題名と中身をそれに合わせた）
    過去問の分析の表（docs/research/sc/am2-all.csv）で、小分類「法規・ガイドライン」の13問を見ると、
    出ているのは法律の条文ではなく、国の制度・ガイドライン（CRYPTREC・NOTICE・ISMAP・SECURITY ACTION など）でした。
    不正アクセス禁止法などの法律そのものを問う問題は、この13回にはありませんでした（topics.md の A5-38 も 0回）。
    「不正アクセス禁止法が午前Ⅱ の頻出」と書くと事実と違うので、本文では「科目A-2 では制度がよく出る。法律は科目A-1 と科目B の事例で要る」と書く。

  ■ 根拠
    法律は e-Gov 法令検索の本文（2026-12-06 に、法令のデータ〈API〉で条文を読んで確かめた）。
    ISMAP はデジタル庁、NOTICE は公式サイト、SECURITY ACTION は IPA、証拠の収集の順序は RFC 3227 で 2026-12-06 に確かめた。

  ■ 書かないもの
    過去問の問題文・選択肢、問題プールの問題の正解・解説（sc-a2-crypto-auth と同じ）。例題はこの記事のために作った問題。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SRC } from "@/lib/ipa-sources";

const SLUG = "sc-a2-management-law";
export const metadata = articleMetadata(SLUG);

/** 本文の中のサイト内リンクの見た目（下線で、色だけに頼らずリンクだと分かるように） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "科目A-2 では、法律の条文はよく出ますか？",
    answerText:
      "このサイトで平成31年度春期〜令和7年度秋期の13回・325問を分けた範囲では、不正アクセス禁止法などの法律の条文そのものを問う問題はありませんでした。よく出ているのは、CRYPTREC 暗号リスト・NOTICE・ISMAP などの国の制度やガイドラインです。法律は、科目A-1（共通の知識）や科目B の事例を読むときに必要になります。",
  },
  {
    question: "フィッシングのサイトを作ることは、不正アクセス禁止法で禁止されていますか？",
    answerText:
      "禁止されています。不正アクセス禁止法の第7条は、アクセス管理者になりすまして、ID やパスワードなどの識別符号の入力を求める情報を、インターネットに公開したり、電子メールで送ったりすることを禁じています。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      sources={[
        SRC.youkou,
        SRC.pastQuestions,
        SRC.cryptrecList,
        SRC.ismapLiu,
        SRC.notice,
        SRC.securityAction,
        SRC.rfc3227,
        SRC.lawUnauthorizedAccess,
      ]}
      toc={[
        { id: "share", title: "分野5 で出ているのは「国の制度」" },
        { id: "systems", title: "国の制度・ガイドライン：CRYPTREC・ISMAP・NOTICE など" },
        { id: "forensics", title: "インシデント対応：証拠保全の順序" },
        { id: "law", title: "不正アクセス禁止法で禁止されている行為" },
        { id: "example", title: "例題で確かめる" },
        { id: "practice", title: "分野5 を練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        情報処理安全確保支援士試験（SC）の科目A-2（令和7年度までの名前は午前Ⅱ）の「セキュリティ管理・規格・法規・インシデント対応」の分野で、
        何がよく出ているかを整理します。調べてみると、出ているのは法律の条文ではなく、<strong>国の制度・ガイドライン</strong>でした。
        法律は科目A-1 や科目B で必要になるので、よく問われる不正アクセス禁止法も、法律の本文で確かめて最後にまとめます。
      </p>
      <p>
        回数は、IPA が公開している過去問のうち平成31年度春期から令和7年度秋期までの13回・325問を、このサイトで論点ごとに分けて数えたものです。
        IPA が公表した数字ではありません。このサイトは IPA とは関係のない、非公式の学習サイトです。
      </p>

      <ArticleSection id="share" title="分野5 で出ているのは「国の制度」">
        <p>
          このサイトの分け方では、13回・325問のうち、セキュリティ管理・規格・法規・インシデント対応は <strong>29問（約9%）</strong>でした。
          その中で「法規・ガイドライン」に分けた問題を見ると、法律そのものを問う問題はなく、次のような制度の説明を選ぶ問題でした。
        </p>
        <ArticleTable
          caption="13回のうち3回以上出た分野5 の論点（このサイトの分類）"
          head={["論点", "13回での回数"]}
          rows={[
            ["デジタルフォレンジックスと証拠保全の順序", "4"],
            ["ISMAP と ISMAP-LIU", "3"],
            ["NOTICE", "3"],
          ]}
        />
        <p className="text-sm text-sub">
          ※ CRYPTREC 暗号リスト（13回で6回）は、このサイトでは分野1 に数えています。
          <Link href="/articles/sc-a2-crypto-auth" className={LINK}>
            暗号・認証・PKI の記事
          </Link>
          もご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="systems" title="国の制度・ガイドライン：CRYPTREC・ISMAP・NOTICE など">
        <p>制度の問題は「その制度の説明はどれか」の形が多いので、「だれが・何のために・何をするか」を1行で言えるようにしておきます。</p>
        <ArticleTable
          caption="科目A-2 に出た国の制度（一次資料で確かめた説明）"
          head={["制度", "だれが・何のために・何をするか"]}
          rows={[
            ["CRYPTREC 暗号リスト", "電子政府推奨暗号リスト・推奨候補暗号リスト・運用監視暗号リストの3つ。政府機関の情報システムでは、電子政府推奨暗号リストの暗号を使う"],
            ["ISMAP", "政府が求めるセキュリティの要求を満たすクラウドサービスを、あらかじめ評価して登録する制度（デジタル庁などが所管）"],
            [
              "ISMAP-LIU",
              "ISMAP のうち、セキュリティのリスクの小さい業務・情報の処理に使う SaaS を対象にした仕組み。ISMAP より、外部の監査の範囲が小さい",
            ],
            [
              "NOTICE",
              "総務省・NICT・インターネットサービスプロバイダなどが連携して、インターネットにつながる IoT 機器を調べ、攻撃に悪用されるおそれのある機器の利用者に注意をよびかける取組み",
            ],
            ["SECURITY ACTION", "中小企業などが、情報セキュリティ対策に取り組むことを自分で宣言する IPA の制度"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="forensics" title="インシデント対応：証拠保全の順序">
        <p>
          13回で4回出たのが、デジタルフォレンジックス（事故の証拠を集めて調べること）での<strong>証拠を集める順序</strong>です。
          RFC 3227 では、<strong>揮発性の高い（すぐに消える）ものから先に</strong>集めるとされています。並びは次のとおりです。
        </p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>レジスタ・キャッシュ</li>
          <li>ルーティングテーブル・ARP キャッシュ・プロセスの一覧・カーネルの統計・メモリ</li>
          <li>一時ファイルのシステム</li>
          <li>ディスク</li>
          <li>そのシステムに関係する、ほかの場所に送ったログや監視のデータ</li>
          <li>物理的な構成・ネットワークの構成</li>
          <li>保管用の媒体（バックアップなど）</li>
        </ol>
        <p>電源を切るとメモリの中身は消えるので、「まず電源を切ってディスクを取り外す」という選択肢は、この順序に合いません。</p>
      </ArticleSection>

      <ArticleSection id="law" title="不正アクセス禁止法で禁止されている行為">
        <p>
          科目A-2 の13回では出ていませんが、科目A-1 や科目B の事例でよく使う法律なので、本文（e-Gov 法令検索）で確かめた要点をまとめます。
          この法律では、ID やパスワードなど、利用者を区別するための符号を「識別符号」とよびます。
        </p>
        <ArticleTable
          caption="不正アクセス禁止法で禁止されている行為（第3条〜第7条の要点）"
          head={["条", "禁止されている行為"]}
          rows={[
            ["第3条", "不正アクセス行為（他人の識別符号を入力するなどして、アクセス制御で制限されている利用をできるようにすること）"],
            ["第4条", "不正アクセス行為に使うために、他人の識別符号を取得すること"],
            ["第5条", "正当な理由なく、他人の識別符号を、アクセス管理者と利用者本人以外に教えること（不正アクセス行為を助長する行為）"],
            ["第6条", "不正アクセス行為に使うために、不正に取得された他人の識別符号を保管すること"],
            ["第7条", "アクセス管理者になりすまして、識別符号の入力を求める情報を、インターネットに公開したり電子メールで送ったりすること（フィッシング）"],
          ]}
        />
        <p>
          第3条の不正アクセス行為の罰則は、第11条で「3年以下の拘禁刑又は100万円以下の罰金」です（2026年12月6日に確かめた本文）。
          法律は改正されることがあるので、使う前に e-Gov 法令検索で最新の本文を確かめてください。
        </p>
      </ArticleSection>

      <ArticleSection id="example" title="例題で確かめる">
        <p>この記事のために作った問題です（過去問ではありません）。上の「証拠保全の順序」で解けます。</p>
        <div className="rounded-md border border-line p-4">
          <p className="font-bold">例題</p>
          <p className="mt-2">
            マルウェアに感染した疑いのあるサーバについて，フォレンジックスのための証拠を集める。
            RFC 3227 の考え方に沿って，最初に集めるべきものはどれか。
          </p>
          <ol className="mt-2 space-y-1 pl-2">
            <li>ア　サーバのディスクの複製</li>
            <li>イ　サーバのメモリの内容と，動いているプロセスの一覧</li>
            <li>ウ　別のサーバに送られていたログ</li>
            <li>エ　バックアップテープに保管されたデータ</li>
          </ol>
        </div>
        <details className="rounded-md border border-line p-4">
          <summary className="cursor-pointer font-bold">答えと解説を見る</summary>
          <div className="mt-2 space-y-2">
            <p>
              <strong>答え：イ</strong>
            </p>
            <Bullets
              items={[
                "揮発性の高いものから先に集めます。4つの中では、電源を切ると消えるメモリとプロセスの一覧（イ）がいちばん先です。",
                "ディスク（ア）・ほかの場所のログ（ウ）・保管用の媒体（エ）は、メモリより消えにくいので、そのあとです。",
              ]}
            />
          </div>
        </details>
      </ArticleSection>

      <ArticleSection id="practice" title="分野5 を練習する">
        <p>
          このサイトの分野別の練習では、「分野5 セキュリティ管理・規格・法規・インシデント対応」を、10問ずつ時間の制限なしで解けます。
          ISMS・リスクマネジメント・CSIRT・EDR などの問題もあります。問題はこのサイトのオリジナルで、全問に解説があります。
        </p>
        <ArticleCta title="分野5「セキュリティ管理・規格・法規・インシデント対応」を解く" href="/sets/sc-p5-01" label="分野5の練習 第1回を解く（登録なし）">
          10問・時間の制限なし。第1回は登録しなくても解けます。
        </ArticleCta>
        <p className="text-sm text-sub">
          ほかの分野の頻出論点は、
          <Link href="/articles/sc-a2-crypto-auth" className={LINK}>
            暗号・認証・PKI
          </Link>
          ・
          <Link href="/articles/sc-a2-network" className={LINK}>
            ネットワーク
          </Link>
          ・
          <Link href="/articles/sc-a2-attacks-web" className={LINK}>
            攻撃手法と Web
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
