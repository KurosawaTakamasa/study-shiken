/*
  ================================================================
  /articles/sc-a2-crypto-auth：支援士 午前Ⅱ 暗号・認証・PKI の頻出論点
  ================================================================
  科目A-2 の7つの分野のうち、いちばん問題の多い「分野1 暗号・認証・PKI」の論点を、
  「取り違えやすい点」と自作の例題で整理する記事です（2026-12-06。検索語の調査 docs/research/sc/seo-keywords-2026-12-06.md の 2章の4・5）。

  ■ 数字のもと
    「13回で何回出たか」は、IPA が公開している午前Ⅱ の過去問（平成31年度春期〜令和7年度秋期の13回・325問）を、
    このサイトで論点ごとに分けて数えたもの（docs/research/sc/topics.md の分野1。1問を1つの論点にだけ入れて数えた）。
    IPA が公表した数字ではないので、本文にそう書く。

  ■ 技術の説明の根拠
    しくみの説明は、それを決めた機関の一次資料で 2026-12-06 に確かめた（src/lib/ipa-sources.ts。RFC 6749・RFC 5280・
    RFC 8446・FIPS 203・CRYPTREC 暗号リストのページ）。SAML は OASIS の仕様だが、本文で使うのは「IdP がアサーションに署名し、
    SP が検証する」という、topics.md に確かめ先を書いた基本のしくみだけにした。

  ■ 書かないもの
    - 過去問の問題文・選択肢（IPA の著作物なので、論点の名前と傾向だけを書く）
    - 問題プールの問題の正解・解説（記事はだれでも読めるため。CLAUDE.md の「絶対に守るルール」1）
      例題は、この記事のために新しく作った問題で、問題プールにはない。記事の中で答えを示してよい。
    句読点は本文が「、」「。」、例題の問題文だけ IPA の試験問題に合わせて「，」「。」。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SRC } from "@/lib/ipa-sources";

const SLUG = "sc-a2-crypto-auth";
export const metadata = articleMetadata(SLUG);

/** 本文の中のサイト内リンクの見た目（ArticlePage のリンクと同じ。下線で、色だけに頼らずリンクだと分かるように） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "SAML と OAuth 2.0 は、どう見分ければよいですか？",
    answerText:
      "SAML は、IdP が「この利用者を認証した」という情報（アサーション）を SP に渡して、シングルサインオンを実現するしくみです。OAuth 2.0 は、利用者の許可を得たクライアントに、リソースを使う権限（アクセストークン）を渡す「認可」のしくみです。「だれかを確かめた結果を渡す」のが SAML、「使ってよい範囲を渡す」のが OAuth 2.0 と覚えると区別できます。",
  },
  {
    question: "CRYPTREC 暗号リストは、どの版を覚えればよいですか？",
    answerText:
      "CRYPTREC のページで、最新の版を確かめてください。2026年12月28日に確かめたときは、CRYPTREC LS-0001-2026（2026年12月25日）でした。試験で問われやすいのは、電子政府推奨暗号リスト・推奨候補暗号リスト・運用監視暗号リストの3つのリストの区別です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      sources={[
        SRC.youkou,
        SRC.syllabusDraftPdf,
        SRC.pastQuestions,
        SRC.rfc6749,
        SRC.rfc5280,
        SRC.rfc8446,
        SRC.fips203,
        SRC.cryptrecList,
      ]}
      toc={[
        { id: "share", title: "分野1 は科目A-2 でいちばん多い" },
        { id: "sso", title: "SAML・OAuth 2.0・OpenID Connect の違い" },
        { id: "pki", title: "PKI：RA・CA・VA と、CRL・OCSP" },
        { id: "crypto", title: "暗号：CRYPTREC 暗号リスト・ハッシュ・MAC・TLS 1.3・耐量子計算機暗号" },
        { id: "example", title: "例題で確かめる" },
        { id: "practice", title: "分野1 を練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        情報処理安全確保支援士試験（SC）の科目A-2（令和7年度までの名前は午前Ⅱ）で、いちばん問題が多いのが
        <strong>暗号・認証・PKI</strong>です。この記事では、くり返し出る論点を「何と何を取り違えやすいか」の形で整理し、
        最後に自作の例題で確かめます。
      </p>
      <p>
        回数は、IPA が公開している過去問のうち平成31年度春期から令和7年度秋期までの13回・325問を、このサイトで論点ごとに分けて数えたものです。
        IPA が公表した数字ではありません。このサイトは IPA とは関係のない、非公式の学習サイトです。
      </p>

      <ArticleSection id="share" title="分野1 は科目A-2 でいちばん多い">
        <p>
          このサイトの分け方では、13回・325問のうち <strong>73問（約22%）</strong>が暗号・認証・PKI でした。
          1回25問なら、5〜6問がこの分野から出ている計算です。中でも次の論点がくり返し出ています。
        </p>
        <ArticleTable
          caption="分野1 で13回のうち3回以上出た論点（このサイトの分類）"
          head={["論点", "13回での回数"]}
          rows={[
            ["SAML によるシングルサインオン", "9"],
            ["CRYPTREC 暗号リスト", "6"],
            ["CRL（証明書失効リスト）", "4"],
            ["OCSP と VA", "4"],
            ["PKI の RA の役割", "3"],
            ["ハッシュ関数の安全性", "3"],
            ["MAC で確かめられること", "3"],
            ["OAuth 2.0", "3"],
            ["耐量子計算機暗号", "3"],
            ["量子鍵配送", "3"],
          ]}
        />
        <p>
          ほかの論点も合わせた分野ごとの全体の傾向は、
          <Link href="/articles/sc-a2-topics" className={LINK}>
            科目A-2 の頻出論点と勉強のしかた
          </Link>
          の記事にまとめています。
        </p>
      </ArticleSection>

      <ArticleSection id="sso" title="SAML・OAuth 2.0・OpenID Connect の違い">
        <p>
          13回で9回と、科目A-2 でいちばん多く出ている論点が SAML です。OAuth 2.0 や OpenID Connect と組みで問われることも多いので、
          3つを「何を渡すしくみか」で比べておきます。
        </p>
        <ArticleTable
          caption="SAML・OAuth 2.0・OpenID Connect の比べ方"
          head={["しくみ", "何を渡すか", "登場する役", "取り違えやすい点"]}
          rows={[
            [
              "SAML",
              "認証した結果（アサーション。XML）",
              "IdP（認証する側）、SP（サービスを出す側）",
              "IdP がアサーションに署名し、SP が検証する。利用者のパスワードは SP に渡らない",
            ],
            [
              "OAuth 2.0",
              "リソースを使う権限（アクセストークン）",
              "リソースオーナー・クライアント・認可サーバ・リソースサーバ",
              "「認証」ではなく「認可」のしくみ。アクセストークンを発行するのは認可サーバ",
            ],
            [
              "OpenID Connect",
              "認証した結果（ID トークン）",
              "OAuth 2.0 の役に、利用者の認証を足したもの",
              "OAuth 2.0 の上に認証を足したもの。ID トークンの署名・発行先・有効期限を検証する",
            ],
          ]}
        />
        <p>
          OAuth 2.0 の4つの役の定義は RFC 6749 にあります。リソースオーナーは「リソースへのアクセスを許可できる人」、
          認可サーバは「リソースオーナーを認証し、許可を得たあとでクライアントにアクセストークンを発行するサーバ」です。
          選択肢で「リソースサーバがアクセストークンを発行する」とあれば誤りです。
        </p>
      </ArticleSection>

      <ArticleSection id="pki" title="PKI：RA・CA・VA と、CRL・OCSP">
        <p>PKI（公開鍵基盤）では、3つの役の区別と、失効の確かめ方の2つがくり返し出ます。</p>
        <Bullets
          items={[
            <>
              <strong>RA（登録局）</strong>：申し込んだ人の本人確認と登録の受付をする。証明書に署名はしない。
            </>,
            <>
              <strong>CA（認証局）</strong>：証明書を発行し、自分の秘密鍵で署名する。
            </>,
            <>
              <strong>VA（検証局）</strong>：証明書が失効していないかを答える（OCSP のレスポンダとして動く）。
            </>,
          ]}
        />
        <p>
          失効の確かめ方は2つあります。<strong>CRL</strong>は、失効した証明書の一覧で、CA（または CA に任された CRL の発行者）が署名します。
          RFC 5280 では、失効した証明書は CRL の中で<strong>シリアル番号</strong>で示すと決められています。
          選択肢で「CRL には失効した証明書そのものが入る」「利用者の秘密鍵が入る」とあれば誤りです。
          <strong>OCSP</strong>は、1枚の証明書について「今、有効か」をその場で問い合わせるしくみで、一覧を丸ごと取ってくる CRL より新しい状態が分かります。
        </p>
      </ArticleSection>

      <ArticleSection id="crypto" title="暗号：CRYPTREC 暗号リスト・ハッシュ・MAC・TLS 1.3・耐量子計算機暗号">
        <h3 className="font-bold">CRYPTREC 暗号リスト（13回で6回）</h3>
        <p>
          CRYPTREC 暗号リストは、<strong>電子政府推奨暗号リスト・推奨候補暗号リスト・運用監視暗号リスト</strong>の3つでできています。
          政府機関の情報システムでは、電子政府推奨暗号リストの暗号を使います。2026年12月28日に確かめた版は CRYPTREC LS-0001-2026（2026年12月25日）です。
          この版では、電子政府推奨暗号リストの中の「耐量子計算機暗号（PQC）リスト」に、鍵共有の ML-KEM に加えて、署名の ML-DSA と SLH-DSA が載りました。
          リストに入る暗号は改定で変わるので、覚える前に CRYPTREC のページで最新の版を確かめてください。
        </p>

        <h3 className="font-bold">ハッシュ関数と MAC（それぞれ13回で3回）</h3>
        <Bullets
          items={[
            "ハッシュ関数の安全性は、原像計算困難性（ハッシュ値から元を求められない）・第2原像計算困難性（同じハッシュ値になる別の入力を見つけられない）・衝突発見困難性（同じハッシュ値になる2つの入力を見つけられない）の3つ。定義を入れ替えた選択肢が定番です。",
            "MAC（メッセージ認証符号）は共通鍵で作るので、改ざんされていないこと（完全性）と、鍵を持つ相手が作ったことは確かめられます。ただし、鍵を両方が持つので、第三者に「相手が作った」と証明すること（否認防止）はできません。否認防止にはデジタル署名を使います。",
          ]}
        />

        <h3 className="font-bold">TLS 1.3</h3>
        <p>
          RFC 8446 では、TLS 1.3 の暗号スイートは<strong>レコードを守る AEAD の暗号と、鍵の導出に使うハッシュ</strong>の組だけを表し、
          鍵交換と署名の方式は別に決めるようにしました。また、静的な RSA と DH の鍵交換をなくしたので、公開鍵を使う鍵交換はすべて前方秘匿性
          （サーバの秘密鍵があとで漏れても、過去の通信は解読されない性質）を持ちます。
        </p>

        <h3 className="font-bold">耐量子計算機暗号と量子鍵配送（それぞれ13回で3回）</h3>
        <p>
          耐量子計算機暗号（PQC）は、量子コンピュータでも解くのが難しいと考えられる数学の問題を使う暗号です。
          NIST は 2024年8月13日に、鍵カプセル化の方式 ML-KEM を FIPS 203 として公表しました。
          量子鍵配送（QKD）は、光の量子の性質を使って、盗み見を検知できるように鍵を配る方法で、PQC とは別のものです。
          この2つを取り違えた選択肢に気をつけてください。2027年度からの新制度のシラバス案 Ver.0.1 にも、ML-KEM・ML-DSA の名前が出ています。
        </p>
      </ArticleSection>

      <ArticleSection id="example" title="例題で確かめる">
        <p>
          この記事のために作った問題です（過去問ではありません）。上の「OAuth 2.0 の役」を使って解けます。
        </p>
        <div className="rounded-md border border-line p-4">
          <p className="font-bold">例題</p>
          <p className="mt-2">
            OAuth 2.0 を使って，写真の保存サービスに置いた利用者の写真を，印刷サービスが読み出す。
            このとき，印刷サービスにアクセストークンを発行するものはどれか。
          </p>
          <ol className="mt-2 space-y-1 pl-2">
            <li>ア　写真を保存しているリソースサーバ</li>
            <li>イ　写真の持ち主である利用者のブラウザ</li>
            <li>ウ　利用者を認証し，利用者の許可を得た認可サーバ</li>
            <li>エ　アクセストークンを受け取って写真を読み出す印刷サービス</li>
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
                "ア：リソースサーバは、アクセストークンを受け取って確かめ、写真を返す側です。発行はしません。",
                "イ：利用者（リソースオーナー）は、アクセスを「許可する」人です。トークンを発行するのではありません。",
                "ウ：正しい。RFC 6749 では、利用者を認証し、許可を得たあとでクライアントにアクセストークンを発行するのが認可サーバです。",
                "エ：印刷サービスはクライアントで、トークンを受け取って使う側です。",
              ]}
            />
          </div>
        </details>
      </ArticleSection>

      <ArticleSection id="practice" title="分野1 を練習する">
        <p>
          このサイトの分野別の練習では、分野1「暗号・認証・PKI」を10問ずつ、時間の制限なしで解けます。問題はこのサイトのオリジナルで、
          上の論点と、新シラバス案の論点（パスキー・耐量子計算機暗号など）を入れています。全問に解説があります。
        </p>
        <ArticleCta title="分野1「暗号・認証・PKI」を解く" href="/sets/sc-p1-01" label="分野1の練習 第1回を解く（登録なし）">
          10問・時間の制限なし。第1回は登録しなくても解けます。
        </ArticleCta>
        <p className="text-sm text-sub">
          ほかの分野の頻出論点は、
          <Link href="/articles/sc-a2-network" className={LINK}>
            ネットワーク
          </Link>
          ・
          <Link href="/articles/sc-a2-attacks-web" className={LINK}>
            攻撃手法と Web
          </Link>
          ・
          <Link href="/articles/sc-a2-management-law" className={LINK}>
            管理・法規・インシデント対応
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
