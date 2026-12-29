---
id: cisa-kev-movabletype-sonicwall-rocket
title: "CISA、Movable Type・SonicWall・Rocketの悪用確認済み3件をKEVに追加。悪用確認で対応優先度が上がる"
summary: "CISAが悪用の証拠に基づき、Movable Typeのコードインジェクション、SonicWall SMA1000の認証バイパス、Rocket Terminal Emulatorの認証欠如をKEVカタログに追加した。Movable Typeの修正版は既出で、今回の新規性は悪用確認に基づくKEV追加である。"
glossary:
  - term: KEV
    definition: "CISAのKnown Exploited Vulnerabilitiesカタログ。実際に悪用されている脆弱性の公式一覧。"
claimKinds:
  - analysis
---

## 何が起きたか

米CISAは、積極的な悪用の証拠に基づき、3件の脆弱性をKEVカタログに追加した [S3]。対象はSix Apart Movable TypeのコードインジェクションCVE-2026-139968、SonicWall SMA1000の認証バイパスCVE-2026-152654、Rocket Software Rocket Terminal Emulatorの認証欠如CVE-2026-155261である [S3]。

{{table:kev-three}}

【TechScopeの考察】3件とも修正版自体は今回が初出ではない。Movable Typeについては、Six Apartが12月22日に修正版9.3.3、9.0.13、8.8.9等を提供し、12月24日にCVE-2026-139968への攻撃観測を追記していた [S4]。影響はEOLを含むMovable Type 5.1以降すべてに及び、緩和策はData API無効化とmt.cgi、mt-data-api.cgiへのアクセス制限である [S4]。国内利用が多い製品だけに、KEV追加は「様子見」から「期限付き対応」へ優先度を引き上げる合図と読むべきである。CISAは連邦機関以外にもKEVの優先対応を勧めている [S3]。

## 限界・不確実性

- ベンダーごとの悪用表現の強さは異なる。CISAの認定と各社の公表範囲を混同しないこと。
- SonicWallとRocketの修正版詳細は本記事の出典範囲では確認しておらず、各ベンダーアドバイザリで確認が必要である。
- 独立した悪用規模の推計は確認できていない。

## 出典

- [S3] CISA「CISA Adds Three Known Exploited Vulnerabilities to Catalog」（2026年12月28日付、米国）。
- [S4] シックス・アパート「Movable Type 9.3.3 / 9.0.13 / 8.8.9等の提供を開始」（公式、2026年12月22日、12月24日追記）。
