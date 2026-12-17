# コンテンツ形式（v1）

正式な規則は `Schemas/V1/*.schema.json` と `Editorial/` にあります。このページはサイトがそれらをどう扱うかを説明します。

## 配置

```text
Content/Daily/2026/12/16/   Index.md  Metadata.json  Sources.json  Review.json
                            Articles/*.md  Charts/*.json  Tables/*.json  Assets/*
Content/Weekly/2026/W51/    同じ構成。Metadata.json に dailyRefs / missingDailyDates を追加
```

号ID: `daily-YYYY-MM-DD`、`weekly-YYYY-Www`（ISO週）。日時・期間は Asia/Tokyo で、期間は半開区間 `[start, endExclusive)` です。

## 項目の表示

| 項目                                      | 表示                                                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `Metadata.json` の `title`・`summary`     | 号の題名、カード文、RSSの題名・説明                                                                      |
| `periodStart` / `periodEndExclusive`      | 「対象期間（JST）」。最終日を含む形で表示                                                                |
| `publishedAt`（任意）/ `scheduledAt`      | 公開日時 / 公開目標。RSSの日付は `publishedAt`、なければ `scheduledAt`                                   |
| 記事 `id`                                 | 恒久URL `/articles/<id>/`（全号で一意）                                                                  |
| `titleJa`・`originalTitle`                | 見出しと検索索引（原題も検索可能）                                                                       |
| `category`・`importance`・`tags`          | バッジ、分野ページ、アーカイブの絞り込み                                                                 |
| `eventAt`・`announcedAt`・`datePrecision` | JST日時、「日付のみ」、「不明」（推測しない）。`firstReportedLate` は注記を追加                          |
| `sourceIds` と本文の `[S1]`               | 出典項目へのリンクと出典詳細                                                                             |
| `relatedArticleIds`                       | 「関連・続報」と逆方向のリンク                                                                           |
| `correctionRefs`                          | 記事冒頭の訂正表示（参照先の記事を列挙。理由と前後の要旨は `Editorial/Corrections.md` に従い本文に記載） |
| `chartRefs`・`tableRefs`                  | 本文後に列挙順で図表を表示                                                                               |

## Markdown

生HTML、MDX、スクリプトは拒否します。使えるリンクは `https://`、`#anchor`、`article:<id>`、`issue:<id>`。画像は `Assets/` のみ（`/assets/<号ID>/<ファイル>` で配信。スクリプト・イベント属性・外部参照を含むSVGはビルド失敗）。出典は主張の直後に `[S1]` と書きます。重要・注目記事は 概要 / 何が新しいか / 仕組み / 意義 / 限界・不確実性 / 出典、短報は 概要 / 重要性 / 出典 を使います。概要の段落がカードやメタ説明の要約になります。

## 図と表

図（`Charts/*.json`）は宣言的です: `type`（`bar|line|scatter`）、`x`、`y`（単位、任意の min/max）、任意の `seriesKey`、`rows` または `tableRef`（表から行を取るのでデータは重複しません）、`altText`、`conditions`、`valueOrigin`、`sourceIds`。欠測は `null` で、データ表では「欠測」と表示しグラフには描きません。すべての図は Vega-Lite の図、HTMLデータ表、CSVリンク（`/data/<号ID>/chart-<id>.csv`）を出力します。表（`Tables/*.json`）は意味的なHTMLで、任意の並べ替え（初期 `sort`）とCSV（`table-<id>.csv`）があります。

## フィクスチャ

`"fixture": true` は架空データです。`pnpm build:fixtures`（内容は `Tests/Fixtures`）だけが受け付け、通常のビルドは見つけると失敗します。フィクスチャのページにはバナーが表示され、サイト全体にもフィクスチャビルドのバナーが出ます。
