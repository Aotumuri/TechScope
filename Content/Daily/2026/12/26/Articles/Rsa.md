---
id: rsa-authentication-manager-cve-2026-103052
title: "RSA Authentication Manager未認証RCE、CVE公開は12月26日。修正版への更新とWeb Tier全台適用を"
summary: "RSA Authentication ManagerのCT-KIPサービスにおける未認証リモートコード実行CVE-2026-103052のレコードが日本時間12月26日朝に公開された。修正は8.9 P4以降などで、primary・replica・全Web Tierへの適用が必要である。"
glossary:
  - term: CT-KIP
    definition: "トークンのシードを動的に配布するためのプロトコルとそのサービス。"
claimKinds:
  - analysis
---

## 要点

RSA Authentication ManagerのCT-KIPサービスに、同梱Apache Axis 1.x起因の未認証リモートコード実行の欠陥がある [S21]。CVE-2026-103052のレコード公開は2026年12月25日23時59分UTC（日本時間12月26日08時59分）と報じられており [S24]、公式アドバイザリの最終更新は2026年11月16日である [S21]。アドバイザリは関連するApache Axis 1.x側の欠陥CVE-2026-90436も併記している [S21] [S24]。影響は8.9〜8.9 P3、8.8〜8.8 P4、8.7〜8.7 SP2 P7および8.7未満で、修正は8.9 P4以降、8.8 P5、8.7 SP2 P8である [S21]。

## TechScopeの考察

【TechScopeの考察】適用範囲が要点で、primaryだけでなくreplicaと全Web Tierへのパッチ適用が必要である [S21]。即時更新できない場合の暫定策は、WAF／リバースプロキシでのCT-KIP検証か、全Web TierでのDynamic Seed Provisioning無効化である [S21]。関連するAxis側のCVE-2026-90436は2026年11月18日にCISAの悪用確認済み一覧（KEV）へ追加されたと報じられる一方、本CVE-2026-103052は同リストに載っておらず、RSAのアドバイザリにも悪用の報告はないとされる [S24]。認証基盤の欠陥であるため、CVE公開を契機に未適用環境がないか棚卸しすべきである。

## 出典

- [S21] RSA「RSA-2026-21: Critical Security Update for RSA Authentication Manager」（公式アドバイザリ、最終更新2026年11月16日）。
- [S24] ForeThreat「RSA Authentication Manager has a critical unauthenticated code execution flaw in its CT-KIP service (CVE-2026-103052)」（2026年12月25日21時12分EST、二次報道）。
