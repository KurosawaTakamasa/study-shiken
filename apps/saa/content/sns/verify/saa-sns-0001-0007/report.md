# 検証の照合：saa-sns-0001〜0007（2026-12-06）

正解ファイルは照合のスクリプトだけに読ませ，一致・不一致だけを出した（スキル kamokub-cert-question-verify の考え方）。

| ID | 照合 | 自信 | 指摘 |
| --- | --- | --- | --- |
| saa-sns-0001 | 一致 | high | 練習問題 saa-0021 とサービスの組み合わせ（SCP＝EC2・S3，IAM＝DynamoDB）が同じ → 照合のあと，SCP＝EC2・Lambda，IAM＝Lambda・SQS に変えた（正解の記号は A のまま，解説も合わせて直した） |
| saa-sns-0002 | 一致 | high | なし |
| saa-sns-0003 | 一致 | high | なし |
| saa-sns-0004 | 一致 | high | なし |
| saa-sns-0005 | 一致 | high | 同じ試験の配信問題 saa-sns-0016 と論点（Lambda の同時実行数＝件数×処理時間）が重なる（開発者の判断） |
| saa-sns-0006 | 一致 | high | 同じ試験の配信問題 saa-sns-0017 と論点（S3 のプレフィックスへの分散）が重なる（開発者の判断） |
| saa-sns-0007 | 一致 | high | なし |

事実の確認（公式の文書，2026-12-06）：
- SQS の maxReceiveCount：https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html
- S3 のプレフィックスあたり 3,500 PUT/秒：https://docs.aws.amazon.com/AmazonS3/latest/userguide/optimizing-performance.html
- S3 Standard-IA の最低保存期間30日・最低課金サイズ 128 KB：https://docs.aws.amazon.com/AmazonS3/latest/userguide/storage-class-intro.html

status はすべて draft のまま（reviewed・approved は開発者の承認のあと）。
