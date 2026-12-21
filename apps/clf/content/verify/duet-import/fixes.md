# Duet から取り込んだ CLF の問題の直し

## clf-0571（APN のパートナーの役割。正解 C。2026-12-21）

- 指摘（verify/clf-b38）：選択肢の「コンサルティングパートナー」「テクノロジーパートナー」は APN の古い区分の名前。
- 確かめたこと（2026-12-21）：
  - APN のページ（https://aws.amazon.com/partners/ 。前の https://aws.amazon.com/partners/paths/ はここへ転送される）では、APN のパートナーを「Software and Services Partners」と書き、「Independent Software Vendors (ISVs), Data Providers, and Consulting Partners」と並べている。
  - サービスのパートナーの段階のページ（https://aws.amazon.com/partners/services-tiers/ ）は「consulting, professional, managed, and value-added resale organizations」向けと書いている。
  - CLF-C02 の試験ガイド（分野4・タスク 4.3）は「Role of the AWS Partner Network, including independent software vendors and system integrators」「AWS Partners (for example, AWS Marketplace, independent software vendors, system integrators)」と書いている。
  - Partner Paths の仕組みは Partner Central の文書（partner-scorecard.html）に出てくるが、公開のページでは「Software Path」「Services Path」などの名前を確かめられなかった。そのため、パスの名前は問題に書かず、APN のページの呼び方と試験ガイドの例に合わせた。
- 直し：選択肢 A・C を「サービスパートナー（SI）」「ソフトウェアパートナー（ISV）」にした（A は（A）ソフトウェア・（B）サービスの逆の組み合わせ、C は（A）サービス・（B）ソフトウェアで正解のまま）。解説を今の呼び方と試験ガイドの ISV・SI で書き直し、「以前の APN ではコンサルティングパートナー・テクノロジーパートナーと呼んでいた」を一言だけ残した。用語に「ISV・SI」を足し、choiceNotes と表をそろえた。factCheck を上の3つの URL にした。status は draft のまま。
- 形式チェック：エラー0。警告「選択肢 B が47字」は前からあるもので、B は変えていない（正式な名前を2つ並べた選択肢）。

## Lambda のタイムアウトの上限の見直し（2026-12-21）

公式の文書（configuration-timeout.html・gettingstarted-limits.html）では、Lambda 関数のタイムアウトの上限は今は通常 1,800秒（30分）。CLF の body と key の「15分」「900秒」を探した。

- **clf-0487**（reviewed・正解 D）：**正解の選択肢 D が「Lambda の関数1回の実行時間には最大15分の上限があるため」**で、解説・choiceNotes・表も 15分。2時間の処理が Lambda に向かない、という答えは 30分でも変わらないが、正解の選択肢の文が古い数字に頼っているので、直さずに開発者の判断に回した。
- ほかの CLF の問題に、Lambda の上限を15分と書いた所はなかった。
