# 検証の照合：pyj-b03

- 問題：10 問／一致：10 問／reviewed にしてよい：9 問／要確認：1 問

| ID | 正解 | 解いた答え | 結果 | 理由 |
| --- | --- | --- | --- | --- |
| pyj-0026 | B | B | 合格 | - |
| pyj-0027 | D | D | 合格 | - |
| pyj-0028 | A | A | 合格 | - |
| pyj-0029 | C | C | 合格 | - |
| pyj-0030 | A | A | 合格 | - |
| pyj-0031 | D | D | 合格 | - |
| pyj-0032 | B | B | 合格 | - |
| pyj-0033 | C | C | 合格 | - |
| pyj-0034 | C | C | 合格 | - |
| pyj-0035 | A | A | 要確認 | 指摘：D（uv python pin が requires-python を書きかえない）は、公式の文書では「.python-version を作る」とあるだけで、「pyproject.toml を書きかえない」とは明記されていない（https://docs.astral.sh/uv/concepts/python-versions/）。誤りと判断するのは妥当だが、解説では .python-version を書くことを根拠にするとよい。 |
