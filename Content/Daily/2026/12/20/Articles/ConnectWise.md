---
id: connectwise-r1soft-cve
title: "遅報: ConnectWise R1Soft、認証なしでBackup Managerになりすまし可能。緊急更新と1167番ポート制限を"
summary: "ConnectWiseはR1SoftとContinuity Backupの認証脆弱性CVE-2026-155756を公表した。予測可能な乱数シードにより、未認証の遠隔攻撃者が信頼されたBackup Managerになりすましてコマンド実行できる。CVSSは9.8である。"
claimKinds:
  - analysis
---

## 何が起きたか

ConnectWiseは12月18日、R1Soft Server BackupとContinuity Backupの重大な認証脆弱性を公表した [S14]。対象期間前のため遅報として扱う。CVE-2026-155756は予測可能な乱数シードの問題で、CVSS 3.1は9.8である [S14]。

影響を受けるのはLinuxエージェント6.18.8.275未満、Windowsエージェント6.18.8.274未満である [S14]。まずManagerを6.18.8.275へ上げ、次に各エージェントを更新する。Continuity BackupはConnectWise側が配布するため利用者対応は不要とされる [S14]。公開露出している場合は、TCP 1167番への入力を信頼できる管理ネットワークだけに制限する緩和策が示された [S14]。

## TechScopeの考察

バックアップエージェントは強い権限で動くため、なりすましはそのまま侵害範囲の拡大につながる。悪用状況は公表されていないが、優先度は最上位とされており、緊急変更として扱うのが妥当である [S14]。

## 出典

- [S14] ConnectWise公式セキュリティ速報「R1Soft and Continuity Backup 6.18.8 Security fix」（2026年12月18日）。
