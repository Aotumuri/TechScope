---
id: weekly-open-flash-loop
title: "オープン側の設計競争: 1M文脈のFlash群と、層を繰り返すLoopモデル"
summary: "Ling-3.3-flash、Kimi K3.2 Flash、Dory2.0、LLM-jp-4.2が同週に並んだ。低価格・長文脈のFlash化と、パラメータを増やさず実効深度を増やすLoop構造が2つの軸である。"
glossary:
  - term: MoE
    definition: "入力ごとに一部の専門家ネットワークだけを活性化するモデル構造。Mixture of Expertsの略。"
  - term: オープンウェイト
    definition: "モデルの重みが公開され、条件付きで利用できる形態。ライセンスは様々である。"
  - term: 文脈長
    definition: "モデルが一度に扱える入力の長さ。1Mは約100万トークン。"
  - term: 活性化パラメータ
    definition: "MoEで1トークン処理時に実際に使うパラメータ数。総数より小さい。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

オープン側では4件が並んだ。Ant GroupのLing-3.3-flashは総560B・活性25B、1Mトークン文脈でMITライセンス公開された [S12]。Moonshot AIのKimi K3.2 Flashは1M文脈で入力100万トークン当たり0.30ドルの予定価格で、Kimiの製品群では提供が始まったが、APIと重みは発表時点で未提供である [S13]。NVIDIAのDory2.0 4Bは共有ブロックを1〜4回繰り返すLoop構造で、重みを公開した [S14]。国立情報学研究所のLLM-jp-4.2-8b-thinkingは約86億パラメータで、強化学習を事後学習に導入した [S15]。

{{table:open-flash-loop-compare}}

{{chart:dory-loop-average}}

## 発表元の主張

【発表元の主張】Ling-3.3-flashはArtificial Analysis Intelligence Index v5.1.1で41、前世代の30から11ポイント上昇したとAnt Groupは述べる [S12]。ただしこれはプレスリリース経由の提示であり、独立機関の同条件再測定までは確認できていない。128K〜256K入力のコード生成では、同一ハードウェア・同一遅延制約で最大スループットが前世代の2.75倍と主張する [S12]。

【発表元の主張】Dory2.0は1ループから4ループで13ベンチマーク平均が43.3から58.6へ上がり、出力トークンは44%減ったとNVIDIAは報告する [S14]。全モデルをNVIDIAが同一ハーネスで測定した結果であり、独立再現ではない [S14]。LLM-jp-4.2の総合スコア67.14（前世代55.45）もLLMC自身の評価である [S15]。

## TechScopeの考察

【TechScopeの考察】2つの軸が見える。1つはFlash化で、1M文脈と低価格を両立させ、難しいタスクは上位モデルに残す分業である。Kimiが自ら「難しいタスクではK3.1 Proが強い」と明記する点が正直でよい [S13]。もう1つはLoop構造で、パラメータ数を増やさず推論時の計算量を調整できる。Dory2.0の「2ループで解けたタスク当たり費用が下がる」という試算は、精度だけでなく費用で推論量を選ぶ時代の物差しである [S14]。ただしライセンスはLingのMIT、Dory2.0のOpenMDW-1.1、LLM-jp-4.2のApache-2.0から、Kimiの未提示まで幅があり、「オープンウェイト＝自由に商用利用可能」ではない。560B規模はMITでも自己ホストの負担が大きい [S12]。

## 限界・不確実性

- Dory2.0は12月22日、LLM-jp-4.2は12月25日の公開として扱う [S14] [S15]。LLM-jp-4.2は研究開発モデルで本番直接利用は想定されていない [S15]。
- Kimi K3.2 Flashの価格は予定価格であり、実請求やレート制限は未確認である [S13]。
- 各社のベンチマークは条件が異なり、順位付けはしない。

## 出典

- [S12] Ant Group発表（Business Wire掲載、2026年12月26日）。
- [S13] Moonshot AI公式「Kimi K3.2 Flash Tech Blog」（2026年12月22日）。
- [S14] NVIDIA Research「Dory2.0 4B: A Looped Language Model That Teaches Itself」（2026年12月22日）。
- [S15] 国立情報学研究所LLMC「大規模言語モデルLLM-jp-4.2シリーズの8Bモデルを公開」（2026年12月25日）。
