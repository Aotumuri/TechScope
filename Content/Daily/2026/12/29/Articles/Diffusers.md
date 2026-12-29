---
id: diffusers-0-44-0
title: "Diffusers 0.44.0、パイプラインをHTTP公開するserveと量子化2方式を追加。認証なしのため信頼できる網内限定"
claimKinds:
  - analysis
---

## 何が起きたか

Hugging FaceはDiffusers 0.44.0を公開した [S12]。実験的な`diffusers serve`はパイプラインをHTTP公開し、タスク発見、生成投入、進捗ストリーミング、結果ダウンロード、リクエスト単位のLoRA受け付けができる [S12]。既定は127.0.0.1:8000で認証機能はないため、信頼できるネットワーク内での利用が明記されている [S12]。

量子化は、事前量子化チェックポイントを読むComfyと、ロード時に線形重みを3.5 bits/parameter目標へ圧縮するEntroPackの2方式が追加された [S12]。テンソル並列と文脈並列を1つのParallelConfigで併用でき、8 GPUで重み4分割と系列2分割のような構成が例示されている [S12]。Ideogram 4.6 dev対応も含まれる [S12]。

【TechScopeの考察】推論ライブラリがサービング基盤へ広がる動きだが、認証なしサーバーをそのまま公開しないことが利用条件の核心である。API仕様はalpha段階とされる [S12]。

## 出典

- [S12] Hugging Face「Diffusers 0.44.0」（GitHub公式リリース）。
