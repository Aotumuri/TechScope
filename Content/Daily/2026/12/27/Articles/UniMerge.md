---
id: uni-merge-qwen4-10in1
title: "inclusionAI、専門家モデル10件を再訓練なしで統合したUni-Merge-Qwen4を公開。AIMEは10点低下"
summary: "inclusionAIがQwen4-35B-A3B基盤の専門家モデル10件を再訓練なしで統合したUni-Merge-Qwen4-35B-A3B-General-10in1をApache-2.0で公開した。自己評価では19ベンチマーク平均が+2.51ポイント改善したが、AIME-2025は10ポイント低下しており、改善指標だけを見るのは危険である。"
glossary:
  - term: モデルマージ
    definition: "複数のモデルの重みを組み合わせて一つのモデルを作る手法。再訓練なしで専門家の能力を取り込むことを狙う。"
  - term: LoRA
    definition: "元の重みを固定し、小さな追加行列だけを学習させる軽量な適応手法。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

inclusionAIは2026年12月27日10時32分（日本時間）に、Uni-Merge-Qwen4-35B-A3B-General-10in1をHugging Faceへ公開した [S10]。Qwen4-35B-A3Bを基盤とするApache-2.0の専門家モデル10件（完全なBF16チェックポイント3件、LoRA／surgical adapter 7件）を、CalibFlowにより再訓練なしで1つのSparse-MoE BF16チェックポイントへ統合したもので、ライセンスはApache License 2.0である [S9]。BF16重みは105.9GiB、公式GGUFの推奨Q4_K_Mは41.10GiBで、Per-Layer Embedding参照表をCPU RAMへ逃がすことで24GB GPUまたはApple Silicon Macで動かせると主張している [S9]。ただし必要なCPU RAM量や速度は公表されておらず、この主張は未確認である。

【発表元の主張】自己評価では19件の主要ベンチマーク平均が基盤モデルの75.13%から77.64%へ+2.51ポイント改善し、SecEvalは60.6から78.0、C-Evalは59.8から76.1へ上がったとされる [S9]。

{{table:unimerge-scores}}

## TechScopeの考察

【TechScopeの考察】全指標が改善したわけではない。二次出典がモデルカードの全表から指摘したところでは、AIME-2025は77.50から67.50へ10.00ポイント低下し、GPQA-DiamondとOR-Benchも低下している [S10]。見出し表が改善項目中心である非対称性に注意が要る。再訓練なしマージの具体例としては興味深いが、数学推論を重視する用途では基盤モデルより悪化している可能性があり、用途別の確認なしに置き換えるべきではない。

## 限界・不確実性

- ベンチマークは発表元の自己評価で、独立再現は確認できていない [S9] [S10]。
- 公開時刻は二次出典が記録したリポジトリ作成時刻に基づく [S10]。
- 量子化版の劣化幅も発表元測定である [S9]。

## 出典

- [S9] inclusionAI「Uni-Merge-Qwen4-35B-A3B-General-10in1」（Hugging Faceモデルカード、一次出典）。
- [S10] AI Gem Scout「inclusionAI Adds a Qwen4-35B-A3B Checkpoint to Uni-Merge」（2026年12月27日、二次報道。公開時刻と低下指標）。
