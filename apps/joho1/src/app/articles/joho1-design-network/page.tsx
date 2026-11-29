/*
  ================================================================
  /articles/joho1-design-network：情報デザインとネットワークの頻出テーマ
  ================================================================
  画像・動画・音のデータ量の計算、圧縮、ユニバーサルデザイン、IPアドレスとDNS、情報セキュリティを説明する記事です。
  用語の意味は、文部科学省の教員研修用教材（第1章・第2章・第4章）と学習指導要領で確かめました
  （文はそのまま使わず、要旨を自分の言葉で）。
  ■ 著作権のための決まり（docs/spec/12-joho1.md 9章）
    過去問の場面・数値は使っていません。計算の例はすべて自作で、結果は下のコメントのとおり手で確かめました。
  ■ 単位の約束
    この記事では 1KB ＝ 1,000バイト、1MB ＝ 1,000KB で計算します（1,024 で計算する決め方もあるので、本文でも断っています）。
*/

import Link from "next/link";

import {
  ArticleFaq,
  ArticlePage,
  ArticleSection,
  ArticleTable,
  Bullets,
  type FaqItem,
  type Source,
} from "@/components/article/ArticlePage";
import { articleMetadata, formatArticleDate } from "@/lib/articles";
import { FACTS_CHECKED } from "@/lib/exam-facts";

const SLUG = "joho1-design-network";
export const metadata = articleMetadata(SLUG);

/** 本文の中のリンクの見た目（下線つき。色だけでリンクだと伝えないため） */
const LINK = "text-navy underline underline-offset-4 hover:no-underline";

/** 教材の名前（出典の表記を短くするため） */
const MEXT_TEXT = "高等学校情報科「情報Ⅰ」教員研修用教材（本編）";

/** この記事の出典（すべて 2026-11-29 に中身を確かめた） */
const ARTICLE_SOURCES: Source[] = [
  { label: `${MEXT_TEXT} 第1章 情報社会の問題解決（文部科学省・PDF）`, url: "https://www.mext.go.jp/content/20200722-mxt_jogai02-100013300_003.pdf" },
  {
    label: `${MEXT_TEXT} 第2章 コミュニケーションと情報デザイン（文部科学省・PDF）`,
    url: "https://www.mext.go.jp/content/20200928-mxt_jogai01-100013300_001.pdf",
  },
  {
    label: `${MEXT_TEXT} 第4章 情報通信ネットワークとデータの活用（文部科学省・PDF）`,
    url: "https://www.mext.go.jp/content/20200722-mxt_jogai02-100013300_006.pdf",
  },
  {
    label: "高等学校学習指導要領（平成30年告示）第2章 第10節 情報（文部科学省・PDF）",
    url: "https://www.mext.go.jp/content/20230120-mxt_kyoiku02-100002604_03.pdf",
  },
];

/*
  計算の例（自作）。確かめた計算：
    画像：200 × 100 ＝ 20,000画素、× 24ビット ＝ 480,000ビット、÷ 8 ＝ 60,000バイト ＝ 60KB
    動画：30フレーム/秒 × 10秒 ＝ 300枚、60,000バイト × 300 ＝ 18,000,000バイト ＝ 18MB（圧縮しない場合）
    音　：8,000回/秒 × 8ビット × 10秒 × 1チャンネル ＝ 640,000ビット、÷ 8 ＝ 80,000バイト ＝ 80KB
    ランレングス：AAAABBBCCD（10文字）→ A4B3C2D1（8文字）。ABCD（4文字）→ A1B1C1D1（8文字。増える）
    パスワード：英小文字26種類で4文字 ＝ 26 × 26 × 26 × 26 ＝ 456,976通り。数字4桁 ＝ 10,000通り
*/

/** よくある質問（画面と構造化データを同じ配列から作る） */
const FAQ: FaqItem[] = [
  {
    question: "1KB は 1,000バイトですか、1,024バイトですか？",
    answerText:
      "どちらの決め方もあります。試験では、問題文に「1KB＝1,000バイトとする」のように約束が書かれていることが多いので、その約束に合わせて計算します。",
  },
  {
    question: "ユニバーサルデザインとバリアフリーの違いは？",
    answerText:
      "バリアフリーは、あとから障壁（バリア）を取り除く考え方です。ユニバーサルデザインは、はじめから、年齢や障害の有無などにかかわらず、できるだけ多くの人が使いやすいように設計する考え方です。",
  },
  {
    question: "DNS は何をするしくみですか？",
    answerText:
      "人が覚えやすいドメイン名（例：www.example.jp）を、コンピュータが通信に使う IP アドレスに変換するしくみです。DNS サーバに問い合わせて、IP アドレスを教えてもらいます。",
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
        { id: "data-size", title: "画像・動画・音のデータ量の計算" },
        { id: "compression", title: "圧縮（可逆と非可逆）" },
        { id: "design", title: "ユニバーサルデザインと情報デザイン" },
        { id: "network", title: "IPアドレス・DNS・ルータ" },
        { id: "security", title: "情報セキュリティの3要素と認証・暗号" },
        { id: "faq", title: "よくある質問" },
      ]}
    >
      <p>
        共通テスト「情報Ⅰ」では、プログラムやデータの活用のほかに、デジタルのデータの量、情報デザイン、ネットワーク、情報セキュリティの知識も問われます。第1問の小問や第2問で出やすい、これらのテーマを、計算の例つきでまとめます。
      </p>

      <ArticleSection id="data-size" title="画像・動画・音のデータ量の計算">
        <p>
          デジタルのデータの量は、「1つ分のビット数 × 個数」で求めます。n ビットで表せるのは 2 の n 乗通りなので、8ビットなら 256通り（256段階）を区別できます（
          <Link href="/topics/C01" className={LINK}>
            nビットで表せるのは2のn乗通り
          </Link>
          ・
          <Link href="/topics/D03" className={LINK}>
            階調とビット数
          </Link>
          の論点）。8ビットが1バイトです。
        </p>
        <ArticleTable
          caption="データ量の計算の例（自作。1KB＝1,000バイト、1MB＝1,000KB とする）"
          head={["データ", "式", "結果"]}
          rows={[
            ["画像（横200 × 縦100画素、1画素24ビット）", "200 × 100 × 24 ＝ 480,000ビット ÷ 8", "60,000バイト＝60KB"],
            ["動画（上の画像を1秒30枚で10秒）", "60,000バイト × 30 × 10", "18,000,000バイト＝18MB"],
            ["音（1秒に8,000回標本化、8ビット、10秒、1チャンネル）", "8,000 × 8 × 10 × 1 ＝ 640,000ビット ÷ 8", "80,000バイト＝80KB"],
          ]}
        />
        <Bullets
          items={[
            "画像は「画素数 × 1画素のビット数」。画素数が縦横それぞれ2倍になると、データ量は4倍になる",
            "動画は、画像1枚分に「1秒あたりの枚数（フレームレート）× 秒数」をかける（圧縮しない場合）",
            "音は、標本化（一定の時間ごとに区切って値を取る）・量子化（値を段階に当てはめる）・符号化（ビットの並びにする）の順でデジタルにする",
            "ビットとバイトの変換（÷ 8）と、KB・MB の約束（1,000 か 1,024 か）を問題文で確かめる",
          ]}
        />
        <p>
          くわしくは「
          <Link href="/topics/D01" className={LINK}>
            画像・動画のデータ量
          </Link>
          」「
          <Link href="/topics/D02" className={LINK}>
            フレームレートと再生時間
          </Link>
          」「
          <Link href="/topics/D04" className={LINK}>
            標本化・量子化・符号化
          </Link>
          」の論点へ。
        </p>
      </ArticleSection>

      <ArticleSection id="compression" title="圧縮（可逆と非可逆）">
        <ArticleTable
          caption="可逆圧縮と非可逆圧縮"
          head={["種類", "意味", "使われる例"]}
          rows={[
            ["可逆圧縮", "圧縮したデータを、完全に元に戻せる", "文書のファイル、PNG・GIF の画像"],
            ["非可逆圧縮", "完全には元に戻せないが、データ量をより小さくできることが多い", "JPEG の画像、動画や音楽"],
          ]}
        />
        <p>
          可逆圧縮の代表に、同じ文字の並びを「文字と個数」で表すランレングス法があります。たとえば「AAAABBBCCD」（10文字）は「A4B3C2D1」（8文字）になります。ところが「ABCD」（4文字）は「A1B1C1D1」（8文字）になり、かえって長くなります。<strong>同じ文字が続かないデータでは、圧縮の効果がない</strong>ことも、よく問われます。
        </p>
        <p>
          動画では、前のフレームとの違い（差分）だけを記録してデータ量を減らす方法も使われます（
          <Link href="/topics/D06" className={LINK}>
            可逆圧縮と非可逆圧縮
          </Link>
          ・
          <Link href="/topics/D08" className={LINK}>
            くり返しを記号に置き換えて短くする圧縮
          </Link>
          ・
          <Link href="/topics/D07" className={LINK}>
            差分圧縮
          </Link>
          の論点）。
        </p>
      </ArticleSection>

      <ArticleSection id="design" title="ユニバーサルデザインと情報デザイン">
        <p>
          ユニバーサルデザインは、年齢・障害の有無・使う言語などにかかわらず、はじめからできるだけ多くの人が使いやすいように設計する考え方です。これまでの試験で大きく取り上げられたことは多くありませんが、学習指導要領の分野(2)の情報デザインにつながる大事な考え方です。
        </p>
        <Bullets
          items={[
            "ピクトグラム（絵文字の案内表示）：文字が読めなくても意味が伝わる",
            "色だけで区別しない：色の見え方は人によって違うので、形・模様・文字もあわせて使う",
            "押しやすい大きさのボタン、読みやすい大きさと太さの文字",
            "情報を整理して見せる：見出し・箇条書き・表などで、構造を分かりやすくする",
          ]}
        />
        <p>
          情報デザインの論点は「
          <Link href="/topics/D13" className={LINK}>
            ユニバーサルデザイン
          </Link>
          」「
          <Link href="/topics/D10" className={LINK}>
            情報の整理の5つの基準（LATCH）
          </Link>
          」「
          <Link href="/topics/D12" className={LINK}>
            見出し・箇条書き・インデントで構造を見せる
          </Link>
          」「
          <Link href="/topics/D11" className={LINK}>
            画面の隅のボタンが押しやすい理由
          </Link>
          」で練習できます。
        </p>
      </ArticleSection>

      <ArticleSection id="network" title="IPアドレス・DNS・ルータ">
        <ArticleTable
          caption="ネットワークのしくみの用語"
          head={["用語", "意味"]}
          rows={[
            ["IP アドレス", "インターネットにつながる機器を区別する番号。IPv4 は32ビット、IPv6 は128ビットで表す"],
            ["DNS", "ドメイン名（例：www.example.jp）を IP アドレスに変換するしくみ"],
            ["ルータ", "ネットワークとネットワークの間で、データ（パケット）を行き先に向けて中継する機器"],
            ["パケット", "データを小さく分けたもの。分けて送ることで、1本の回線を多くの通信で分け合える"],
            ["プロトコル", "通信のための約束ごと（TCP・IP・HTTP など）"],
          ]}
        />
        <p>
          IPv4 は32ビットなので、表せる番号は 2 の32乗（約43億）通りです。インターネットにつながる機器が増えて足りなくなったことが、128ビットの IPv6 が作られた理由の1つです。
        </p>
        <p>
          Web ページを見るときは、まず DNS でドメイン名から IP アドレスを調べ、その IP アドレスのサーバへ、ルータを通ってパケットが届けられます（
          <Link href="/topics/N03" className={LINK}>
            IPv4とIPv6
          </Link>
          ・
          <Link href="/topics/N04" className={LINK}>
            DNS
          </Link>
          ・
          <Link href="/topics/N06" className={LINK}>
            TCPの再送とパケット交換
          </Link>
          ・
          <Link href="/topics/N07" className={LINK}>
            LANとルータ
          </Link>
          の論点）。
        </p>
      </ArticleSection>

      <ArticleSection id="security" title="情報セキュリティの3要素と認証・暗号">
        <ArticleTable
          caption="情報セキュリティの3要素"
          head={["要素", "意味", "守れなかった例"]}
          rows={[
            ["機密性", "見てよい人だけが情報を見られること", "パスワードがもれて、他人に記録を見られた"],
            ["完全性", "情報が正しく、勝手に書き換えられていないこと", "データが書き換えられ、正しい値が分からなくなった"],
            ["可用性", "使いたいときに使えること", "サーバが止まって、サービスを使えなくなった"],
          ]}
        />
        <Bullets
          items={[
            "認証の3つの要素：知識（パスワードなど）・所持（スマートフォン・カードなど）・生体（指紋・顔など）。2つ以上を組み合わせると、より安全になる（多要素認証）",
            "パスワードの組合せの数は「文字の種類の数 の 文字数 乗」。数字4桁なら 10,000通り、英小文字4文字なら 26 × 26 × 26 × 26 ＝ 456,976通り",
            "暗号化：盗み見られても読めないようにする。暗号化と復号に同じ鍵を使う共通鍵暗号と、公開鍵と秘密鍵の組を使う公開鍵暗号がある",
            "デジタル署名：送った人が本人であることと、途中で書き換えられていないことを確かめられる",
          ]}
        />
        <p>
          セキュリティの論点は「
          <Link href="/topics/S01" className={LINK}>
            情報セキュリティの3要素
          </Link>
          」「
          <Link href="/topics/S02" className={LINK}>
            認証の3要素と多要素認証
          </Link>
          」「
          <Link href="/topics/S03" className={LINK}>
            パスワードの組合せ数
          </Link>
          」「
          <Link href="/topics/S16" className={LINK}>
            暗号化
          </Link>
          」「
          <Link href="/topics/S13" className={LINK}>
            デジタル署名でわかる2つのこと
          </Link>
          」で練習できます。
        </p>
      </ArticleSection>

      <ArticleSection id="faq" title="よくある質問">
        <ArticleFaq items={FAQ} />
        <p>
          ここで出てきた用語は、
          <Link href="/words" className={LINK}>
            用語の一覧
          </Link>
          で短い説明を確かめられます。知識の小問は、
          <Link href="/practice" className={LINK}>
            論点の練習
          </Link>
          で時間の制限なしに解けます。
        </p>
      </ArticleSection>
    </ArticlePage>
  );
}
