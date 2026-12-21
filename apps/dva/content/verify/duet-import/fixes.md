# Duet から取り込んだ DVA の問題の直し（2026-12-21）

開発者の依頼で3問を直した記録。正解の記号は変えていない。

- 形式チェック（`npm run content:check -w @study-shiken/cert-content -- dva`）：エラー0。直した3問に警告なし
- AWS の仕様は 2026-12-21 に公式の文書で確かめた

## dva-0232（Parameter Store のアドバンスドパラメータ。正解 D。draft のまま）

- 指摘：正解 D だけに「料金がかかり，後から標準ティアに戻せない点に注意する」という補足が付いていて目立って長い（74字）。
- 直し：D を「パラメータをアドバンスドティアで作成し，最大 8 KB までの値として SecureString で保存する。」（55字）にし、補足は解説（explanation と expl の最初の段落）へ移した（「料金がかかり，一度アドバンスドにすると標準ティアに戻せない点に注意します（不要になったら削除して標準として作り直します）」）。A は「値の最大サイズを 8 KB に増やす」と足し（46字）、B は短くした（53字）。C（43字）はそのまま。choiceNotes の D と解説の表の見出しを合わせた。
- 確かめた：標準 4 KB・アドバンスド 8 KB、アドバンスドは有料、アドバンスドから標準へは変えられず削除して作り直す（parameter-store-advanced-parameters.html）。factCheck はそのまま。

## dva-0263（CloudWatch Logs のロググループの KMS 暗号化。正解 B。draft のまま）

- 指摘：問題文は「そのキーはこのロググループの暗号化にしか使えないようにする」ことを求めるが、正解 B にロググループに限る条件が書かれていない。
- 確かめた（encrypt-log-data-kms.html）：CloudWatch Logs は暗号化コンテキストのキー `kms:EncryptionContext:aws:logs:arn` にロググループの ARN を入れる。キーポリシーで `logs.<リージョン>.amazonaws.com` を許可し、`ArnEquals` の条件でこのキーを1つのロググループの ARN に限る例が公式にある。対称キーだけを使える。既定は AES-256 GCM。キーを無効にすると、そのキーで暗号化したログは読めない。
- 直し：
  - B を「対称KMSキーのキーポリシーでCloudWatch Logsに使用を許可し，kms:EncryptionContext:aws:logs:arn をこのロググループのARNに限る。」（90字）にした。
  - A は「KMSキーは使わず，IAMポリシーでこのロググループを読める担当者だけに限る」（65字。既定の暗号化のままでカスタマー管理キーの要件を満たさない）。
  - C は「非対称KMSキーを作成し，キーポリシーで kms:EncryptionContext:aws:logs:arn をこのロググループのARNに限って関連付ける」（79字。B と1点だけ違う誤り：非対称キーは使えない）。
  - D は「S3バケットへ定期的にエクスポートし，SSE-S3を有効にして，バケットポリシーで読み取りを担当者だけに限る」（70字。ロググループ自体の暗号化にならず、SSE-S3 はカスタマー管理キーでもない）。
  - explanation・expl の最初の段落・ポイント・choiceNotes・解説の表を合わせた。

## dva-0261（Bedrock のモデル呼び出しログとガードレールのマスク。正解 B。reviewed のまま）

- 指摘：答えの決め手（モデル呼び出しログに、ガードレールでマスクする前の入力が残るか）を、検証の担当が公式の文書で確かめられなかった。
- 確かめた：公式の文書に正解どおりの記述があった。
  - guardrails-sensitive-filters.html の注記：PII のマスクはモデルへの入力とモデルの応答にだけ適用され、モデル呼び出しログには適用されない。CloudWatch Logs の `input` フィールドは、ガードレールの介入にかかわらず常に元の変更されていないリクエストを含む。ログの機密情報を守るには CloudWatch Logs のデータ保護を使う。ガードレールのトレースの `match` フィールドも元の PII の値を含む（解説の表どおり）。
  - guardrails-components.html の注記：ブロックされた内容は、モデル呼び出しログに平文で残る（選択肢 A の choiceNotes どおり）。
  - model-invocation-logging.html：呼び出しログはリクエスト・応答の全体を記録する。既定は無効（前提の知識どおり）。
  - mask-sensitive-log-data.html：ロググループ（またはアカウント全体）のデータ保護ポリシーで、取り込むログの機密データをマスクできる。
- 直し：正解どおりだったので、factCheck の sources に model-invocation-logging.html と mask-sensitive-log-data.html を足しただけ（status・問題・解説は変えていない）。
