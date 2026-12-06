/*
  ================================================================
  /articles/sc-a2-attacks-web：支援士 午前Ⅱ 攻撃手法と Web の頻出論点
  ================================================================
  科目A-2 の「分野2 攻撃手法・マルウェア」と「分野4 Web・セキュア開発」の論点を、「攻撃」と「効く対策」の組で整理する記事です
  （2026-12-06。検索語の調査 docs/research/sc/seo-keywords-2026-12-06.md の 2章の7）。

  ■ 数字のもと
    「13回で何回出たか」は、IPA が公開している午前Ⅱ の過去問（平成31年度春期〜令和7年度秋期の13回・325問）を、
    このサイトで論点ごとに分けて数えたもの（docs/research/sc/topics.md の分野2・分野4）。IPA が公表した数字ではない。

  ■ 技術の説明の根拠
    RFC 6797（HSTS）・RFC 6265（Cookie の Secure・HttpOnly）・IPA「安全なウェブサイトの作り方」（取り上げている脆弱性の種類）で
    2026-12-06 に確かめた。攻撃の説明は、防御と検知の視点で、しくみの要点だけを書く（実際に動く攻撃の手順は書かない。
    docs/spec/15-sc.md 7章「攻撃の手順を書く問題が、そのまま攻撃の手引きにならないか」）。

  ■ 書かないもの
    過去問の問題文・選択肢、問題プールの問題の正解・解説（sc-a2-crypto-auth と同じ）。例題はこの記事のために作った問題。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, Ext, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SRC } from "@/lib/ipa-sources";

const SLUG = "sc-a2-attacks-web";
export const metadata = articleMetadata(SLUG);

/** 本文の中のサイト内リンクの見た目（下線で、色だけに頼らずリンクだと分かるように） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "MITB 攻撃は、ワンタイムパスワードで防げますか？",
    answerText:
      "ワンタイムパスワードだけでは防げません。MITB 攻撃では、利用者のブラウザの中に入り込んだマルウェアが、利用者が正しくログインしたあとで、送金先や金額などの取引の中身を書き換えるためです。取引の中身を、パソコンとは別の機器で確かめて署名する「トランザクション署名」が対策になります。",
  },
  {
    question: "HSTS を使えば、最初のアクセスから安全ですか？",
    answerText:
      "いいえ。HSTS は、HTTPS でアクセスしたときのヘッダでブラウザに「このサイトは HTTPS だけで使う」と覚えさせるしくみなので、まだ覚えていない最初のアクセスが HTTP になると、そこは守れません。RFC 6797 では、ブラウザにあらかじめ登録しておくリスト（プリロード）などで弱めると説明されています。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      sources={[SRC.youkou, SRC.pastQuestions, SRC.syllabusDraftPdf, SRC.webSecurity, SRC.rfc6797, SRC.rfc6265]}
      toc={[
        { id: "share", title: "攻撃手法と Web で約2割" },
        { id: "attacks", title: "攻撃手法：攻撃と効く対策の組" },
        { id: "web", title: "Web：HSTS・CSRF・Cookie・インジェクション" },
        { id: "new", title: "新シラバス案で増える攻撃（生成 AI など）" },
        { id: "example", title: "例題で確かめる" },
        { id: "practice", title: "分野2・分野4 を練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        情報処理安全確保支援士試験（SC）の科目A-2（令和7年度までの名前は午前Ⅱ）の攻撃手法と Web セキュリティは、
        「攻撃の名前」と「効く対策」の組で問われることが多い分野です。この記事では、くり返し出る論点を組にして整理し、自作の例題で確かめます。
      </p>
      <p>
        回数は、IPA が公開している過去問のうち平成31年度春期から令和7年度秋期までの13回・325問を、このサイトで論点ごとに分けて数えたものです。
        IPA が公表した数字ではありません。このサイトは IPA とは関係のない、非公式の学習サイトです。
      </p>

      <ArticleSection id="share" title="攻撃手法と Web で約2割">
        <p>
          このサイトの分け方では、13回・325問のうち、攻撃手法・マルウェアが <strong>46問</strong>、Web・セキュア開発が <strong>27問</strong>でした。
          合わせて約22%で、1回25問なら5〜6問ほどです。
        </p>
      </ArticleSection>

      <ArticleSection id="attacks" title="攻撃手法：攻撃と効く対策の組">
        <ArticleTable
          caption="13回のうち3回以上出た攻撃手法（このサイトの分類）と、効く対策"
          head={["攻撃（13回での回数）", "どんな攻撃か", "効く対策・見分け方"]}
          rows={[
            [
              "サイドチャネル攻撃（6）",
              "処理にかかる時間・消費電力・電磁波などから、IC カードなどの中の秘密の情報を推測する",
              "耐タンパ性（中を調べられにくくする性質）を高める。処理時間を一定にする",
            ],
            ["Smurf 攻撃（4）", "送信元を標的に偽った ICMP のエコー要求をブロードキャストに送り、大量の応答を標的に返させる", "ブロードキャストあての ICMP を中継しない"],
            [
              "反射・増幅型の DDoS（3）",
              "送信元を偽った小さな問い合わせで、DNS・NTP などのサーバから大きな応答を標的に送らせる",
              "誰からの問い合わせにも答える DNS サーバ（オープンリゾルバ）をなくす。送信元を偽ったパケットを出さない",
            ],
            ["バックスキャッタ（3）", "送信元を偽った攻撃の被害者が返した応答が、使われていないアドレスに届いたもの", "観測すると、どこかで攻撃が起きていることが分かる（攻撃そのものではなく、観測の対象）"],
            ["MITB 攻撃（3）", "ブラウザの中のマルウェアが、ログインのあとで送金などの取引の中身を書き換える", "取引の中身を別の機器で確かめるトランザクション署名。ワンタイムパスワードだけでは防げない"],
            ["Pass the Hash（3）", "盗んだパスワードのハッシュ値をそのまま使って、ほかのコンピュータに認証を通す", "管理者のアカウントを使い回さない。端末ごとに違うパスワードにする"],
            ["IoT を狙うマルウェア（3）", "初期のままの ID・パスワードで IoT 機器に入り込み、DDoS の踏み台にする", "初期パスワードを変える。不要なサービス（Telnet など）を止める"],
            ["クリプトジャッキング（3）", "他人のコンピュータの計算の力を、気づかれないように暗号資産の採掘に使う", "CPU の使い方がふだんと違うことに気づく。不正なスクリプトを読み込ませない"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="web" title="Web：HSTS・CSRF・Cookie・インジェクション">
        <p>
          Web の脆弱性は、IPA の「
          <Ext href={SRC.webSecurity.url}>安全なウェブサイトの作り方</Ext>
          」が、SQL インジェクション・OS コマンド・インジェクション・クロスサイト・スクリプティング・CSRF など11種類について、根本の対策と保険の対策をまとめています。
          科目A-2 で13回のうち3回以上出た論点は次のとおりです。
        </p>
        <ArticleTable
          caption="13回のうち3回以上出た Web の論点（このサイトの分類）"
          head={["論点（13回での回数）", "押さえる点"]}
          rows={[
            [
              "HSTS（4）",
              "HTTPS の応答のヘッダ Strict-Transport-Security で、「このサイトは HTTPS だけで使う」とブラウザに覚えさせる。覚えたあとは http:// のリンクも https:// に直してから読み込み、証明書のエラーでは先に進ませない。まだ覚えていない最初のアクセスは守れない（RFC 6797）",
            ],
            ["CSRF（3）", "利用者が気づかないうちに、ログインしたままのサイトへ操作の要求を送らせる攻撃。秘密のトークンを確かめる、Cookie の SameSite 属性を使う、などで防ぐ"],
            [
              "Cookie の属性（3）",
              "Secure は HTTPS の通信のときだけ Cookie を送る。HttpOnly は JavaScript から Cookie を読めなくする（RFC 6265）。どちらの説明かを入れ替えた選択肢に気をつける",
            ],
            ["SQL インジェクション（3）", "根本の対策は、SQL の組み立てにプレースホルダ（値を入れる場所をあらかじめ決めておく書き方）を使うこと"],
            ["OS コマンド・インジェクション（3）", "利用者の入力をそのまま OS のコマンドに渡さない。ログの中の「; や | のあとに続くコマンド」から見抜く問題も出ている"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="new" title="新シラバス案で増える攻撃（生成 AI など）">
        <p>
          2027年度からの新制度のシラバス案 Ver.0.1 には、過去問ではまだ少ない攻撃の名前が出ています。
          プロンプトインジェクション（直接・間接）、ジェイルブレイク、システムプロンプトの窃取、ディープフェイク、音声クローンなどです。
          過去問だけでは練習しにくいので、「どんな攻撃か」と「何で防ぐか」を組にして、公式の資料で確かめておくと安心です。
          全体の流れは
          <Link href="/articles/sc-new-system-2027" className={LINK}>
            新制度の記事
          </Link>
          にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="example" title="例題で確かめる">
        <p>この記事のために作った問題です（過去問ではありません）。上の「Cookie の属性」の表で解けます。</p>
        <div className="rounded-md border border-line p-4">
          <p className="font-bold">例題</p>
          <p className="mt-2">
            Web アプリケーションのセッション ID を Cookie に入れて管理している。
            クロスサイト・スクリプティングの脆弱性があったときに，攻撃者のスクリプトにセッション ID を読み取られにくくするために，Cookie に付ける属性として，適切なものはどれか。
          </p>
          <ol className="mt-2 space-y-1 pl-2">
            <li>ア　Domain</li>
            <li>イ　Expires</li>
            <li>ウ　HttpOnly</li>
            <li>エ　Secure</li>
          </ol>
        </div>
        <details className="rounded-md border border-line p-4">
          <summary className="cursor-pointer font-bold">答えと解説を見る</summary>
          <div className="mt-2 space-y-2">
            <p>
              <strong>答え：ウ</strong>
            </p>
            <Bullets
              items={[
                "ア：Domain は、どのドメインあての通信で Cookie を送るかを決める属性です。",
                "イ：Expires は、Cookie の有効期限を決める属性です。",
                "ウ：正しい。HttpOnly を付けると、Cookie は HTTP の通信のためだけに使われ、JavaScript からは読めなくなります。",
                "エ：Secure は、HTTPS の通信のときだけ Cookie を送る属性で、通信の盗み見への対策です。スクリプトからの読み取りは防げません。",
              ]}
            />
            <p className="text-sm text-sub">
              HttpOnly は保険の対策です。クロスサイト・スクリプティングそのものは、出力するときのエスケープなどで、脆弱性をなくすのが根本の対策です。
            </p>
          </div>
        </details>
      </ArticleSection>

      <ArticleSection id="practice" title="分野2・分野4 を練習する">
        <p>
          このサイトの分野別の練習では、「分野2 攻撃手法・マルウェア」と「分野4 Web・セキュア開発」を、10問ずつ時間の制限なしで解けます。
          問題はこのサイトのオリジナルで、新シラバス案の生成 AI への攻撃なども入れています。全問に解説があります。
        </p>
        <ArticleCta title="分野2「攻撃手法・マルウェア」を解く" href="/sets/sc-p2-01" label="分野2の練習 第1回を解く（登録なし）">
          10問・時間の制限なし。第1回は登録しなくても解けます。
        </ArticleCta>
        <ArticleCta title="分野4「Web・セキュア開発」を解く" href="/sets/sc-p4-01" label="分野4の練習 第1回を解く（登録なし）">
          XSS・CSRF・SQL インジェクション・SSRF・SBOM などの問題です。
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
          <Link href="/articles/sc-a2-management-law" className={LINK}>
            管理・制度・インシデント対応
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
