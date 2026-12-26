---
id: solace-event-broker-cve-2026-146900
title: "Solace Event Broker、未認証で再起動させられるヒープオーバーフローのCVEが公開"
summary: "Solace Event BrokerのWeb transport解析におけるヒープベースバッファオーバーフローCVE-2026-146900のレコードが12月26日に公開された。修正版は11月24日に出ており、回避策は全ノードでweb transportを無効化することである。"
glossary:
  - term: ヒープオーバーフロー
    definition: "確保したメモリ領域の外へ書き込み、プログラムの異常終了や乗っ取りにつながりうる欠陥。"
claimKinds:
  - analysis
---

## 要点

Solace Event Brokerのweb transport（HTTP/WebSocket）メッセージ解析で、長さ計算の整数アンダーフローからヒープベースバッファオーバーフローが起き、未認証の遠隔攻撃者がブローカ再起動（DoS）を起こせる [S22]。CVE-2026-146900のレコードは2026年12月26日に公開され、レコードの最終更新は同日02時44分UTC（日本時間11時44分）と記録されている [S25]。公式アドバイザリの最終更新は12月14日、修正版10.8.1.638／10.25.0.435／10.26.0.9280／10.26.11.15216は11月24日に公開済みである [S22]。影響はソフトウェアブローカ、アプライアンス、Solace Cloudに及ぶ [S22]。

## TechScopeの考察

【TechScopeの考察】回避策は全ノードでweb transportを無効化することだが、JavaScript APIとWeb Messaging APIの接続も止まる [S22]。自己管理型Enterpriseでは既定で無効とされるため、まず自環境で有効かどうかを確認したい [S22]。authentikやRSAと同様、修正済みでもCVE公開が後から来る事例であり、CVEフィードだけに頼る棚卸しの限界を示す。確認時点では悪用は知られておらず、CISAの悪用確認済み一覧にも載っていないと記録されている [S25]。

## 出典

- [S22] Solace「CVE-2026-146900 – Web Transport Heap Buffer Overflow (Length Calculation)」（公式アドバイザリ、最終更新2026年12月14日）。
- [S25] CVE Ledger「CVE-2026-146900」（公開日・最終更新・悪用状況の記録、二次集約）。
