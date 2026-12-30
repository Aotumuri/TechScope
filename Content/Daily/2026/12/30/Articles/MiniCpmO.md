---
id: minicpm-o-5-5-open-weights
title: "MiniCPM-o 5.5、35B-A3B全二重オムニモーダルモデルの重みをApache-2.0で公開。API発表は12月23日"
summary: "OpenBMBなどが35B総パラメータ・約3Bアクティブの全二重オムニモーダルモデルMiniCPM-o 5.5の重みと導入ガイドを公開した。コードと重みはApache-2.0で、M4 iPadでのローカル推論も主張する。"
glossary:
  - term: 全二重
    definition: "相手の発話や映像を受け取りながら、同時に発話・推論・ツール呼び出しを進める方式。"
  - term: MoE
    definition: "入力ごとに一部の専門家ネットワークだけを使う方式。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

OpenBMB、ModelBest、THUNLPはMiniCPM-o 5.5のモデル重みと導入ガイドを公開した [S3]。API版自体は2026年12月23日に発表済みであり、今回の新規性は重みの公開である [S3]。構成は35B総パラメータ、約3BアクティブのMoEで、ライブ映像と音声を処理しながら発話、推論、ツール呼び出しを同時に行う [S3]。

{{table:minicpm-o-specs}}

【発表元の主張】Omni-StreamingEvalで76.6、FDB v1.5で86.4、FDB v3で60.0を記録し、比較対象の数値も挙げられているが、比較対象側の値がどの指標に対応するかはREADME本文では明示されていないため、本記事では順位付けしない [S3]。M4 iPad上ではメモリ使用量を42.4GiBから7.58GiBへ82%削減し、P95判断レイテンシを2.28秒から0.88秒へ短縮したと主張する [S3]。Huawei Ascend、Intel、AMDなどへの対応と、vLLM、SGLang-Omni、llama.cpp系での動作も案内されている [S3]。

【TechScopeの考察】商用利用可能なApache-2.0で実際にダウンロードできる点が、APIのみの発表との決定的な違いである [S3]。一方でベンチマークは発表元報告であり、指標の定義や試行条件を評価元で確認できない数値を他モデルと順位付けすべきではない。

## 限界・不確実性

- 独立した再現評価は取得時点では確認できていない。数値は公式READMEの報告値である [S3]。
- ホスト型APIの価格は公式READMEの範囲では確認できない [S3]。
- 公開時刻は二次記録に基づき [S19]、公式READMEは日付のみを記載する [S3]。

## 出典

- [S3] OpenBMB「OpenBMB/MiniCPM-o」（公式GitHub、重み公開・評価・ライセンス）。
- [S19] GPU Journal「OpenBMB MiniCPM-o 5.5 open weights」（公開時刻の二次記録）。
