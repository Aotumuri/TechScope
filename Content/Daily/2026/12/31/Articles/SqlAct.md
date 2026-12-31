---
id: sqlact-sql-action-space-web-agents
title: "SQLAct、Webエージェントの行動をSQL文だけにする。1,344タスクで成功率が最大5.2ポイント向上"
glossary:
  - term: 述語プッシュダウン
    definition: "絞り込み条件を早い段階で適用して無駄な処理を減らす最適化。"
claimKinds:
  - analysis
---

## 何が起きたか

Webサイトを仮想的な表としてモデル化し、エージェントの行動をSQL文だけにするSQLActがarXivに発表された [S18]。サイトごとにSQL操作とサイトのアクションを結ぶ表仕様をビルダーエージェントが一度だけ自動生成し、実行時はWeb SQLエンジンが述語プッシュダウンなどの最適化で実サイト上に実行する [S18]。

WebArenaとWebChoreArenaの全1,344タスク、5つのLLMで評価し、最強ベースライン比で成功率が最大で5.2ポイント高く、速度は2.5〜3倍、コストは最小で5分の1（いずれも条件により異なる）と報告されている [S18]。

【TechScopeの考察】多くのWebサイトの背後にデータベースがあるという観察を、行動空間の設計に直結させた点が新規性である。査読前プレプリントであり、実サイトでの安定性は今後の検証による。

## 出典

- [S18] Liu et al.「SQLAct: SQL as the Action Space for Web Agents」（arXiv:2612.47759）。
