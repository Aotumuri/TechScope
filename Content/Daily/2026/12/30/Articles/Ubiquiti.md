---
id: ubiquiti-unifi-os-bulletin-075
title: "Ubiquiti UniFi OSに10件の脆弱性、Critical 3件。修正版6.1.13などへ更新を"
summary: "UbiquitiがUniFi OSの脆弱性10件を公表し、うち3件がCriticalとされた。対象機器は6.1.13、Express 7は5.2.18、UniFi OS Serverは6.0.27以降への更新が案内されている。"
claimKinds:
  - analysis
---

## 何が起きたか

Ubiquitiは2026年12月30日、UniFi OSの脆弱性10件（CVE-2026-162355〜162364）をSecurity Advisory Bulletin 075で公表したと報じられた [S11]。Criticalは3件で、うち2件はネットワーク到達と低権限で機密情報を取得し、外部ディレクトリのアカウントを不正変更できるものでCVSS 3.1で9.6、もう1件は条件次第で認証を回避できるセッション分離の欠陥で9.0とされる [S11]。

{{table:ubiquiti-fixes}}

【TechScopeの考察】ネットワークの境界に置かれる機器で認証回避とアカウント改変が重なるため、悪用報告がない段階でも更新を先送りする理由は薄い。更新後はユーザーアカウントとディレクトリ設定に不正な変更がないか確認すべきである [S11]。

## 限界・不確実性

- 公式Bulletin本文は取得時点で直接読み込めなかったため、本記事はBulletin内容を整理した二次報道に基づく [S11]。
- 悪用報告はなく、2026年12月29日付のKEVカタログにも掲載されていないと報じられている [S11]。

## 出典

- [S11] ForeThreat「Ubiquiti fixes ten UniFi OS flaws in Security Advisory Bulletin 075」（2026年12月30日）。
