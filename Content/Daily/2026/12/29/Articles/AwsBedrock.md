---
id: aws-bedrock-managed-agents-openai
title: "AWS、OpenAI CodexハーネスをBedrockで管理実行するプレビューを解説。推論はAWS、ツール実行は顧客環境"
summary: "AWSがAmazon Bedrock Managed Agents for OpenAIのプレビューを解説した。OpenAI Codexのエージェントループとセッション状態はBedrock側で管理し、コマンドやローカルツールは顧客管理環境のexec-serverで実行する分離構成である。"
glossary:
  - term: ハーネス
    definition: "モデルの周囲でツール呼び出し、文脈管理、再試行などを担う実行基盤。"
  - term: SigV4
    definition: "AWS APIリクエストに署名する認証方式。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

AWSは、OpenAIモデルを使う状態保持型エージェントを構築・実行できるAmazon Bedrock Managed Agents for OpenAI（BMA）のプレビューを解説した [S8]。推論とセッション状態はBedrockに置き、ツール実行は顧客が管理する計算環境に置く分離が特徴である [S8]。

【発表元の主張】BMAはCodexハーネスを管理型で実行し、エージェントループ、セッション状態、文脈圧縮、サブエージェント調整、ツール連携を担う [S8]。実行環境はなし、セルフホスト、AgentCoreランタイムの3択で、ローカル実行時は顧客環境内のexec-serverが外向き接続でBMAにつながるため、入向きポートは不要とされる [S8]。認証はIAMとSigV4で、IAMユーザーとrootユーザーは拒否され、CloudTrailへの記録も可能である [S8]。

【TechScopeの考察】エージェント基盤の競争は、モデルそのものよりもループ・状態・監査の置き場所に移っている。推論をクラウド、実行を顧客環境に分ける構成は、データ境界を保ちながら運用負荷を下げる選択肢になる。ただしプレビュー段階であり、遅延やタスクあたり費用の実測値は公表されていない。

## 限界・不確実性

- プレビュー自体は以前から存在し、今回は詳細解説が新規点である。新規launchと読むべきではない。
- 対応リージョンと信頼性の実測値は本記事の出典範囲では確認できていない。プレビュー期間中はBMA自体の追加料金はなく、モデル推論と利用リソース分のみ課金とされる [S8]。
- 独立したハンズオン評価は確認できていない。

## 出典

- [S8] AWS「Introducing Amazon Bedrock Managed Agents for OpenAI (preview)」（公式ブログ）。
