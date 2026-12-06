/*
  ================================================================
  解説記事の出典（IPA の公式のページ）── 情報処理安全確保支援士試験
  ================================================================
  解説記事（src/app/articles/<名前>/page.tsx）の末尾に並べる出典を、ここにまとめています。
  記事ごとに URL を書くと、IPA がページを移したときに直し忘れるためです（AWS 認定のアプリの aws-sources.ts と同じ考え方）。

  ■ 出典にしてよいもの
    IPA の公式のページ（ipa.go.jp）と、法律の本文（e-Gov 法令検索。国が出している法令のデータベース）が基本です。
    分野ごとの記事（2026-12-06 に足した）では、技術のしくみの説明のために、その技術を決めた機関の一次資料も使います。
      ・RFC（インターネットの技術の標準の文書。rfc-editor.org）
      ・NIST（米国の国立標準技術研究所。暗号の標準 FIPS を出している）
      ・CRYPTREC（日本の電子政府の暗号の評価の事業）、デジタル庁（ISMAP の制度の所管）、NOTICE の公式サイト（総務省などの取組み）
    どれも「その技術・制度を決めた所が出している原本」なので、まとめ記事より確かだからです。
    まとめ記事や他社の問題集は出典にしません。
    下のページは、記事の担当が開いて、試験の時間・問題数・合格基準・新しい制度などを確かめたものです
    （docs/research/sc/official-facts.md と、docs/research/sc/articles/ の下書きの「出典」）。
    トップの「よくある質問」（src/lib/faq.ts）とも食い違わないようにします。

  ■ 確かめた日（checked）を1件ずつ持つ理由
    資料によって確かめた日が違う（2026-12-03 と 2026-12-05）ので、記事の末尾には、資料ごとに確かめた日を出します。
    1つの日付にまとめると、「その日に全部を確かめた」と読めてしまい、事実と違うためです。

  ■ 記事を足すとき
    記事の担当が書いた下書き（docs/research/sc/articles/<名前>.md）を記事にするときは、使う公式のページをここに1件ずつ足し、
    記事から SRC.<名前> で選びます。もう一度確かめたら、checked の日付を新しくします。
*/

import type { Source } from "@/components/article/ArticlePage";

/** 出典の一覧（記事から SRC.kubun のように選んで使う）。checked は確かめた日（"2026-12-05" の形） */
export const SRC = {
  // ── 試験の全体 ──
  kubun: {
    label: "情報処理安全確保支援士試験（IPA の試験区分のページ）",
    url: "https://www.ipa.go.jp/shiken/kubun/sc.html",
    checked: "2026-12-05",
  },
  kikan: {
    label: "令和8年度 応用情報技術者試験、高度試験及び情報処理安全確保支援士試験の申込受付期間及び試験実施期間（IPA）",
    url: "https://www.ipa.go.jp/shiken/2026/ap_koudo_sc_kikan.html",
    checked: "2026-12-05",
  },
  cbt: {
    label: "CBT 方式での実施について（IPA）",
    url: "https://www.ipa.go.jp/shiken/2026/ap_koudo_sc-cbt.html",
    checked: "2026-12-05",
  },
  youkou: {
    label: "試験要綱 Ver.5.6（IPA）",
    url: "https://www.ipa.go.jp/shiken/syllabus/rcu1hd00000141gq-att/youkou_ver5_6.pdf",
    checked: "2026-12-03",
  },
  syllabusList: {
    label: "試験要綱・シラバス（シラバス Ver.2.1・追補版 Ver.4.0 の一覧。IPA）",
    url: "https://www.ipa.go.jp/shiken/syllabus/gaiyou.html",
    checked: "2026-12-03",
  },
  pastQuestions: {
    label: "過去問題（平成31年度春期〜令和7年度秋期の午前Ⅱ の問題冊子と解答例。IPA）",
    url: "https://www.ipa.go.jp/shiken/mondai-kaiotu/index.html",
    checked: "2026-12-03",
  },
  disclosure: {
    label: "答案の開示請求について（IPA。2026-11-05）",
    url: "https://www.ipa.go.jp/news/2026/shiken_20261105.html",
    checked: "2026-12-03",
  },

  // ── 免除 ──
  menjoA1: {
    label: "科目A-1試験免除（IPA）",
    url: "https://www.ipa.go.jp/shiken/about/koudo_menjo.html",
    checked: "2026-12-05",
  },
  menjoA2: {
    label: "情報処理安全確保支援士試験 科目A-2試験免除制度（IPA）",
    url: "https://www.ipa.go.jp/shiken/about/menjo-sc.html",
    checked: "2026-12-05",
  },

  // ── 合格発表（受験者数・合格率） ──
  resultR06s: {
    label: "令和6年度春期の合格発表（IPA）",
    url: "https://www.ipa.go.jp/news/2024/shiken_20240704.html",
    checked: "2026-12-03",
  },
  resultR06a: {
    label: "令和6年度秋期の合格発表（IPA）",
    url: "https://www.ipa.go.jp/news/2024/shiken_20241226.html",
    checked: "2026-12-03",
  },
  resultR07s: {
    label: "令和7年度春期の合格発表（IPA）",
    url: "https://www.ipa.go.jp/news/2025/shiken_20250703.html",
    checked: "2026-12-03",
  },
  resultR07a: {
    label: "令和7年度秋期の合格発表（IPA）",
    url: "https://www.ipa.go.jp/news/2025/shiken_20251225.html",
    checked: "2026-12-05",
  },

  // ── 登録セキスペ（合格したあと） ──
  rissRegister: {
    label: "登録するには（IPA）",
    url: "https://www.ipa.go.jp/jinzai/riss/touroku/to-register.html",
    checked: "2026-12-05",
  },
  rissNewRequest: {
    label: "新規登録申請（IPA）",
    url: "https://www.ipa.go.jp/jinzai/riss/formlist/new-request.html",
    checked: "2026-12-05",
  },
  rissRights: {
    label: "登録セキスペの権利と義務（IPA）",
    url: "https://www.ipa.go.jp/jinzai/riss/touroku/rights-obligations.html",
    checked: "2026-12-05",
  },
  rissRenewal: {
    label: "登録更新について（IPA）",
    url: "https://www.ipa.go.jp/jinzai/riss/forriss/koushin.html",
    checked: "2026-12-05",
  },
  rissCount: {
    label: "情報処理安全確保支援士登録者について（2026年10月1日時点。IPA）",
    url: "https://www.ipa.go.jp/jinzai/riss/reports/data/20261001allriss.html",
    checked: "2026-12-05",
  },
  law: {
    label: "情報処理の促進に関する法律（e-Gov 法令検索）",
    url: "https://laws.e-gov.go.jp/law/345AC0000000090",
    checked: "2026-12-05",
  },

  // ── 2027年度からの新しい制度 ──
  newSystem: {
    label: "情報処理技術者試験及び情報処理安全確保支援士試験の見直しの検討状況について（IPA。公開 2026-03-31、最終更新 2026-04-28）",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2025/20260331.html",
    checked: "2026-12-05",
  },
  kaiteian: {
    label: "出題範囲等の改定案 Ver.1.0（IPA。PDF）",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2025/rcu1hd0000008574-att/shinshiken-hani-kaiteian.pdf",
    checked: "2026-12-03",
  },
  samplePage: {
    label: "新試験制度のサンプル問題について（IPA。公開 2026-06-22、最終更新 2026-10-30）",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2026/20260622.html",
    checked: "2026-12-05",
  },
  sampleB: {
    label: "情報処理安全確保支援士試験 科目B サンプル問題（IPA。PDF、2026-08-31）",
    url: "https://www.ipa.go.jp/shiken/syllabus/minaoshi/rcu1hd000001fnl8-att/sc_kamoku_b_sample.pdf",
    checked: "2026-12-03",
  },
  syllabusDraft: {
    label: "新試験制度のシラバス案について（IPA）",
    url: "https://www.ipa.go.jp/shiken/syllabus/henkou/2026/20260630.html",
    checked: "2026-12-03",
  },
  syllabusDraftPdf: {
    label: "情報処理安全確保支援士試験 シラバス案 Ver.0.1（IPA。PDF、2026-08-31）",
    url: "https://www.ipa.go.jp/shiken/syllabus/minaoshi/rcu1hd000001g5rk-att/syllabus_sc_ver0_1.pdf",
    checked: "2026-12-03",
  },

  // ── 分野ごとの記事（2026-12-06）：IPA の資料 ──
  securityAction: {
    label: "SECURITY ACTION セキュリティ対策自己宣言（IPA）",
    url: "https://www.ipa.go.jp/security/security-action/index.html",
    checked: "2026-12-06",
  },
  webSecurity: {
    label: "安全なウェブサイトの作り方 改訂第7版（IPA）",
    url: "https://www.ipa.go.jp/security/vuln/websecurity/about.html",
    checked: "2026-12-06",
  },

  // ── 分野ごとの記事（2026-12-06）：法律の本文 ──
  lawUnauthorizedAccess: {
    label: "不正アクセス行為の禁止等に関する法律（e-Gov 法令検索）",
    url: "https://laws.e-gov.go.jp/law/411AC0000000128",
    checked: "2026-12-06",
  },

  // ── 分野ごとの記事（2026-12-06）：技術・制度の一次資料（RFC・NIST・CRYPTREC・デジタル庁） ──
  cryptrecList: {
    label: "CRYPTREC 暗号リスト（電子政府推奨暗号リスト）（CRYPTREC）",
    url: "https://www.cryptrec.go.jp/list.html",
    checked: "2026-12-06",
  },
  fips203: {
    label: "FIPS 203 Module-Lattice-Based Key-Encapsulation Mechanism Standard（NIST。2024-08-13）",
    url: "https://csrc.nist.gov/pubs/fips/203/final",
    checked: "2026-12-06",
  },
  rfc6749: {
    label: "RFC 6749 The OAuth 2.0 Authorization Framework",
    url: "https://www.rfc-editor.org/rfc/rfc6749.html",
    checked: "2026-12-06",
  },
  rfc5280: {
    label: "RFC 5280 Internet X.509 Public Key Infrastructure Certificate and CRL Profile",
    url: "https://www.rfc-editor.org/rfc/rfc5280.html",
    checked: "2026-12-06",
  },
  rfc8446: {
    label: "RFC 8446 The Transport Layer Security (TLS) Protocol Version 1.3",
    url: "https://www.rfc-editor.org/rfc/rfc8446.html",
    checked: "2026-12-06",
  },
  rfc4033: {
    label: "RFC 4033 DNS Security Introduction and Requirements（DNSSEC）",
    url: "https://www.rfc-editor.org/rfc/rfc4033.html",
    checked: "2026-12-06",
  },
  rfc6409: {
    label: "RFC 6409 Message Submission for Mail（サブミッションポート）",
    url: "https://www.rfc-editor.org/rfc/rfc6409.html",
    checked: "2026-12-06",
  },
  rfc6797: {
    label: "RFC 6797 HTTP Strict Transport Security (HSTS)",
    url: "https://www.rfc-editor.org/rfc/rfc6797.html",
    checked: "2026-12-06",
  },
  rfc6265: {
    label: "RFC 6265 HTTP State Management Mechanism（Cookie）",
    url: "https://www.rfc-editor.org/rfc/rfc6265.html",
    checked: "2026-12-06",
  },
  rfc3227: {
    label: "RFC 3227 Guidelines for Evidence Collection and Archiving（証拠の収集の順序）",
    url: "https://www.rfc-editor.org/rfc/rfc3227.html",
    checked: "2026-12-06",
  },
  notice: {
    label: "NOTICE（総務省・NICT などの IoT 機器の調査と注意喚起の取組み）",
    url: "https://notice.go.jp/",
    checked: "2026-12-06",
  },
  ismapLiu: {
    label: "ISMAP-LIU 登録促進のための取組み（デジタル庁。ISMAP と ISMAP-LIU の説明）",
    url: "https://www.digital.go.jp/policies/security/ismap-liu",
    checked: "2026-12-06",
  },
} as const satisfies Record<string, Source>;
