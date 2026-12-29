---
id: anthropic-umber-finch-disclosure
title: "Anthropic、Claude Desktop端末点検の公式開示を拡充。対象は個人アカウントの10%未満、コードは必要以上に広かったと認める"
claimKinds:
  - vendor-claim
  - independent-verification
  - analysis
---

## 何が起きたか

Anthropicは2026年12月29日に更新したHelp Center記事で、Claude Desktopの不正防止端末点検テストが12月15〜27日に実施され、対象はFree、Pro、Max、Ultraアカウントの10%未満だったと説明したと報じられた [S13]。Team、Enterprise、API、ターミナルのClaude Codeでは実施されなかったと主張している [S13]。テストは全ユーザーで停止され、収集データは削除中、無効化コードはアプリ更新で除去される [S13]。

{{diagram:umber-timeline}}

【独立評価】外部開発者の解析では、暗号化モジュールUmber Finchをオフライン実行すると153回のネイティブシステム照会と136項目の報告が組み立てられた [S13]。ただし解析者自身が、これはコードが問い合わせ可能な範囲であり、実クライアントが送信した内容そのものではないと注意している [S13]。実セッション1件の捕捉では26件のチェックが要求されていた [S13]。

【発表元の主張】Anthropicは、チャットや文書、入力内容は読んでいないとし、意図は限定的な収集だったがコードはテスト要件より広く、収集しなかったデータへもアクセス可能だったと認めた [S13]。

【TechScopeの考察】争点は不正防止そのものではなく、事前告知なしに能力の広い点検コードを配布し、外部解析後に説明した順序にある。「可能だった範囲」と「実際に送信した範囲」は分けて評価すべきである。

## 出典

- [S13] FreshSynapse「Anthropic Removes Claude Desktop 'Umber Finch' Device Check…」（2026年12月29日、公式開示と独立解析の整理）。
