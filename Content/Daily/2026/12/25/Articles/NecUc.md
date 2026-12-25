---
id: nec-uc-suite-cve-2026-113346
title: "NEC UNIVERGE SV9100 UC Suite、未認証で情報取得・任意プログラム実行の可能性"
summary: "NECがUNIVERGE SV9100 UC Suiteの脆弱性CVE-2026-113346を公表した。未認証の第三者がサーバ情報へアクセスし、任意プログラムを実行できる可能性がある。影響はUC Services v7.7.3以前で導入したContact CenterとInControlで、修正版の提供状況は公式ページで確認できなかった。"
glossary:
  - term: UC Suite
    definition: "企業電話システムに付随する統合コミュニケーション機能群。"
claimKinds:
  - analysis
---

## 要点

NECは2026年12月25日付でアドバイザリNV26-007を公表し、UNIVERGE SV9100 UC Suiteに脆弱性CVE-2026-113346があることを明らかにした [S17]。未認証の第三者がサーバ上の情報へ無断でアクセスしたり、任意のプログラムを実行したりできる可能性がある [S17]。影響を受けるのは、UC Services v7.7.3以前のセットアップで導入されたContact CenterとInControlである [S17]。発見者はArian Eidizadehとクレジットされている [S17]。

## TechScopeの考察

【TechScopeの考察】企業電話・UC基盤はネットワーク境界近くに置かれがちであり、未認証で任意プログラム実行に至る欠陥は優先度が高い。公式ページのSolution欄は本記事の確認時点で本文を取得できず、修正版の提供開始有無は確認できていない。そのため、修正版が確認できるまではUC Suiteサーバへのネットワークアクセス制限を先行させるのが妥当である。悪用の確認やKEV掲載は確認できていない。

## 出典

- [S17] NEC「Vulnerability in UNIVERGE SV9100 UC Suite」NV26-007（2026年12月25日初版）。
