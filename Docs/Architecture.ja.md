# アーキテクチャ

TechScope は Markdown と JSON から生成する静的サイト（Astro + Vue アイランド + TypeScript）です。調査・編集・審査・メール送信はこのリポジトリのCIの外で行い、GitHub Actions は検証・ビルド・デプロイだけを担当します。

## 全体像

```mermaid
flowchart TD
  A[公開された一次情報] --> B[Muse: 号ごとに1回の調査]
  B --> C[非公開の作業ディレクトリと草稿]
  C --> D[独立した審査サブエージェント]
  D --> E{編集・機械検証に合格?}
  E -- いいえ --> F[修正または保留。非公開の失敗記録]
  E -- はい --> G[直列化された発行処理: 1コミット1push]
  G --> H[GitHub Actions: 検証・ビルド・Pagefind]
  H --> I[GitHub Pages /TechScope/]
  I --> J[RSS]
  I --> K[外部の通知実行環境]
```

## ビルドパイプライン

```mermaid
flowchart LR
  Content[(Content/ または Tests/Fixtures)] --> Loader[Scripts/Lib/ContentLoader.ts]
  Loader --> Site[src/Lib/Site.ts: サイトモデルとフィクスチャ防止]
  Site --> Pages[src/pages: Astro ルート]
  Pages --> MD[src/Lib/Markdown.ts: markdown-it, 生HTML無効]
  Pages --> Chart[src/Lib/Chart.ts: Chart JSON から Vega-Lite 仕様]
  Pages --> Dist[dist/ 静的HTML + RSS + CSV]
  Dist --> PF[pagefind --site dist]
  PF --> Final[dist/pagefind 検索索引]
```

- 内容のルート: `TECHSCOPE_CONTENT_DIR`（既定 `Content`）。`build:fixtures` は `TECHSCOPE_CONTENT_DIR=Tests/Fixtures`、`TECHSCOPE_BUILD_FIXTURES=1` を設定し、`dist-fixtures/` に出力します。`build:samples` は `Tests/Samples` を同様に `dist-samples/` へ出力します。
- フィクスチャ防止（`BuildSite`）: `TECHSCOPE_BUILD_FIXTURES=1` なしで `fixture: true` の号があればビルドを中断します。架空データは本番に入りません。フィクスチャビルドはフィクスチャのみ受け付けます。コンテンツのルートが空でも空状態のサイトをビルドできます（`pnpm build:empty`）。コンテンツにはスキーマ版が2つあります: 検証・読み込みは `Metadata.json` の `schemaVersion` で切り替えます（1 = 初号、2 = ダイアグラム・要約・用語集・本文中の図・`corrections[]`・3役割の審査）。サイトは `corrections[]` から訂正の逆リンクをビルド時に計算します（`Scripts/Lib/Corrections.ts`）。
- ベースパスとオリジン: `SITE_BASE`（既定 `/TechScope/`）、`SITE_URL`（既定 `https://aotumuri.github.io`）。すべてのURLは `src/Lib/Paths.ts` を通ります。
- UI言語: `SITE_LOCALE`（`ja` 既定、`en`）。辞書は `src/I18n`。

## モジュール構成

```mermaid
classDiagram
  class Site {
    +issues SiteIssue[]
    +articleById Map
    +fixtureBuild boolean
  }
  class SiteIssue { +id +edition +path +articles +sources +charts +tables }
  class SiteArticle { +meta +body +path }
  class Markdown { +RenderMarkdown() +ExtractSectionSummary() }
  class Chart { +BuildVegaLiteSpec() +BuildVegaConfig() +ResolveChartRows() }
  class Feed { +RenderFeed() }
  Site --> SiteIssue
  SiteIssue --> SiteArticle
  SiteArticle ..> Markdown
  SiteIssue ..> Chart
  Site ..> Feed
```

| 領域           | ファイル                                                                                                                                                                                                                                                                            |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ルート         | `src/pages/`（ホーム、`daily/`、`weekly/`、`articles/<id>/`、`categories/<c>/`、`search/`、`feeds/`、各 `rss.xml`、`sitemap.xml`、`data/<号>/*.csv`、`assets/<号>/*`、`404`）                                                                                                       |
| コンポーネント | `src/Components/*.astro`（静的）、Vueアイランド: `ChartView`、`SortableTable`、`ArchiveFilter`、`SearchApp`。図: `DiagramFigure`、`DiagramGraph`（SVG）、`DiagramBeforeAfter`、`DiagramTimeline`、`DiagramStatCards`。配置は `src/Lib/DiagramLayout.ts` と `src/Lib/ArticleBody.ts` |
| ライブラリ     | `src/Lib/`（Site, Markdown, Chart, Csv, Feed, Paths, DateFormat, IssueDisplay, Assets）                                                                                                                                                                                             |
| i18n           | `src/I18n/Ja.ts`、`En.ts`、`Index.ts`                                                                                                                                                                                                                                               |
| スタイル       | `src/Styles/Global.css`（トークン、ライト/ダーク、320px〜）                                                                                                                                                                                                                         |

## 主な設計判断

- 恒久URL: 号は `daily/YYYY-MM-DD/`・`weekly/YYYY-Www/`、記事は `articles/<記事ID>/`。
- Markdown: markdown-it の生HTMLを無効化し、共有の `FindMarkdownProblems` もビルド時に実行します。`article:<id>`・`issue:<id>` はサイトモデルで解決し（未解決はビルド失敗）、`Assets/x` は `assets/<号>/x` に、`[S1]` は同ページの出典項目へのリンクになります。
- 図: 宣言的な Chart JSON から、コード内の許可された構成だけで Vega-Lite 仕様を生成します（データは埋め込み、フィールド名は検証、URL・式なし）。Vueアイランドは `vega-embed` を遅延読み込み（`client:visible`）し、ホバー/タップのツールチップとCSS変数によるテーマ適用を行い、SVGは支援技術には代替テキストを優先して隠します。実際のHTMLデータ表とCSVリンクは常に出力します。
- 表: 意味的なHTML。Vueアイランドは水和後に並べ替えボタンを足すだけです。
- 検索: `astro build` 後に Pagefind が `dist/` を索引化します（記事・号ページに `data-pagefind-body`、フィルタ `type`・`category`・`edition`）。ブラウザは検索語に必要な索引断片だけを取得し、全記事JSONはありません。日本語の分割は npm パッケージ同梱の Pagefind extended によります。
- 日時: オフセット付きISO 8601で保持し、訪問者のタイムゾーンに関わらず Asia/Tokyo で表示します。期間は半開区間で、表示では最終日を含む形にします。
- RSS: GUID は不変の号ID（`isPermaLink="false"`）、リンクは絶対URL、日付は `publishedAt`、なければ公開目標時刻。
- アクセシビリティ: スキップリンク、ランドマーク、フォーカス表示、`prefers-color-scheme` と切替、日本語システムフォント、JavaScript なしでも本文が読めること。

## テスト

単体テスト（`Tests/Unit`、Vitest）がライブラリを、E2E（`Tests/E2E`、Playwright）が `Tests/E2E/StaticServer.ts` で `/TechScope/` 配下に配信したフィクスチャ版・空版を検証します（PC 1280px、375px、320px。キーボード、検索、図、日時、RSS、リンク巡回、JavaScript無効、axe-core）。

## 既知の制限

- `astro check` は TypeScript 7 に未対応のため、`pnpm typecheck` は `tsc --noEmit`（TypeScriptファイルのみ）です。`.astro`・`.vue` はビルドとE2Eで検証します。
- 記事内のMermaid静的SVG化とKaTeXは未実装です。
- アーカイブページは号単位のデータをフィルタ用アイランドに渡します。大規模化したら年単位に分割します。
