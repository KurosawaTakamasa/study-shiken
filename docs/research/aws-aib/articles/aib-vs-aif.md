---
slug: aib-vs-aif
title: AI Business Strategist と AI プラクティショナーの違い
seoTitle: AI Business Strategist と AI プラクティショナーの違い
description: AWS 認定 AI Business Strategist（AIB-C01）と AI プラクティショナー（AIF-C01）の違いを、問われる力・分野・問題数・受験料で比べます。どちらから受けるとよいかの考え方もまとめました。
published: 2026-12-03
updated: 2026-12-03
---

<!-- 下書き（2026-12-03）。事実は docs/research/aws-aib/official-facts.md と、末尾の出典で確かめたものだけ。 -->

AWS には、AI に関わる入門の認定が2つあります。AWS 認定 AI プラクティショナー（AIF-C01）と、2026年9月に始まった AWS 認定 AI Business Strategist（AIB-C01）です。名前が似ているので、「何が違うのか」「どちらから受けるとよいか」で迷う人も多いと思います。この記事では、AWS の公式の情報をもとに、2つの違いを整理します。

このサイトは AWS とは関係のない、非公式の学習サイトです。数字は 2026年12月3日に公式のページで確かめたものです。

## ひとことで言うと

- **AI プラクティショナー（AIF-C01）**：AI・機械学習・生成 AI の考え方と、**AWS の AI サービスの知識**を確かめる認定
- **AI Business Strategist（AIB-C01）**：AI に関わる**ビジネスの判断**を確かめる認定。AWS のサービスの知識そのものは問わない

AWS の認定のページと公式ブログでは、2つは両方とることができ、組み合わせると役に立つ、と説明されています。公式ブログには、AIF-C01 をすでに持つ人から「毎日の仕事には、別の確かめ方が要る」という声があったことが、AIB-C01 を作った理由の一つだと書かれています。

## 試験の基本の比べ

| 比べること | AI プラクティショナー（AIF-C01） | AI Business Strategist（AIB-C01） |
| --- | --- | --- |
| 区分 | 基礎（Foundational） | Business（新しい区分） |
| 問題数 | 65問（うち15問は採点されない） | ベータ試験は 85問（採点されない問題の数は書かれていない） |
| 時間 | 90分 | ベータ試験は 170分 |
| 合格点 | 換算スコア 700 以上 | 換算スコア 700 以上 |
| 問題の形式 | 択一・複数選択・並べ替え・内容一致 | 択一・複数選択 |
| 受験料 | 100 USD | ベータは 50 USD、標準版は 100 USD／15,000円 |
| 言語 | 日本語を含む多くの言語 | 英語・日本語（ベータの時点） |
| 状況 | 提供中 | ベータ試験の最中（2026年12月3日の時点） |

どちらも、分野ごとの足切りはなく、試験全体のスコアで合否が決まる「補整型」の採点です。

## 問われる力の違い

### 分野の比べ

AIF-C01 は5つ、AIB-C01 は4つの分野に分かれています。

| AI プラクティショナー（AIF-C01） | 配点 |
| --- | --- |
| AI と ML の基礎 | 20% |
| GenAI の基礎 | 24% |
| 基盤モデルの応用 | 28% |
| 責任ある AI に関するガイドライン | 14% |
| AI ソリューションのセキュリティ、コンプライアンス、ガバナンス | 14% |

| AI Business Strategist（AIB-C01） | 配点 |
| --- | --- |
| AI の基礎とリテラシー | 24% |
| AI 戦略とビジネス価値の創造 | 28% |
| AI ガバナンスと責任ある AI リーダーシップ | 24% |
| ビジネス準備状況、リーダーシップ、AI トランスフォーメーション | 24% |

AIF-C01 は、基盤モデルの使い方や AWS のサービスの選び方など、技術の中身に重みがあります。AIB-C01 は、AI の使い道の優先順位、価値の測り方、ガバナンスの体制、組織の変え方といった、経営やプロジェクトの判断に重みがあります。

### AWS のサービスの扱い

AIF-C01 の試験ガイドでは、Amazon EC2・Amazon S3・AWS Lambda・Amazon Bedrock・Amazon SageMaker AI などの主要なサービスや、IAM、料金の形に精通していることが「推奨される知識」として書かれています。

AIB-C01 の試験ガイドで対象になるのは、Amazon Bedrock・Amazon SageMaker AI・Amazon Quick・AWS CAF・料金とコストの道具などに限られ、どれも基本的な使い方や戦略のレベルです。EC2 や S3、IAM のポリシーの書き方などは対象外です。

### 重なるところ

AI・機械学習・生成 AI の違い、プロンプト、RAG とファインチューニング、責任ある AI の考え方は、どちらの試験にも出てきます。ただし問われ方が違います。AIF-C01 では「どの技術・サービスを使うか」、AIB-C01 では「その技術を使う判断がビジネスとして正しいか」に重みがあります。

## 向いている人

| こんな人 | 向いている認定 |
| --- | --- |
| エンジニアをめざしている、AWS の AI サービスを使う立場 | AIF-C01 |
| AI の仕組みをまず広く知りたい学生 | AIF-C01 |
| プロダクトマネージャー、事業部門の管理職、コンサルタント、営業・事業開発、マーケティング担当 | AIB-C01 |
| AI の取り組みを社内で進める・広げる立場 | AIB-C01 |

AIB-C01 の対象者は、認定のページで「技術チームと一緒に働くが、自分では AI を作らないビジネスの担当者」と説明されています。

## どちらから受けるとよいか

公式には「この順番で受ける」という決まりはありません。AIB-C01 の試験ガイドでは、ほかの AWS 認定は不要とされています。そのうえで、次のように考えるとよいでしょう。

- **AI の用語にまだなじみがない人**：AIF-C01 から始めると、AIB-C01 の分野1（AI の基礎とリテラシー）の多くを先に学べます。
- **AI のプロジェクトにすでに関わっている人**：AIB-C01 から受けても無理はありません。仕事の経験がそのまま場面の問題に生きます。
- **エンジニアの人**：AIF-C01 を先に。そのあと、企画や提案の力を示したくなったら AIB-C01 を足す、という順番が自然です。

AIB-C01 は 2026年12月3日の時点でベータ試験の最中で、ベータは1回だけ受けられ、不合格のときは標準版が出るまで受け直せません。すぐに受けるか、標準版を待つかも、あわせて考えておくとよいでしょう。

## AI プラクティショナーの練習もできます

スタディしけんでは、AI プラクティショナー（AIF-C01）の模擬試験と分野別の練習も、無料で公開しています。

- AWS 認定 AI プラクティショナーの演習：https://aif.study-shiken.com/

> CTA（コードに移すときに決める）：aif.study-shiken.com へのリンクのカード。「AI プラクティショナーの模擬試験（65問・90分）を解く」

## 出典（確かめた日：2026-12-03）

- AWS 認定 AI Business Strategist（認定のページ・日本語）：https://aws.amazon.com/jp/certification/certified-ai-business-strategist/
- AWS Certified AI Business Strategist (AIB-C01) 試験ガイド（日本語）：https://docs.aws.amazon.com/ja_jp/aws-certification/latest/ai-business-strategist-01/ai-business-strategist-01.html
- 同 対象のサービス・対象外のサービス（英語）：https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/aib-01-in-scope-services.html ／ https://docs.aws.amazon.com/aws-certification/latest/ai-business-strategist-01/aib-01-out-of-scope-services.html
- 試験前のポリシー（料金表・ベータ試験）：https://aws.amazon.com/jp/certification/policies/before-testing/
- AWS 公式ブログ「Introducing AWS Certified AI Business Strategist」（2026-09-01）：https://aws.amazon.com/blogs/training-and-certification/introducing-aws-certified-ai-business-strategist-built-for-the-people-who-scale-ai/
- AWS 認定 AI プラクティショナー（認定のページ・日本語）：https://aws.amazon.com/jp/certification/certified-ai-practitioner/
- AWS Certified AI Practitioner (AIF-C01) 試験ガイド（日本語）：https://docs.aws.amazon.com/ja_jp/aws-certification/latest/ai-practitioner-01/ai-practitioner-01.html
