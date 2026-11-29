/*
  ================================================================
  用語のデータ：分野 (1) 情報社会の問題解決
  ================================================================
  形の説明は src/word-types.ts。並びは、主な論点（topics の先頭）の重要度の順（src/topics.ts の並び）。
  意味は公的な資料で中身を確かめ、文は写さずに自分の言葉で書いています（出典は各用語の sources）。
  分野は、主な論点の分野（src/topics.ts の area）で分けています。
*/

import { SRC, WORDS_CHECKED, type Word, type WordSource } from "../word-types";

/*
  法令・省庁のページの出典（このファイルの中だけで使う）。
  法令は e-Gov 法令検索の今の条文（2026-11-29 に e-Gov の法令 API で本文を取り出して読んだもの）で確かめました。
  page には条の番号を書きます（冊子のページの代わり）。
*/
const COPYRIGHT_ACT = { title: "著作権法（e-Gov 法令検索）", url: "https://laws.e-gov.go.jp/law/345AC0000000048", checked: WORDS_CHECKED } as const satisfies WordSource;
const UNAUTHORIZED_ACCESS_ACT = {
  title: "不正アクセス行為の禁止等に関する法律（e-Gov 法令検索）",
  url: "https://laws.e-gov.go.jp/law/411AC0000000128",
  checked: WORDS_CHECKED,
} as const satisfies WordSource;
const PERSONAL_INFO_ACT = {
  title: "個人情報の保護に関する法律（e-Gov 法令検索）",
  url: "https://laws.e-gov.go.jp/law/415AC0000000057",
  checked: WORDS_CHECKED,
} as const satisfies WordSource;
const PATENT_ACT = { title: "特許法（e-Gov 法令検索）", url: "https://laws.e-gov.go.jp/law/334AC0000000121", checked: WORDS_CHECKED } as const satisfies WordSource;
const UTILITY_MODEL_ACT = { title: "実用新案法（e-Gov 法令検索）", url: "https://laws.e-gov.go.jp/law/334AC0000000123", checked: WORDS_CHECKED } as const satisfies WordSource;
const SOUMU_PASSWORD = {
  title: "総務省「国民のためのサイバーセキュリティサイト」安全なパスワードの設定・管理",
  url: "https://www.soumu.go.jp/main_sosiki/cybersecurity/kokumin/security/business/staff/06/",
  checked: WORDS_CHECKED,
} as const satisfies WordSource;
const SOUMU_PORTRAIT = {
  title: "総務省「上手にネットと付き合おう！」知っておきたい16のキーワード：肖像権侵害",
  url: "https://www.soumu.go.jp/ict-mirai/keyword/portrait-rights-violation/",
  checked: WORDS_CHECKED,
} as const satisfies WordSource;

/** 分野 (1) の用語 */
export const WORDS_AREA1: Word[] = [
  // ---- S08 SNSの危険 ----
  {
    slug: "personal-information",
    term: "個人情報",
    reading: "こじんじょうほう",
    en: "Personal information",
    meaning: "生きている人についての情報で，氏名・生年月日などからその人だと分かるもの。ほかの情報と照らし合わせて分かるものや，マイナンバーなどの番号も含む。",
    topics: ["S08", "S11", "S12"],
    example: "名前を書かない投稿でも，「学校名」と「部活」と「通学に使う駅」を組み合わせると，だれの投稿かが分かってしまうことがある。",
    confusables: ["anonymously-processed-information", "privacy-right"],
    pitfall: "1つ1つは名前でなくても，ほかの情報と組み合わせて人が分かるなら含まれる。",
    sources: [{ ...SRC.mextCh1, page: "p.33" }, { ...PERSONAL_INFO_ACT, page: "第2条" }],
  },
  {
    slug: "location-information",
    term: "位置情報",
    reading: "いちじょうほう",
    en: "Location information",
    meaning: "撮影や投稿をした場所を示す緯度・経度などのデータ。スマートフォンで撮った写真のファイルに，自動で記録されることがある。",
    topics: ["S08"],
    example: "自宅の部屋で撮った写真を，場所のデータを消さずに SNS に載せると，家のおよその場所が分かってしまうおそれがある。",
    confusables: ["personal-information"],
    pitfall: "場所のデータを消しても，窓の外の景色などの写り込みから場所が分かることがある。",
    sources: [{ ...SRC.mextCh1, page: "p.34" }],
  },

  // ---- S01 情報セキュリティの3要素 ----
  {
    slug: "confidentiality",
    term: "機密性",
    reading: "きみつせい",
    en: "Confidentiality",
    meaning: "情報セキュリティの3要素の1つ。許可された人だけが情報にアクセスでき，許可のない人には見られないようにすること。",
    topics: ["S01"],
    example: "成績のファイルにパスワードをかけ，担任の先生だけが開けるようにする。",
    confusables: ["integrity", "availability"],
    pitfall: "「見られない」ことが中心。「書き換えられない」は別の要素。",
    sources: [{ ...SRC.mextCh1, page: "p.26" }],
  },
  {
    slug: "integrity",
    term: "完全性",
    reading: "かんぜんせい",
    en: "Integrity",
    meaning: "情報セキュリティの3要素の1つ。情報が正しく，こわれたり不正に書き換えられたりしていない状態を保つこと。",
    topics: ["S01"],
    example: "ネットショップの値段のデータが，だれかに勝手に「1円」に書き換えられないように守る。",
    confusables: ["confidentiality", "availability"],
    pitfall: "「データが正しいまま」が中心。「秘密にする」は別の要素。",
    sources: [{ ...SRC.mextCh1, page: "p.26" }],
  },
  {
    slug: "availability",
    term: "可用性",
    reading: "かようせい",
    en: "Availability",
    meaning: "情報セキュリティの3要素の1つ。使ってよい人が，必要なときにいつでも情報やシステムを使える状態にしておくこと。",
    topics: ["S01"],
    example: "停電に備えて予備の電源を用意し，予約サイトが止まらないようにする。",
    confusables: ["confidentiality", "integrity"],
    pitfall: "3要素をすべて最大にするのではなく，費用との兼ね合いでシステムごとに重さを決める。",
    sources: [{ ...SRC.mextCh1, page: "p.26" }],
  },

  // ---- S03 パスワード ----
  {
    slug: "password-reuse",
    term: "パスワードの使い回し",
    reading: "ぱすわーどのつかいまわし",
    en: "Password reuse",
    meaning: "いくつものサービスで同じ合言葉を使うこと。1つのサービスから漏れると，ほかのサービスにも不正にログインされるおそれがある。",
    topics: ["S03", "S02"],
    example: "ゲームのサイトから漏れた ID と合言葉で，同じものを使っていた SNS のアカウントにも入られてしまった。",
    confusables: ["multi-factor-authentication"],
    pitfall: "長く複雑にしても，同じものを使い回せば安全とはいえない。",
    sources: [{ ...SRC.mextCh1, page: "p.27" }],
  },

  // ---- S02 認証 ----
  {
    slug: "multi-factor-authentication",
    term: "多要素認証",
    reading: "たようそにんしょう",
    en: "Multi-factor authentication",
    meaning: "知識情報・所持情報・生体情報という本人確認の3種類のうち，2種類以上を組み合わせて本人かどうかを確かめるしくみ。",
    topics: ["S02"],
    example: "合言葉を入れたあと，スマートフォンに届いた6けたの番号も入れないとログインできない。",
    confusables: ["two-factor-authentication", "biometric-authentication"],
    pitfall: "合言葉を2回入れるだけなら，種類は1つ（知識情報）のまま。",
    // 教員研修用教材 p.27 は「二要素認証」の言い方。3種類の中から2つ以上を組み合わせる言い方は総務省のページで確かめた
    sources: [SOUMU_PASSWORD, { ...SRC.mextCh1, page: "p.27" }],
  },
  {
    slug: "two-factor-authentication",
    term: "二要素認証",
    reading: "にようそにんしょう",
    en: "Two-factor authentication",
    meaning: "本人確認に使う3種類の情報（知っていること・持っているもの・体の特徴）のうち，ちょうど2種類を組み合わせて確かめる方法。",
    topics: ["S02"],
    example: "銀行の ATM で，キャッシュカード（持っているもの）と暗証番号（知っていること）の両方を使う。",
    confusables: ["multi-factor-authentication", "biometric-authentication"],
    pitfall: "2つの「種類」を組み合わせることが条件で，同じ種類を2つ使っても当たらない。",
    sources: [{ ...SRC.mextCh1, page: "p.27" }, SOUMU_PASSWORD],
  },
  {
    slug: "biometric-authentication",
    term: "生体認証",
    reading: "せいたいにんしょう",
    en: "Biometric authentication",
    meaning: "指紋・顔・虹彩・静脈など，体の特徴や行動のくせを使って本人かどうかを確かめる方法。",
    topics: ["S02"],
    example: "スマートフォンの画面に顔を向けるだけで，ロックが解除される。",
    confusables: ["two-factor-authentication", "multi-factor-authentication"],
    pitfall: "合言葉のように忘れることはないが，漏れても取り替えられない。",
    sources: [{ ...SRC.mextCh1, page: "p.27" }],
  },

  // ---- S07 フィッシングと不正アクセス禁止法 ----
  {
    slug: "phishing",
    term: "フィッシング",
    reading: "ふぃっしんぐ",
    en: "Phishing",
    meaning: "本物の会社やサービスになりすましたメールや偽のサイトで，ID や合言葉などを入力させてだまし取ること。",
    topics: ["S07", "S09"],
    example: "「アカウントが止められました。すぐにこちらで復元を」というメールのリンクを開くと，本物そっくりのログイン画面が出る。",
    confusables: ["social-engineering", "unauthorized-access-act"],
    pitfall: "入力させるための偽のサイトを公開したりメールを送ったりするだけでも，法律で禁止されている。",
    // 法律の第7条は「識別符号の入力を不正に要求する行為の禁止」。一般にフィッシング行為の禁止とよばれる
    sources: [
      { ...SRC.mextCh1, page: "p.25" },
      { ...UNAUTHORIZED_ACCESS_ACT, page: "第7条" },
    ],
  },
  {
    slug: "unauthorized-access-act",
    term: "不正アクセス禁止法",
    reading: "ふせいあくせすきんしほう",
    en: "Act on the Prohibition of Unauthorized Computer Access",
    meaning: "他人の ID や合言葉を勝手に使ってネットワーク越しにコンピュータへ入ることや，他人の ID などを無断で教えることなどを禁じる法律。",
    topics: ["S07"],
    example: "友だちのパスワードをのぞき見して，その友だちの SNS にログインした。いたずらのつもりでも違反になる。",
    confusables: ["phishing", "firewall"],
    pitfall: "中を見たり書き換えたりしなくても，無断でログインしただけで違反になる。",
    sources: [
      { ...SRC.mextCh1, page: "p.24" },
      { ...UNAUTHORIZED_ACCESS_ACT, page: "第2条・第3条・第5条" },
    ],
  },

  // ---- S04 著作権 ----
  {
    slug: "copyright",
    term: "著作権",
    reading: "ちょさくけん",
    en: "Copyright",
    meaning: "考えや気持ちを工夫して表現した作品（文章・音楽・絵・写真など）を，作った人に無断で複製・公開などされないよう守る権利。申請しなくても生まれる。",
    topics: ["S04", "S06"],
    example: "自分で撮った写真も作品なので，ほかの人が無断で自分のサイトに載せることはできない。",
    confusables: ["moral-rights-of-author", "industrial-property-rights", "portrait-rights"],
    pitfall: "守られる期間は，原則として作った人が亡くなってから70年まで（著作権法第51条）。",
    sources: [
      { ...SRC.mextCh1, page: "p.32" },
      { ...COPYRIGHT_ACT, page: "第2条・第17条・第51条" },
    ],
  },
  {
    slug: "private-use-copying",
    term: "私的使用のための複製",
    reading: "してきしようのためのふくせい",
    meaning: "自分や家族など，ごく限られた範囲で使うためなら，作った人の許可がなくても作品をコピーできるという決まり。",
    topics: ["S04"],
    example: "自分で買った CD の曲を，自分のスマートフォンで聞くためにコピーする。",
    confusables: ["quotation", "copyright"],
    pitfall: "コピーしたものをクラス全員に配ったりネットに上げたりすると，この範囲を超える。",
    sources: [{ ...COPYRIGHT_ACT, page: "第30条" }],
  },
  {
    slug: "quotation",
    term: "引用",
    reading: "いんよう",
    en: "Quotation",
    meaning: "公表された他人の作品の一部を，批評や研究などの目的で正当な範囲に限り，自分の文章の中で使えるという決まり。",
    topics: ["S04"],
    example: "読書感想文で，小説の一文をかぎかっこでくくり，書名と作者名を書いてから自分の考えを述べる。",
    confusables: ["private-use-copying", "copyright"],
    pitfall: "自分の文章が主で，使う部分は従。出どころを示し，区別がつくように書く。",
    sources: [{ ...COPYRIGHT_ACT, page: "第32条" }],
  },
  {
    slug: "moral-rights-of-author",
    term: "著作者人格権",
    reading: "ちょさくしゃじんかくけん",
    en: "Moral rights of the author",
    meaning: "作品を作った人の気持ちや名誉を守る権利。公表するかどうか，名前を出すかどうか，勝手に内容を変えられないことの3つがある。",
    topics: ["S04"],
    example: "友だちが描いたイラストの色やせりふを，本人に無断で変えてポスターに使うと，この権利を侵すおそれがある。",
    confusables: ["copyright", "portrait-rights"],
    pitfall: "3つの権利は公表権・氏名表示権・同一性保持権とよばれる。",
    sources: [{ ...COPYRIGHT_ACT, page: "第17条〜第20条" }],
  },

  // ---- S05 肖像権 ----
  {
    slug: "portrait-rights",
    term: "肖像権",
    reading: "しょうぞうけん",
    en: "Portrait rights",
    meaning: "自分の姿を無断で撮影されたり，撮られた写真を無断で公開・利用されたりしないよう求められる権利。有名人だけでなくだれにでもある。",
    topics: ["S05", "S08"],
    example: "文化祭の写真を SNS に載せるとき，写っている人の顔が分かるなら，載せてよいかを先に聞く。",
    confusables: ["copyright", "moral-rights-of-author", "privacy-right"],
    pitfall: "写真を撮った人の権利とは別で，写っている人の側の権利。",
    // 教員研修用教材にはこの用語がないため，総務省のページで中身を確かめた（法律の条文で決まった権利ではない）
    sources: [SOUMU_PORTRAIT],
  },

  // ---- S06 知的財産権と産業財産権 ----
  {
    slug: "intellectual-property-rights",
    term: "知的財産権",
    reading: "ちてきざいさんけん",
    en: "Intellectual property rights",
    meaning: "人が頭を使って生み出したもの（発明・デザイン・作品など）について，作った人に一定の期間，権利を与えて守るしくみの総称。",
    topics: ["S06", "S04"],
    example: "スマートフォン1台にも，部品の技術・形・ロゴ・画面の絵や音など，多くの権利がかかわっている。",
    confusables: ["industrial-property-rights", "copyright"],
    pitfall: "大きく，申請の要る産業の権利と，申請の要らない作品の権利に分かれる。",
    sources: [{ ...SRC.mextCh1, page: "p.32" }],
  },
  {
    slug: "industrial-property-rights",
    term: "産業財産権",
    reading: "さんぎょうざいさんけん",
    en: "Industrial property rights",
    meaning: "特許権・実用新案権・意匠権・商標権をまとめた呼び方。特許庁に出願して登録されると，独占して使える権利が生まれる。",
    topics: ["S06"],
    example: "新しい折りたたみ傘のしくみを考えた会社が，特許庁に出願して登録を受け，まねされないようにする。",
    confusables: ["copyright", "intellectual-property-rights", "patent-right"],
    pitfall: "作品の権利は申請しなくても生まれるが，こちらは出願と登録が必要。",
    sources: [{ ...SRC.mextCh1, page: "p.32" }],
  },
  {
    slug: "patent-right",
    term: "特許権",
    reading: "とっきょけん",
    en: "Patent right",
    meaning: "自然の法則を使った技術のアイデアのうち，高度なもの（発明）を守る権利。登録されると，その発明を仕事として独占して使える。",
    topics: ["S06"],
    example: "電池を長持ちさせる新しい制御の方法を考え出した会社が，登録を受けてほかの会社が無断で使えないようにする。",
    confusables: ["utility-model-right", "industrial-property-rights"],
    sources: [
      { ...SRC.mextCh1, page: "p.32" },
      { ...PATENT_ACT, page: "第2条・第68条" },
    ],
  },
  {
    slug: "utility-model-right",
    term: "実用新案権",
    reading: "じつようしんあんけん",
    en: "Utility model right",
    meaning: "物の形・構造・組合せについての工夫（考案）を守る権利。発明ほど高度でなくてもよい。",
    topics: ["S06"],
    example: "ペンのキャップに小さな突起を付けて，机から転がり落ちにくくする工夫。",
    confusables: ["patent-right", "industrial-property-rights"],
    pitfall: "方法そのもの（作り方など）は対象にならず，「物」の工夫に限られる。",
    sources: [
      { ...SRC.mextCh1, page: "p.32" },
      { ...UTILITY_MODEL_ACT, page: "第1条〜第3条" },
    ],
  },

  // ---- S09 ソーシャルエンジニアリングとファイアウォール ----
  {
    slug: "social-engineering",
    term: "ソーシャルエンジニアリング",
    reading: "そーしゃるえんじにありんぐ",
    en: "Social engineering",
    meaning: "コンピュータの技術を使わず，人のすきや油断につけこんで合言葉などの大事な情報を盗み出す手口。",
    topics: ["S09"],
    example: "入力するところを肩ごしにのぞき見る，管理者のふりをして電話で聞き出す，ごみ箱のメモをあさる，など。",
    confusables: ["phishing", "firewall"],
    pitfall: "ウイルス対策ソフトなどの技術的な対策だけでは防げない。",
    sources: [{ ...SRC.mextCh1, page: "p.28" }],
  },
  {
    slug: "firewall",
    term: "ファイアウォール",
    reading: "ふぁいあうぉーる",
    en: "Firewall",
    meaning: "外のネットワークと内側のネットワークの境目で通信を調べ，決めたルールに合わない通信を通さないようにして，不正な侵入を防ぐしくみ。",
    topics: ["S09"],
    example: "学校のネットワークの入口で，外から校内のサーバに直接つなごうとする通信を止める。",
    confusables: ["malware", "social-engineering"],
    pitfall: "人をだます手口や，許可された通信にまぎれたウイルスまでは防げない。",
    sources: [{ ...SRC.mextCh1, page: "p.28" }],
  },
  {
    slug: "malware",
    term: "マルウェア",
    reading: "まるうぇあ",
    en: "Malware",
    meaning: "コンピュータに入りこんで，データをこわす・盗むなどの悪いことをするプログラムの総称。トロイの木馬・ワームなどがある。",
    topics: ["S09", "S07"],
    example: "便利な無料アプリのふりをして，入れると電話帳のデータを勝手に外へ送るプログラム。",
    confusables: ["firewall", "phishing"],
    pitfall: "対策ソフトの定義ファイルや OS を，いつも新しい状態にしておくことが大切。",
    sources: [{ ...SRC.mextCh1, page: "p.27" }],
  },

  // ---- S11 目的外利用 ----
  {
    slug: "purpose-of-use",
    term: "利用目的",
    reading: "りようもくてき",
    en: "Purpose of use",
    meaning: "事業者が人の情報を何に使うかをできるだけはっきり決めたもの。本人の同意なしに，その範囲を超えて使ってはいけない。",
    topics: ["S11"],
    example: "「商品の発送のため」と示して集めた住所を，同意なく別の会社の広告を送るために使うのは，範囲を超えた使い方になる。",
    confusables: ["third-party-provision", "privacy-right"],
    pitfall: "法令に基づく場合など，同意がなくてもよい例外がある。",
    sources: [{ ...PERSONAL_INFO_ACT, page: "第17条・第18条" }],
  },
  {
    slug: "third-party-provision",
    term: "第三者提供",
    reading: "だいさんしゃていきょう",
    meaning: "集めた人の情報を，ほかの会社などへ渡すこと。原則として，前もって本人の同意を得なければならない。",
    topics: ["S11"],
    example: "グループ会社であっても，会員の名簿を本人に断りなく渡すことは原則としてできない。",
    confusables: ["purpose-of-use", "anonymously-processed-information"],
    pitfall: "警察などからの法令に基づく照会や，命にかかわる場面などは例外になる。",
    sources: [
      { ...SRC.mextCh1, page: "p.34" },
      { ...PERSONAL_INFO_ACT, page: "第27条" },
    ],
  },
  {
    slug: "privacy-right",
    term: "プライバシーの権利",
    reading: "ぷらいばしーのけんり",
    en: "Right to privacy",
    meaning: "私生活をみだりに他人に知られない権利。いまは，自分についての情報を自分でコントロールする権利として考えられている。",
    topics: ["S11", "S08"],
    example: "SNS で，友だちの家族のことや病気のことを本人に断りなく書きこむのは，この権利を侵すおそれがある。",
    confusables: ["portrait-rights", "personal-information"],
    sources: [{ ...SRC.mextCh1, page: "p.33" }],
  },

  // ---- S10 情報の信ぴょう性 ----
  {
    slug: "credibility",
    term: "信ぴょう性",
    reading: "しんぴょうせい",
    en: "Credibility",
    meaning: "情報がどれくらい信じてよいものかという度合い。だれが発信したか，いつの情報か，ほかの情報源と合うかなどで確かめる。",
    topics: ["S10"],
    example: "SNS で広まった「明日は休校」という話を，学校の公式サイトや先生からの連絡でも確かめる。",
    confusables: ["primary-information", "filter-bubble"],
    pitfall: "多くの人が同じことを言っていても，元が1つの情報源なら確かめたことにならない。",
    // 教材 p.17・p.22 は「信頼性や信ぴょう性」を確かめる活動として扱う。意味は確かめ方を含めて書いた
    sources: [
      { ...SRC.mextCh1, page: "p.17" },
      { ...SRC.mextCh1, page: "p.22" },
    ],
  },
  {
    slug: "primary-information",
    term: "一次情報",
    reading: "いちじじょうほう",
    en: "Primary information",
    meaning: "自分で調べたり体験したりして，直接に生み出した情報。他人が作った情報を使い直した二次情報と対になる。",
    topics: ["S10"],
    example: "駅前の自転車の数を，自分で1週間数えて作った表。ニュースの記事を要約したものは二次情報。",
    confusables: ["credibility"],
    sources: [{ ...SRC.mextCh2, page: "p.67" }],
  },
  {
    slug: "filter-bubble",
    term: "フィルターバブル",
    reading: "ふぃるたーばぶる",
    en: "Filter bubble",
    meaning: "検索やおすすめのしくみが利用者の好みに合う情報ばかりを選んで見せるため，目に入る情報の範囲がせまくなる現象。",
    topics: ["S10"],
    example: "ある考えの動画を何本か見たら，おすすめ欄が同じ考えの動画ばかりになり，反対の意見を目にしなくなった。",
    confusables: ["credibility"],
    sources: [{ ...SRC.mextCh2, page: "p.75" }],
  },

  // ---- S12 匿名化 ----
  {
    slug: "anonymously-processed-information",
    term: "匿名加工情報",
    reading: "とくめいかこうじょうほう",
    en: "Anonymously processed information",
    meaning: "人の情報を，特定の個人が分からないように加工し，さらに元に戻せないようにしたもの。決まりを守れば本人の同意なしに提供できる。",
    topics: ["S12", "S11"],
    example: "交通系 IC カードの乗り降りの記録から名前や番号を消し，細かい時刻もぼかして，混雑の分析に使う。",
    confusables: ["pseudonymously-processed-information", "personal-information"],
    pitfall: "ほかの情報と照らし合わせれば分かる程度の加工では足りない（元に戻せないことが条件）。",
    sources: [
      { ...SRC.mextCh1, page: "p.34" },
      { ...PERSONAL_INFO_ACT, page: "第2条" },
    ],
  },
  {
    slug: "pseudonymously-processed-information",
    term: "仮名加工情報",
    reading: "かめいかこうじょうほう",
    en: "Pseudonymously processed information",
    meaning: "人の情報を，ほかの情報と照らし合わせない限り特定の個人が分からないように加工したもの。主に事業者の中での分析に使う。",
    topics: ["S12"],
    example: "病院の中で，患者の名前を記号に置きかえたデータを作り，病気の傾向を調べる。",
    confusables: ["anonymously-processed-information"],
    pitfall: "照らし合わせる表があれば人が分かるので，元に戻せない加工とは区別する。",
    // 教員研修用教材（2020年）には出てこない（2020年の法改正で加わった）。今の条文で確かめた
    sources: [{ ...PERSONAL_INFO_ACT, page: "第2条" }],
  },

  // ---- S15 問題解決の進め方 ----
  {
    slug: "pdca-cycle",
    term: "PDCAサイクル",
    reading: "ピーディーシーエーさいくる",
    en: "PDCA cycle",
    meaning: "計画（Plan）・実行（Do）・評価（Check）・改善（Act）の4つをくり返して，物事を少しずつよくしていく進め方。",
    topics: ["S15"],
    example: "文化祭の模擬店で，売り方を決めて実行し，売上を振り返り，次の日の並べ方を変える。",
    confusables: ["brainstorming", "kj-method"],
    sources: [{ ...SRC.mextCh1, page: "p.18" }],
  },
  {
    slug: "brainstorming",
    term: "ブレーンストーミング",
    reading: "ぶれーんすとーみんぐ",
    en: "Brainstorming",
    meaning: "グループでアイデアをたくさん出す方法。質より量・自由な発想・他人の案に乗る・批判しない，の4つのルールで行う。",
    topics: ["S15"],
    example: "「昼休みの図書室を使いやすくするには」をテーマに，思いついた案を否定せずに次々と出し合う。",
    confusables: ["kj-method", "pdca-cycle"],
    pitfall: "アイデアを出す段階では，よい悪いを判断しない。",
    sources: [{ ...SRC.mextCh1, page: "p.19" }],
  },
  {
    slug: "kj-method",
    term: "KJ法",
    reading: "ケージェーほう",
    en: "KJ method",
    meaning: "アイデアを1枚ずつカードに書き，似たものをまとめて見出しを付け，まとまりどうしの関係を図にして考えを整理する方法。",
    topics: ["S15"],
    example: "出し合った案を付せんに書いて模造紙に貼り，「時間」「場所」「人」などのまとまりに分けて線で結ぶ。",
    confusables: ["brainstorming", "pdca-cycle"],
    pitfall: "案を「出す」方法ではなく，出した案を「整理する」方法。",
    sources: [{ ...SRC.mextCh1, page: "p.19" }],
  },
];
