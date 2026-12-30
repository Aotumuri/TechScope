---
id: qwen-code-0-35-swarm
title: "Qwen Code 0.35.0、複数セッションを束ねるSwarmを実験機能として追加。既定は無効"
claimKinds:
  - analysis
---

## 何が起きたか

Qwen Code 0.35.0が公開された [S14]。daemon中心のマルチセッション「Swarm」オーケストレーションとWeb ShellのライブSwarmパネルが追加されたが、既定無効の実験設定配下であり、daemon再起動なしに有効化できる [S14]。Managed Agentセッションには、実行中のモデルストリームに割り込んで待機中メッセージをターン途中で届ける「Send now」が入った [S14]。

学習済みSKILL.mdドラフトのワークスペース導入は監査可能でロールバックでき、daemonログの読み取り専用ビューアも追加された [S14]。公式は既知の破壊的変更はないとしている [S14]。

【TechScopeの考察】新モデルではなくハーネス側のリリースであり、複数エージェントの制御と可観測性が競争軸になっている。Swarmは実験的機能であり、安定版として扱うべきではない。

## 出典

- [S14] QwenLM「qwen-code releases」（公式GitHubリリース）。
- [S21] Darbit「Qwen Code 0.35.0 Swarm」（リリース時刻の二次記録）。
