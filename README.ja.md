# TechScope

TechScope は、技術・情報科学の日刊・週刊ニュースを、検証可能な出典とともに日本語で公開する非商用の静的サイトです。全文検索、アクセシブルなデータ表付きの図、RSS を備え、記事は Markdown と JSON、ビルドは Astro と Vue、公開先は `https://aotumuri.github.io/TechScope/`（GitHub Pages）です。UIは日本語が初期表示です（英語辞書あり）。公開リポジトリには編集済みの号だけを置き、調査・審査・メール送信はCIの外で行います。English: [README.md](README.md)。

## セットアップ（`git clone` から）

Node.js 22 と pnpm 10 が必要です。

```bash
git clone https://github.com/Aotumuri/TechScope.git
cd TechScope
Scripts/Bootstrap.sh          # .githooks（commit-msg）を有効化し pnpm install --frozen-lockfile を実行
pnpm build:fixtures           # 架空デモサイトを dist-fixtures/ に出力
pnpm build:samples            # 改善サンプル（Tests/Samples）を dist-samples/ に出力。`pnpm serve:samples`（ポート4333）で配信
pnpm build:empty              # 空状態のサイト（Tests/EmptyContent）を dist-empty/ に出力（E2E用）
pnpm serve:fixtures           # http://127.0.0.1:4331/TechScope/
```

`Content/` には発行済みの号が入っています（初号は `daily-2026-12-16`、スキーマ v1）。`pnpm build` はこれから実サイトをビルドします。新しい号はスキーマ v2（`Schemas/V2/`: 要点の要約、用語集、本文中の図・ダイアグラム、3役割の審査、`corrections[]`）で作ります。架空データは `Tests/Fixtures` にだけあり、`build:fixtures` でのみビルドされます。空状態のサイト（E2E用）は `pnpm build:empty` で作ります。

## 2回目以降の実行

```bash
pnpm install --frozen-lockfile   # 依存関係が変わったときだけ
pnpm dev                         # 開発サーバー（デモ表示は TECHSCOPE_CONTENT_DIR=Tests/Fixtures TECHSCOPE_BUILD_FIXTURES=1 pnpm dev）
pnpm build:fixtures && pnpm serve:fixtures
```

## 主なコマンド

| コマンド                             | 用途                                                 |
| ------------------------------------ | ---------------------------------------------------- |
| `pnpm typecheck`                     | `tsc --noEmit`                                       |
| `pnpm test`                          | 単体テスト（Vitest）                                 |
| `pnpm validate`                      | `Content/`・`Tests/Fixtures`・`Tests/Samples` の検証 |
| `pnpm build`                         | 実コンテンツのビルド後 `pagefind --site dist`        |
| `pnpm build:fixtures`                | 架空フィクスチャを `dist-fixtures/` にビルド         |
| `pnpm serve` / `pnpm serve:fixtures` | GitHub Pages と同様に `/TechScope/` 配下で配信       |
| `pnpm test:e2e`                      | Playwright E2E（両サイトをビルド。Chromium が必要）  |
| `pnpm publish:issue`                 | 審査済みの号を発行（1号1コミット）                   |
| `pnpm format`                        | Prettier                                             |

環境変数: `TECHSCOPE_CONTENT_DIR`（既定 `Content`）、`SITE_BASE`（既定 `/TechScope/`）、`SITE_URL`、`SITE_LOCALE`（`ja`/`en`）、`SITE_OUT_DIR`。

## ドキュメント

[アーキテクチャ](Docs/Architecture.ja.md)、[コンテンツ形式](Docs/ContentFormat.ja.md)、[運用](Docs/Operations.ja.md)。エージェントは [AGENTS.md](AGENTS.md) から始めてください。
