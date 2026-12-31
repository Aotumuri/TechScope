---
id: cisa-kev-eight-trellix-vcenter-papercut
title: "CISA、悪用確認済み8件をKEVに追加。Trellix HXとVMware vCenter、管理画面の更新が先決"
summary: "CISAがTrellix HX Console 3件、VMware vCenter 1件、PaperCut NG/MF 4件を悪用確認済みとしてKEVに追加した。いずれも管理用ソフトウェアで、公開された管理画面の更新と侵害痕跡の確認が急がれる。"
glossary:
  - term: KEV
    definition: "CISAが公表する、実際に悪用が確認された脆弱性の目録。"
  - term: SSRF
    definition: "サーバー側に意図しない内部向けリクエストを送らせる攻撃。"
claimKinds:
  - analysis
---

## 何が起きたか

CISAは、実際に悪用されている証拠に基づき、8件の脆弱性をKEV目録に追加したと発表した [S7]。内訳はTrellix HX Console 3件、Broadcom VMware vCenter 1件、PaperCut NG/MF 4件である [S7]。

{{table:kev-eight-dec31}}

Trellix HX Consoleでは、サーバー側リクエスト偽造（CVE-2026-13403）と、なりすましや別経路による認証バイパス2件（CVE-2026-107101、CVE-2026-107105）が挙げられた [S7]。VMware vCenterではOSコマンドインジェクション（CVE-2026-149566）が対象である [S7]。PaperCutは前号で伝えた侵害痕跡の続報に当たり、弱い認証（CVE-2026-94182）など4件が追加された [S7]。

CISAは、連邦機関に対してリスクに基づく更新を義務付ける指令BOD 26-04に言及し、公開資産で資産全体の制御を許すKEV脆弱性を最優先で直すよう求めている [S7]。指令の対象は連邦機関だが、CISAは全組織に同様の優先付けを勧めている [S7]。

【TechScopeの考察】8件すべてが、環境を管理する側のソフトウェアである点が重い。セキュリティ製品のコンソールや仮想化基盤の管理画面が乗っ取られれば、防御側の足場そのものが攻撃側に渡る。更新だけでなく、更新前に侵入されていなかったかの確認までが一組の作業になる。

## 限界・不確実性

- CVSS値と修正版の詳細はCISAアラート本文にはなく、各ベンダーのアドバイザリで確認する必要がある [S7]。
- ランサムウェアでの利用有無はアラートでは示されていない [S7]。
- 公表時刻は確認できず、日本時間の日付は推定である。

## 出典

- [S7] CISA「CISA Adds Eight Known Exploited Vulnerabilities to Catalog」。
