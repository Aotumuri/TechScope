# コンテンツ形式（v1 / v2）

正式な規則は `Schemas/V1/*.schema.json`、`Schemas/V2/*.schema.json` と `Editorial/` にあります。このページはサイトとツールがそれらをどう扱うかを説明します。`Metadata.json` の `schemaVersion`（1または2）が号全体のスキーマ集合を決め、号内のすべてのJSONが同じ値を持ちます。v1は最初に発行された号の形式で、そのまま有効です。新しい号はv2を使います。以下の「v2」付きの項目はv1にはありません。

## 規則リビジョン（v2）

`Metadata.json` の任意の整数 `rulesRevision`（1 または 2。省略時は 1）。以下で「rev 2」とある項目と検査は `rulesRevision >= 2` のときだけ必須です。リビジョン導入前に発行された号は項目を持たず、そのまま検証を通ります。新しい号は `rulesRevision: 2` を設定します。

| 項目（rev 2 = リビジョン2で必須）                                         | 意味と検査                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Metadata.json` `finalCheckedAt`（rev 2）                                 | 対象期間の終了後に行った最後の出典再確認。オフセット付き日時で、`periodEndExclusive` 以後・`preparedAt` 以前（指定があれば常に検査）。                                                                                                            |
| 記事 `timeBasis` `{kind, note?}`（主要・注目は rev 2）                    | `eventAt` をどう確定したか: `official-api`、`page-metadata`、`timestamped-publication`、`secondary-report`、`date-only-inference`、`unknown`。後ろ2つでは `datePrecision` は `date` か `unknown`、`note` は空でないこと（指定があれば常に検査）。 |
| 本文中のラベル `【発表元の主張】` `【独立評価】` `【TechScopeの考察】`    | 段落または箇条書き項目の先頭。`vendor-claim`・`independent-verification`・`analysis` に対応（コード内は無視）。宣言していない種別のラベルは rev 2 でエラー。                                                                                      |
| `Review.json` `reviewRoles[].minorCount`・`minorOmittedCount`（rev 2）    | `minorCount` = 掲載した軽微な指摘の数 + `minorOmittedCount`（`minorCount` があれば常に検査）。省略分の詳細は非公開の運営記録に残す。                                                                                                              |
| 改善点の `reasonNotAddressed`（`addressed` が false のとき rev 2 で必須） | 修正しない理由（日本語または英語、10文字以上）。                                                                                                                                                                                                  |
| `reviewRoles[reader].comprehensionChecks[]`（rev 2）                      | 主要記事ごとに `{target, whatIsNew, differenceFromBefore, uses}`（読者審査者自身の言葉、各400文字まで）。`target` はその号の記事。                                                                                                                |
| `Review.json` `privateRecordNote`（任意）                                 | 存在する非公開記録（候補・採否記録、省略した軽微な指摘）を言葉で説明する。パスやURLは書かない。                                                                                                                                                   |

## 配置

```text
Content/Daily/2026/12/17/   Index.md  Metadata.json  Sources.json  Review.json
                            Articles/*.md  Charts/*.json  Tables/*.json  Diagrams/*.json (v2)  Assets/*
Content/Weekly/2026/W51/    同じ構成。Metadata.json に dailyRefs / missingDailyDates を追加
```

号ID: `daily-YYYY-MM-DD`、`weekly-YYYY-Www`（ISO週）。日時・期間は Asia/Tokyo で、期間は半開区間 `[start, endExclusive)` です。

## 項目の表示

| 項目                                        | 表示                                                                                              |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `Metadata.json` の `title`・`summary`       | 号の題名、カード文、RSSの題名・説明                                                               |
| `periodStart` / `periodEndExclusive`        | 「対象期間（JST）」。最終日を含む形で表示                                                         |
| `publishedAt`（任意）/ `scheduledAt`        | 公開日時 / 公開目標。RSSの日付は `publishedAt`、なければ `scheduledAt`                            |
| 記事 `id`                                   | 恒久URL `/articles/<id>/`（全号で一意）                                                           |
| `titleJa`・`originalTitle`                  | 見出しと検索索引（原題も検索可能）                                                                |
| `category`・`importance`・`tags`            | バッジ、分野ページ、アーカイブの絞り込み                                                          |
| `eventAt`・`announcedAt`・`datePrecision`   | JST日時、「日付のみ」、「不明」（推測しない）。`firstReportedLate` は注記を追加                   |
| `sourceIds` と本文の `[S1]`                 | 出典項目へのリンクと出典詳細                                                                      |
| `relatedArticleIds`                         | 「関連・続報」と逆方向のリンク                                                                    |
| `correctionRefs`                            | 記事冒頭の訂正表示（重大な誤り。理由と前後の要旨は本文に記載）                                    |
| `chartRefs`・`tableRefs`                    | v1: 本文後に列挙順で表示。v2: ディレクティブの位置に表示し、残りは本文後                          |
| フロントマターの `summary`（v2）            | 記事冒頭の要点、カード文、メタ説明（v1は `概要` の段落を使用）                                    |
| フロントマターの `audienceNote`・`glossary` | 想定読者の注記、初出用語の説明（v2、任意）                                                        |
| フロントマターの `claimKinds`（v2）         | 発表元の主張・独立した検証・TechScopeの考察のどれを分けて書くか。各種別に専用の見出しが必要       |
| `diagramRefs`・`Diagrams/*.json`（v2）      | 宣言的なダイアグラム。本文中または本文後に表示。illustrative と conceptual は `nature` を明示表示 |
| `Metadata.json` の `corrections[]`（v2）    | サイトがビルド時に逆リンクを計算し、過去記事のページに注記を表示。過去の号のファイルは変更しない  |
| `Review.json` の `reviewRoles[]` など（v2） | 審査の詳細。日本語ページでは `summaryJa`・`findingJa`・`suggestionJa`・`nameJa`・`noteJa` を表示  |

## 記事ページの構成

順序: タイトル、訂正・補足（後の号から導出）、要点（`summary`。v2 のみ。v1 は 概要 節から始まる）、ページ内目次（広い画面では固定表示、スマートフォンでは折りたたみ）、図を指示行の位置に挿入した本文、配置されなかった図、用語、出典一覧、関連記事、前後の記事、最後に折りたたまれた「管理情報・審査詳細」（公開時刻、ID、出典の取得時刻、編集規則の版、最終確認時刻、記事ごとの日時の根拠、審査の役割ごとの軽微な指摘の件数（公開記録と非公開記録）、対応しなかった指摘の理由を含む改善点、読者の理解確認、非公開の運営記録の注記。日本語ページでは `*Ja` フィールド。古い号にない項目は表示しません）。用語集の語は初出で定義へのリンクになります（JavaScript 不要）。JavaScript が使える場合は、語にマウスを重ねる・キーボードでフォーカスする（タッチ端末ではタップする）と、語の上に定義がふわっと現れるツールチップも出ます（`GlossaryTooltip.astro`。`role="tooltip"`、Esc で閉じる、ポインタをツールチップ上へ移しても消えない、上に余白がなければ下へ反転、画面内に収める、`prefers-reduced-motion` では動きなし。内容は用語集から読むため重複しません）。段落や箇条書きの先頭の本文中ラベルは、主張の節の見出しと同じ記号・枠線のバッジとして描かれます（文字は残ります）。主張の節（`## 発表元の主張` など）にはラベル付きバッジ、枠線の種類、記号が付きます。フローチャートと構成図は `src/Lib/DiagramLayout.ts` が静的 SVG として描画し、幅が本文列を超える左右方向の図は縦に並べ替え、構成図でノードを横切る辺は外側へ回し、辺のラベルは折り返してノードを避けて置き、すべての図に文章版を付けます（双方向の辺は両端に矢印を付けて描き、文章版では「A ⇄ B」と読みます）。`partOf` を持つ数値カードは、含む側のカードの中に入れ子で表示し、「うち」という関係を文字でも示します。説明用・概念図には目立つ注記、実測・報告値には小さなバッジを表示します。

## Markdown

生HTML、MDX、スクリプトは拒否します。使えるリンクは `https://`、`#anchor`、`article:<id>`、`issue:<id>`。画像は `Assets/` のみ（`/assets/<号ID>/<ファイル>` で配信。スクリプト・イベント属性・外部参照を含むSVGはビルド失敗）。出典は主張の直後に `[S1]` と書きます。

本文中のラベル（v2）: 段落または箇条書き項目の先頭に、`【発表元の主張】`・`【独立評価】`・`【TechScopeの考察】` のいずれかを正確にこの表記で置けます（上記の主張種別に対応。`Scripts/Lib/MarkdownCheck.ts` の `ExtractClaimLabels` が抽出）。宣言した主張種別は、その見出しまたは同じ種別のラベルが1つ以上あれば満たされます。`rulesRevision >= 2` では、`claimKinds` で宣言していない種別のラベルはエラーです。

必須の見出し: v1の重要・注目記事は 概要 / 何が新しいか / 仕組み / 意義 / 限界・不確実性 / 出典、短報は 概要 / 重要性 / 出典。v2は全記事に `## 出典`、重要・注目記事に `## 限界・不確実性` だけを求め、それ以外の構成は自由です（`Editorial/Daily.md` に従う）。宣言した主張種別には見出しが必要です: `## 発表元の主張`（vendor-claim）、`## 独立した検証・反証`（independent-verification）、`## TechScopeの考察`（analysis）。重要記事は `analysis` を宣言します。

### 本文中の図の配置ディレクティブ（v2）

図は本文中に、それだけを書いた1行で配置します（前後の空白は無視）。

```text
{{chart:ID}}
{{table:ID}}
{{diagram:ID}}
```

`ID` は図のid（小文字・数字・ハイフン）です。`pnpm validate` が検査する規則:

- IDは同じ号の同じ種類の図（`Charts/`・`Tables/`・`Diagrams/`）に解決でき、その記事の `chartRefs`・`tableRefs`・`diagramRefs` に載っていること。
- refsに載っていて本文に置いていない図は許可。サイトが本文の後ろに表示します。
- 同じ図を1記事に2回置かない。
- 未知のディレクティブ名（`{{video:x}}`）、不正な書式（`{{chart: x}}`、大文字のID）、他の文字と同じ行にある（リストや引用の中を含む）ディレクティブはエラー。
- コードフェンスやインラインコード内のディレクティブは単なる文字として無視します。
- v1のコンテンツではディレクティブを使いません。

## 図と表

図（`Charts/*.json`）は宣言的です: `type`（`bar|line|scatter`）、`x`、`y`（単位、任意の min/max）、任意の `seriesKey`、`rows` または `tableRef`（表から行を取るのでデータは重複しません）、`altText`、`conditions`、`valueOrigin`、`sourceIds`。v2は任意の `nature`（`measured|reported|illustrative`）を追加します。欠測は `null` で、データ表では「欠測」と表示しグラフには描きません。すべての図は Vega-Lite の図、HTMLデータ表、CSVリンク（`/data/<号ID>/chart-<id>.csv`）を出力します。表（`Tables/*.json`）は意味的なHTMLで、任意の並べ替え（初期 `sort`）とCSV（`table-<id>.csv`）があります。v2は任意の `nature` と、列の任意の `format`（`plain|code|badge|check`。`check` は真偽値列、`code`・`badge` は文字列列）を追加します。illustrative の図表は説明用に作った架空のデータで、そのように表示します。

## ダイアグラム（v2）

`Diagrams/*.json`（`Schemas/V2/Diagram.schema.json`）。共通項目: `schemaVersion: 2`、`id`、任意の `fixture`、`type`、`title`、`description`、`altText`（すべて必須）、`nature`（必須）、`sourceIds`。コード・URL・HTMLは使えません（文字列は `<` `>` を拒否、`://`・`javascript:`・`data:` は検証で拒否）。大きさに上限があります（例: ノード40、辺80、ラベル80文字）。

| `type`         | 項目                                                                                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `flowchart`    | `direction`（`TB`/`LR`）、`nodes[]`（`id`、`label`、`kind` start/end/process/decision/data、`note`）、`edges[]`（`from`、`to`、`label`、`bidirectional`） |
| `architecture` | `groups[]`（`id`、`label`）、`nodes[]`（上記に `group` を追加、kind は component/external も可）、`edges[]`（同上）、任意の `direction`                   |
| `beforeAfter`  | `before` と `after`（それぞれ `{label, items[]}`）                                                                                                        |
| `timeline`     | `events[]`（`date` は日付または日時、`label`、`description`）                                                                                             |
| `statCards`    | `cards[]`（`id`、`partOf`、`label`、文字列の `value`、`unit`、`note`、`sourceIds`）                                                                       |

`nature`: `measured` と `reported` は出典が必要（実コンテンツ）でデータを持てます。`illustrative` は説明用に作った入出力の例、`conceptual` は概念図です。サイトは illustrative と conceptual を見える形でラベル表示します。`statCards` は `measured` か `reported` のみ。辺は存在するノードidを、architectureのノードは存在するグループを参照します。`bidirectional: true` の辺は双方向のやり取りで、両端に矢印を付けて描きます（フローチャートと構成図）。`statCards` のカードには、図の中で一意な `id` と、その量を含む別のカードのidを指す `partOf` を付けられます（存在しないid、自分自身、循環は検証エラー）。描画側は `partOf` のカードを独立した数値ではなく包含される内訳として見せます。どちらも追加項目で、付けない図はこれまでどおりです。

## 訂正（v2）

`Metadata.json` の `corrections[]`: `targetArticleId`、`kind`（`minor|supplement`）、`date`、`summary`、`reason`、`sourceIds`（1件以上、同じ号の `Sources.json` に解決できること）。対象は過去の号の記事（同じ号や後の号の記事は不可）で、全コンテンツを対象にした検証では未解決がエラー、`pnpm validate --partial`（非公開の単号下書き）では警告です。`CollectCorrectionNotices`（`Scripts/Lib/Corrections.ts`）が対象記事ごとに集計します。重大な誤りは従来どおり `correctionRefs` と臨時の `fix:` コミットです。`Editorial/Corrections.md` を参照してください。

## 審査記録（v2）

`Review.json` は `summaryJa` と `reviewRoles[]`（`role` は `fact-source`・`technical`・`reader`。`reviewerRunId`、`decision`、`majorCount`、`summaryJa`、`improvementPoints[]`（`target`、`severity`、`finding`、`suggestion`、任意の `findingJa`・`suggestionJa`、`addressed`））を追加します。検証は3役割すべての存在と合格、`reviewerCount >= 3`、`unresolvedMajorCount` 0、重大な指摘がすべて対応済みであることを要求します。任意または rev 2 の追加項目: `minorCount`、`minorOmittedCount`、`reasonNotAddressed`、読者役割の `comprehensionChecks[]`、最上位の `privateRecordNote`（上の「規則リビジョン」を参照）。`Scripts/SealReview.ts` が `draftDigest` を書き込みます（`Diagrams/` も他のファイルと同様に対象）。

## フィクスチャ

`"fixture": true` は架空データです。`pnpm build:fixtures`（内容は `Tests/Fixtures`）だけが受け付け、通常のビルドは見つけると失敗します。フィクスチャのページにはバナーが表示され、サイト全体にもフィクスチャビルドのバナーが出ます。`Tests/Fixtures/Daily/2026/12/17` が `rulesRevision: 2` のv2の例です（5種類のダイアグラム、ディレクティブ、用語集、訂正、3役割の審査、`finalCheckedAt`、`timeBasis`、軽微な指摘の件数、理解確認、本文中のラベル、双方向の辺、入れ子の数値カード）。`Tests/Fixtures/Invalid/` には規則ごとの失敗例があり、`Scripts/GenerateInvalidFixtures.ts` が生成します。
