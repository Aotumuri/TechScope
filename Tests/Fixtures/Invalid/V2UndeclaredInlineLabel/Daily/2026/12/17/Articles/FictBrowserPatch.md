---
id: fx-20261217-fict-patch
title: 【架空】ブラウザの脆弱性 FICT-2026-0002 が修正された
fixture: true
summary: 架空のブラウザに脆弱性が見つかり、勧告の約 4 時間後に修正版 120 が公開された。更新できない場合の回避策も示されている。
claimKinds:
  - vendor-claim
  - analysis
---

> この記事は架空のテスト用データです。

## 発表元の主張

【発表元の主張】勧告は、特定の条件で外部ページのスクリプトが想定外の権限で動くと述べる [S4]。修正は Fictional Browser 120 に含まれる [S5]。経過を時系列で示す。

{{diagram:fx-patch-timeline}}

## TechScopeの考察

【TechScopeの考察】更新が最も確実な対策である。更新できない環境では、勧告が示す設定の制限が回避策になる。考え方を理解するための架空の設定例を次に示す（実際の設定項目ではない）。

{{diagram:fx-patch-example}}

【独立評価】第三者による確認は見つかっていない。

## 限界・不確実性

修正版リリースノートは一部しか読めておらず（read-partial）、影響を受ける全ての版は確認できていない [S5]。悪用が実際に起きているかは勧告に記載がない [S4]。

## 出典

- [S4] Fictional Browser Advisory FICT-2026-0002, Summary and Timeline。
- [S5] Fictional Browser 120 Release Notes, Security fixes。
