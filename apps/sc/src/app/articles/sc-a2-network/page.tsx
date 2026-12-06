/*
  ================================================================
  /articles/sc-a2-network：支援士 午前Ⅱ ネットワークの頻出論点
  ================================================================
  科目A-2 の「分野3 ネットワークセキュリティ」と「分野6 ネットワーク」の論点を、取り違えやすい点と自作の例題で整理する記事です
  （2026-12-06。検索語の調査 docs/research/sc/seo-keywords-2026-12-06.md の 2章の6）。

  ■ 数字のもと
    「13回で何回出たか」は、IPA が公開している午前Ⅱ の過去問（平成31年度春期〜令和7年度秋期の13回・325問）を、
    このサイトで論点ごとに分けて数えたもの（docs/research/sc/topics.md の分野3・分野6）。IPA が公表した数字ではない。

  ■ 技術の説明の根拠
    RFC 4033（DNSSEC が守るものと守らないもの）・RFC 6409（サブミッションポート 587 と、投稿のときの認証）で 2026-12-06 に確かめた。
    OP25B・IEEE 802.1X・ステートフルインスペクションは、topics.md の確かめ先に沿った基本のしくみだけを書いた。

  ■ 書かないもの
    過去問の問題文・選択肢、問題プールの問題の正解・解説（sc-a2-crypto-auth と同じ）。例題はこの記事のために作った問題。
*/

import Link from "next/link";

import { ArticleCta, ArticleFaq, ArticlePage, ArticleSection, ArticleTable, Bullets, type FaqItem } from "@/components/article/ArticlePage";
import { articleMetadata } from "@/lib/articles";
import { SRC } from "@/lib/ipa-sources";

const SLUG = "sc-a2-network";
export const metadata = articleMetadata(SLUG);

/** 本文の中のサイト内リンクの見た目（下線で、色だけに頼らずリンクだと分かるように） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** よくある質問（画面と構造化データの両方に、この配列から出す） */
const FAQ: FaqItem[] = [
  {
    question: "DNSSEC を使えば、DNS の通信は暗号化されますか？",
    answerText:
      "されません。DNSSEC が守るのは、DNS の応答が正しい発信元からのもので、途中で書き換えられていないこと（発信元の認証と完全性）です。RFC 4033 にも、機密性は提供しないと書かれています。DNS の通信の暗号化は、DNS over HTTPS（DoH）や DNS over TLS（DoT）の役目です。",
  },
  {
    question: "ネットワークの分野は、科目A-2 で何問くらい出ますか？",
    answerText:
      "このサイトの分け方では、13回・325問のうち、ネットワークセキュリティが54問、ネットワーク（プロトコル・機器など）が34問でした。合わせると約27%で、1回25問なら6〜7問ほどです。IPA が公表した数字ではなく、このサイトで数えた目安です。",
  },
];

/** 記事のページ */
export default function Page() {
  return (
    <ArticlePage
      slug={SLUG}
      sources={[SRC.youkou, SRC.pastQuestions, SRC.rfc4033, SRC.rfc6409]}
      toc={[
        { id: "share", title: "ネットワークの2つの分野で約3割" },
        { id: "mail", title: "メール：OP25B とサブミッションポート" },
        { id: "dns", title: "DNS：DNSSEC とキャッシュポイズニング" },
        { id: "access", title: "接続の認証と境界の守り：IEEE 802.1X・無線 LAN・ファイアウォール" },
        { id: "basic", title: "ネットワークの基本：スパニングツリー・特殊な IP アドレス" },
        { id: "example", title: "例題で確かめる" },
        { id: "practice", title: "分野3・分野6 を練習する" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        情報処理安全確保支援士試験（SC）の科目A-2（令和7年度までの名前は午前Ⅱ）では、試験要綱でセキュリティとネットワークの2つが重点分野です。
        この記事では、ネットワークとネットワークセキュリティでくり返し出る論点を、「どこを取り違えやすいか」の形で整理し、自作の例題で確かめます。
      </p>
      <p>
        回数は、IPA が公開している過去問のうち平成31年度春期から令和7年度秋期までの13回・325問を、このサイトで論点ごとに分けて数えたものです。
        IPA が公表した数字ではありません。このサイトは IPA とは関係のない、非公式の学習サイトです。
      </p>

      <ArticleSection id="share" title="ネットワークの2つの分野で約3割">
        <p>
          このサイトの分け方では、13回・325問のうち、ネットワークセキュリティが <strong>54問</strong>、ネットワーク（プロトコル・機器）が <strong>34問</strong>でした。
          合わせて約27%です。くり返し出た論点は次のとおりです。
        </p>
        <ArticleTable
          caption="13回のうち3回以上出たネットワークの論点（このサイトの分類）"
          head={["論点", "13回での回数"]}
          rows={[
            ["OP25B とサブミッションポート", "6"],
            ["ステートフルインスペクション", "4"],
            ["DNSSEC", "4"],
            ["IEEE 802.1X の構成", "4"],
            ["スパニングツリー", "4"],
            ["特殊な IP アドレス", "4"],
            ["DNS キャッシュポイズニング", "3"],
            ["無線 LAN の WPA2・WPA3", "3"],
            ["CASB", "3"],
          ]}
        />
        <p>
          なお、このサイトの数え方では、ネットワークセキュリティの問題は令和元〜3年度より令和6〜7年度のほうが少なくなっています。
          くわしくは
          <Link href="/articles/sc-a2-topics" className={LINK}>
            科目A-2 の頻出論点と勉強のしかた
          </Link>
          の記事をご覧ください。
        </p>
      </ArticleSection>

      <ArticleSection id="mail" title="メール：OP25B とサブミッションポート">
        <p>
          13回で6回出た、ネットワークの中でいちばん多い論点です。<strong>OP25B（Outbound Port 25 Blocking）</strong>は、
          ISP が、自分のネットワークの中から外のメールサーバの25番ポートへ直接出ていく通信を止めるしくみです。
          ウイルスに感染したパソコンなどが、迷惑メールを直接送るのを防ぎます。
        </p>
        <Bullets
          items={[
            "止めるのは「内から外へ出ていく 25番ポートの通信」。受け取るメールを止めるものではありません（よくある誤りの選択肢）。",
            "正しい利用者は、メールを出すとき、サブミッションポート（587番）で自分の契約しているメールサーバに送ります。RFC 6409 では、587番はメールの投稿（submission）のためのポートで、投稿を受け付けるサーバは、利用者の認証（SMTP-AUTH）を求めることになっています。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="dns" title="DNS：DNSSEC とキャッシュポイズニング">
        <p>
          <strong>DNSSEC</strong>（13回で4回）は、DNS の応答にデジタル署名を付けて、受け取った側が<strong>発信元が正しく、書き換えられていない</strong>ことを確かめられるようにするしくみです。
          RFC 4033 には、DNSSEC は<strong>機密性（暗号化）を提供しない</strong>と書かれています。「DNSSEC で DNS の通信が暗号化される」という選択肢は誤りです。
        </p>
        <p>
          <strong>DNS キャッシュポイズニング</strong>（13回で3回）は、キャッシュサーバに偽の応答を覚えさせる攻撃です。
          問い合わせの送信元ポート番号をランダムにすると、攻撃者が当てなければならない値が増えて、成功しにくくなります。根本の対策が DNSSEC の検証です。
        </p>
      </ArticleSection>

      <ArticleSection id="access" title="接続の認証と境界の守り：IEEE 802.1X・無線 LAN・ファイアウォール">
        <ArticleTable
          caption="接続の認証と境界の守りの論点"
          head={["論点", "押さえる点"]}
          rows={[
            [
              "IEEE 802.1X（13回で4回）",
              "LAN につなぐ前に端末を認証する。端末がサプリカント、スイッチや無線のアクセスポイントがオーセンティケータ、RADIUS サーバなどが認証サーバ。アクセスポイントはサプリカントにはならない",
            ],
            [
              "無線 LAN の WPA2・WPA3（13回で3回）",
              "Personal は事前に共有したパスフレーズ、Enterprise は IEEE 802.1X で利用者ごとに認証する。WPA3 の Personal は SAE という方式で、パスフレーズを総当たりで調べる攻撃に強くなった",
            ],
            [
              "ステートフルインスペクション（13回で4回）",
              "通信の状態（どの通信への応答か）を覚えておき、内から出た通信への戻りの通信だけを通すファイアウォールの方式。1つのパケットだけを見るパケットフィルタリングとの違いが問われる",
            ],
            ["CASB（13回で3回）", "社員が使うクラウドサービスを見える化し、使ってよいサービスや操作を制御するしくみ。許可していないクラウドの利用（シャドー IT）を見つけるのに使う"],
          ]}
        />
      </ArticleSection>

      <ArticleSection id="basic" title="ネットワークの基本：スパニングツリー・特殊な IP アドレス">
        <p>分野6 では、セキュリティではないネットワークの基本の問題も出ます。13回で4回ずつ出た論点が2つあります。</p>
        <Bullets
          items={[
            "スパニングツリー：スイッチをループの形につないでも、一部のポートを止めてループをなくし、フレームが回り続けるのを防ぐしくみ。",
            "特殊な IP アドレス：ループバック（127.0.0.1 など、自分自身を指す）、プライベートアドレス（10.0.0.0/8 など、組織の中だけで使う）、ブロードキャスト、マルチキャスト（224.0.0.0〜239.255.255.255）を区別する。",
          ]}
        />
      </ArticleSection>

      <ArticleSection id="example" title="例題で確かめる">
        <p>この記事のために作った問題です（過去問ではありません）。上の「OP25B」の説明で解けます。</p>
        <div className="rounded-md border border-line p-4">
          <p className="font-bold">例題</p>
          <p className="mt-2">
            ISP の A 社は，契約者のパソコンが迷惑メールを直接送るのを防ぐために，OP25B を導入した。
            契約者がメールソフトから A 社のメールサーバを使ってメールを送り続けられるようにするための設定として，適切なものはどれか。
          </p>
          <ol className="mt-2 space-y-1 pl-2">
            <li>ア　メールソフトの送信先を，宛先のドメインのメールサーバの 25 番ポートにする。</li>
            <li>イ　メールソフトの送信先を，A 社のメールサーバの 587 番ポートにし，SMTP-AUTH で認証する。</li>
            <li>ウ　A 社のメールサーバで，外から 25 番ポートに届くメールの受信をすべて止める。</li>
            <li>エ　契約者のパソコンで，DNSSEC の検証を有効にする。</li>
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
                "ア：外のメールサーバの 25 番ポートへ直接出ていく通信こそ、OP25B が止める通信です。",
                "イ：正しい。サブミッションポート（587 番）で自分の ISP のメールサーバに送り、SMTP-AUTH で認証します。",
                "ウ：OP25B は、出ていく通信を止めるものです。外から届くメールを受け取れなくなり、メールが使えなくなります。",
                "エ：DNSSEC は DNS の応答の正しさを確かめるもので、メールの送り方とは関係がありません。",
              ]}
            />
          </div>
        </details>
      </ArticleSection>

      <ArticleSection id="practice" title="分野3・分野6 を練習する">
        <p>
          このサイトの分野別の練習では、「分野3 ネットワークセキュリティ」と「分野6 ネットワーク」を、10問ずつ時間の制限なしで解けます。
          問題はこのサイトのオリジナルで、全問に解説があります。
        </p>
        <ArticleCta title="分野3「ネットワークセキュリティ」を解く" href="/sets/sc-p3-01" label="分野3の練習 第1回を解く（登録なし）">
          10問・時間の制限なし。第1回は登録しなくても解けます。
        </ArticleCta>
        <ArticleCta title="分野6「ネットワーク」を解く" href="/sets/sc-p6-01" label="分野6の練習 第1回を解く（登録なし）">
          TCP/IP・ルーティング・IPv6・VLAN など、プロトコルと機器の問題です。
        </ArticleCta>
        <p className="text-sm text-sub">
          ほかの分野の頻出論点は、
          <Link href="/articles/sc-a2-crypto-auth" className={LINK}>
            暗号・認証・PKI
          </Link>
          ・
          <Link href="/articles/sc-a2-attacks-web" className={LINK}>
            攻撃手法と Web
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
