---
id: cisa-kev-mitel-acronis-10
title: "CISA、悪用確認済み脆弱性10件をKEVに追加。Mitel関連8件は修正版へ即時更新を"
summary: "CISAはMitel MiCollabとMiVB SVIの8件、Acronis Backupの2件をKnown Exploited Vulnerabilitiesに追加した。Mitelは10.3 HF1以降への更新を求める。Acronis 2件のうち詳細を確認できたのは1件のみで、修正版は未確認である。"
glossary:
  - term: KEV
    originalTerm: Known Exploited Vulnerabilities
    definition: "実際に悪用されている証拠がある脆弱性のCISAカタログ。連邦機関にはBOD 26-04に基づく優先対応が求められ、一般組織にも優先対応の目安になる。"
claimKinds:
  - analysis
---

## 何が起きたか

CISAは12月18日（米国）、悪用の証拠に基づき10件をKEVカタログに追加した [S13]。内訳はMitel MiCollab関連8件と、Acronis Backupの2件である [S13]。Mitel自身も8件の活発な悪用を確認したと述べている [S14]。

## 影響と対応

KEV掲載分のMitelで最も重いものはCVE-2026-146868で、認証済み攻撃者が任意ファイルアップロードからWebサーバ権限でコード実行できる。深刻度CVSS 3.1（10点満点）は9.9である [S14]。MiCollabは会議・音声系の製品である。未認証でも有効な会議IDを知ればコマンド注入できるCVE-2026-146888（9.0）など、会議・ボイスメール系コンポーネントに集中している [S14]。影響はMiCollab 10.3（10.3.0.18）以前とMiVB SVI R2.1.0.9-5以前で、修正はMiCollab 10.3 HF1（修正パッチ、10.3.0.105）以降、MiVB SVI R2.1.0.9-6以降である [S14]。硬化設定は信頼できないネットワークからの露出を減らすが、機能に影響すると明記されている [S14]。

Acronisの2件のうち、cPanelとWHM（サーバ管理パネル）向けBackupプラグインのものと確認できたのは、システムログ収集の不適切な認可によるローカル権限昇格（CVE-2026-152070）の1件のみである [S15]。もう1件（CVE-2026-152079）はAcronis Backupとしか確認できておらず、対象製品と修正版は未確認のため、利用者はアドバイザリ自体を確認する必要がある [S13] [S15]。アドバイザリ公開は12月17日である [S15]。

## TechScopeの考察

【TechScopeの考察】優先順位は明確で、外部公開されたMiCollabは更新が先である。注目すべきは、悪用確認8件以外にも未認証コマンド注入のCritical（CVSS 10.0が2件）が同じアドバイザリに並ぶ点で、KEV掲載分だけを塞ぐ発想では足りない [S14]。更新できない場合は硬化設定の機能影響と露出リスクを天秤にかけ、判断を記録すべきである。

## 限界・不確実性

- CISAページに連邦機関向け期限の具体的日付は取得範囲では示されていない [S13]。
- Acronisアドバイザリは題名とCVE番号の範囲しか読めておらず、修正版の詳細は確認できていない [S15]。
- 悪用の規模や被害組織は公表されていない [S14]。

## 出典

- [S13] CISA「CISA Adds 10 Known Exploited Vulnerabilities to Catalog」（2026年12月18日）。
- [S14] Mitel公式アドバイザリMISA-2026-0015（改訂3.0、2026年12月17日）。
- [S15] AcronisアドバイザリSEC-12765（2026年12月17日公開、部分閲覧）。
