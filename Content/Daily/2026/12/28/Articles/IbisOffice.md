---
id: ibisoffice-0-8-13
title: "ibisOffice 0.8.13、AIアシスタントに全222ツールを解放。アクセシビリティ検査とPDF墨消しも追加"
summary: "無料OSSオフィススイートibisOffice 0.8.13が公開され、AIアシスタントからMCPと同一の全222ツール（従来は約20種）を使えるようになった。WCAG 2.1 AAを基準とするアクセシビリティチェック、PDF/UA-1書き出し、PDF墨消し、.eml閲覧も追加された。ライセンスはAGPL-3.0と商用のデュアルである。"
glossary:
  - term: MCP
    definition: "Model Context Protocol。AIモデルが外部ツールを呼ぶための標準プロトコル。"
  - term: PDF/UA-1
    definition: "読み上げソフトで使えるよう構造タグを埋め込む、アクセシブルPDFの国際規格。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

株式会社アイビスは2026年12月28日17時00分、ibisOffice 0.8.13をリリースした [S14]。デスクトップ版のファイルタブ、AIアシスタントの全222ツール対応、アクセシビリティチェックとタグ付きPDF（PDF/UA-1・PDF/A-2a）書き出し、PDF墨消し、.eml閲覧、WordPerfect 6.x読み取り（試験的）、MathType数式のOMML変換、OpenDocument互換強化が含まれる [S14]。対応はWindows 11以降、macOS 11以降（Apple Silicon）、Linux、Web版である [S14]。

{{table:ibisoffice-tools}}

【発表元の主張】「Microsoft Officeと同じ見た目」で表示・編集できるという主張は発表元のもので、独立検証は確認できていない [S14]。マクロ付き形式は開けるがマクロは実行しない [S14]。

【TechScopeの考察】地味だが実務価値が高いのは、公共調達要件に直結するアクセシビリティ検査とPDF墨消しである。一方、AIに222ツールの文書操作権限を全面開放する設計は、誤操作やプロンプトインジェクション時の影響範囲も広げる。ツール呼び出し上限設定が追加された点は、その緩和策として読める [S14]。

## 限界・不確実性

- Office互換性の独立評価は未確認である [S14]。
- WordPerfectやEPUBなど一部形式は試験的対応である [S14]。

## 出典

- [S14] 株式会社アイビス「無料OSSオフィススイートibisOffice 0.8.13をリリース」（2026年12月28日、公式発表）。
