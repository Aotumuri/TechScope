---
id: cisa-kev-four-glpi-carel-validator
title: "CISA、GLPI・CAREL・Nu.Validatorの悪用確認済み4件をKEVに追加。古いGLPI欠陥も対象"
summary: "CISAが悪用の証拠に基づき、GLPI関連2件、CAREL boss、Nu.Validatorの計4件をKEVカタログに追加した。2020年のGLPI欠陥も含まれ、未更新環境の棚卸しが問われる。"
glossary:
  - term: KEV
    definition: "CISAのKnown Exploited Vulnerabilitiesカタログ。実際に悪用されている脆弱性の公式一覧。"
claimKinds:
  - analysis
---

## 何が起きたか

米CISAは、積極的な悪用の証拠に基づき、4件の脆弱性をKEVカタログに追加した [S7]。対象はTeclib GLPIのCVE-2020-15175、pluginsGLPI GenericObjectのCVE-2026-52728、CAREL boss supervisorsのCVE-2026-149358、Nu.ValidatorのCVE-2026-161211である [S7]。

{{table:kev-four}}

修正版は表のとおりで、GLPI 9.5.2、GenericObject 2.14.15、CAREL boss Service Pack 1.15.0、Nu.Validator 26.12.22とされる [S8]。

【TechScopeの考察】2020年のGLPI欠陥が今になってKEV入りした点が示すのは、古い欠陥でも公開環境に残っていれば攻撃対象になるということである。CISAは連邦機関以外にもKEVの優先対応を勧めている [S7]。冷蔵・空調制御やWeb検証基盤のように業務の脇に置かれた製品ほど、資産台帳から漏れていないか確認が要る。

## 限界・不確実性

- 各製品の修正版やCVSSは二次情報に基づくもので、適用前に各ベンダーアドバイザリで確認が必要である [S8]。
- 悪用の規模や被害組織の範囲はCISAアラートでは示されていない [S7]。

## 出典

- [S7] CISA「CISA Adds Four Known Exploited Vulnerabilities to Catalog」（2026年12月29日付、米国）。
- [S8] Toller「briefings 2026-12-30」（修正版・悪用状況の二次整理）。
