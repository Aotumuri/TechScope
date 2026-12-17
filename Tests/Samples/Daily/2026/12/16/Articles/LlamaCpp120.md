---
id: sample-llama-cpp-v1-2-0
title: 【改善サンプル】llama.cpp v1.2.0
fixture: true
summary: llama.cpp v1.2.0では、MoEモデルのキャッシュ改修と、常駐運用しやすいサービスモードが加わった。API変更や非推奨化も含まれるため、更新前にリリースノートの確認が必要。
glossary:
  - term: MoE
    originalTerm: mixture of experts
    definition: 入力ごとに、複数の専門家サブネットワークのうち一部だけを使うモデルの構造。
  - term: プリフィル
    originalTerm: prefill
    definition: 入力された文章をまとめて処理し、生成の準備をする段階。
  - term: デコード
    originalTerm: decode
    definition: 準備ができた後に、トークンを1つずつ生成していく段階。
---

> これは公開済みの初号を基にした改善サンプルです。新しい事実は加えていません。

## 重要性

llama.cpp v1.2.0が公開され、MoEキャッシュの改修、llama-serverのサービスモード、ggml v1.3.0への更新が含まれる [S6]。公開日は二次情報でも確認できる [S11]。

小さいubatchではMoEのエキスパート参照と充填をグラフ内で行い、プリフィル用スクラッチ領域をデコード時のキャッシュに再利用するなど、メモリ帯域と容量が制約になるローカル推論の実務に効く変更が多い [S6]。サービスモードは`.sock`制御エンドポイントと`llama service`コマンドにより、常駐サーバーの監督をしやすくする [S6]。

clef-2、Cohere Transcribe 2.0、NVIDIA Nemotron 3.5 Decision 8Bなど、新しいモデルアーキテクチャへの対応も追加された [S6]。API変更や非推奨化も含まれるため、更新時はリリースノートの確認が必要である [S6]。性能への影響は今回読んだ出典では確認していない。

## 出典

- [S6] ggml-org公式GitHubリリース。概要と主要変更箇所を読んだ。
- [S11] 公開日の確認に使った二次情報。
