---
id: lobehub-2-3-12-hono-mcp
title: "LobeHub v2.3.12、Next.jsを外してHono配信へ。MCPエンドポイントはリダイレクトなしで移転"
summary: "LobeHub v2.3.12はアプリ配信をNext.jsからHonoサーバへ移し、MCPサーバを/mcpへ移転した。旧/api/v1/mcpはリダイレクトなしで削除され、起動時DBマイグレーションも走るため、セルフホスト運用者は更新前の確認が要る。"
glossary:
  - term: MCP
    definition: "Model Context Protocol。AIモデルと外部ツール・データを接続する規格。"
  - term: Hono
    definition: "軽量なWebフレームワーク。ここではアプリ配信サーバとして使われる。"
claimKinds:
  - analysis
---

## 何が起きたか

LobeHub v2.3.12が2026年12月26日に公開された [S15]。二次報道によれば公開は04時31分UTC（日本時間13時31分）である [S16]。
中心はアーキテクチャ変更で、アプリはNext.jsを除去してHonoサーバから配信される [S15]。MCPサーバは`/mcp`に移り、APIキーまたはOAuthで接続する [S15]。Go製OIDCサービスがスイッチ付きで入り、Web版パスキー、他Mac・iOS Simulator・Androidへのリモートビュー拡大も含まれる [S15]。

## TechScopeの考察

【TechScopeの考察】運用上の注意は互換性である。旧`/api/v1/mcp`はリダイレクトなしで削除されるため、既存のMCPクライアント設定は移転が必須になる [S16]。起動時にDBマイグレーション0250〜0261が自動実行され、特に最後の0261による部分インデックス構築は大きな環境で書き込みを止める可能性があるため、バックアップと事前確認が要る [S15] [S16]。Go OIDCは既定Dockerイメージに同梱されず、自動置換でもない [S16]。パッチ版の番号に反して、実質は移行作業を伴うリリースと扱うべきである。

## 限界・不確実性

- 旧エンドポイント削除など互換性影響の一部は二次報道に基づく [S16]。公式リリースノートで全項目を確認したわけではない。
- 性能面の改善数値は公表されておらず、Hono移行の効果は未測定である。

## 出典

- [S15] LobeHub「Release v2.3.12」（GitHub、2026年12月26日、公式リリースノート）。
- [S16] Idoras「LobeHub 2.3.12 Moves Its App to Hono and Its MCP Endpoint to /mcp」（2026年12月26日、二次報道）。
