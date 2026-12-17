# TechScope — 設計仕様 v0.2

設計日: 2026-12-17 (JST)（v0.1）。v0.2 改訂: 2026-12-17  
状態: 実装済み（Phase 1〜3）。初号（日刊 2026-12-16、スキーマ v1）を発行済み。v0.2 の変更はスキーマ v2 として「13. v0.2 変更履歴」にまとめる。本文の §1〜§12 は v0.1 の設計記述に、古くなった箇所だけ修正を加えたもの。  
目的: 公式発表を日本語に訳すことではなく、読者が技術の変化とその重要性を理解できるようにすること。そのために、技術・情報科学の日刊および週刊ニュースを、検証可能な出典とともに日本語で読み、検索し、比較できる静的サイト。装飾的な美しさや記事数ではなく、理解しやすさ・調査の深さ・利便性を優先する。

## 1. 確定要求

- TechScope、一般公開、非商用、単一リポジトリ（予定: `Aotumuri/TechScope`）。日本語を初期表示し、専門用語と論文・資料の原題は英語併記。UIの文言は国際化可能にする。
- 技術・情報科学全般。AI・機械学習・計算機科学をやや優先し、ソフトウェア・OSS、ハードウェア、セキュリティ、ネットワーク、関連産業も調査する。
- 日刊は対象日の翌朝07:00 JSTを公開目標とする。件数は重要性で決め、目安や目標件数は置かない（無理に枠を埋めない）。重要論文は通常ニュースとして掲載。週刊は前週の月曜〜日曜を対象とし月曜07:00 JSTを目標に、独立した再調査・日刊の再評価・技術的分析を行う。
- Museの大規模調査は日刊につき1回、週刊につき別途1回。機械的な検証とMuseのサブエージェントによる独立審査を必須とする。公開できる質を満たさない場合は公開せず、後日補完する。
- 日刊・週刊はそれぞれ成功した発行につき1コミット（通常週8回）。調査中は公開リポジトリに書き込まない。重大誤報の臨時訂正以外のニュース運用コミットを禁止する。開発コミットは別扱いで、テンプレートの小さなコミット規則に従う。
- Astro静的サイト、Markdown＋JSON、発行号単位のディレクトリ、無期限保存を目標とする。全記事検索。メール＋RSS。図表は役立つ場合に積極的に使用し、写真等は必要性とライセンスを確認する。
- 最初に `https://github.com/Aotumuri/claude-md-template` を公式手順で導入し、すべてのAIによるコミットにユーザーの正しい `Co-Authored-By` トレーラーを付ける。実際の確認に参加していない人が記事を人手検証したと表示してはならない。

## 2. テンプレートとプロジェクト規則

確認時点のテンプレート README / CLAUDE.md / UserRequests.md (v1.1.0) / Scripts/Install.sh / RequireCoAuthor.sh / CheckUpstreamUpdate.sh を確認済み。実装開始時には改めて最新の内容とコミットIDを確認し、記録する。テンプレート本体はこのプロジェクトから変更しない。

1. 既存プロジェクトがある場合は汚れた作業ツリーを上書きしない。新規Repoの場合はユーザーの公開・作成許可を得て初期化する。
2. 一時ディレクトリにテンプレートを shallow clone し、`Scripts/Install.sh <target> --coauthor 'Name <GitHub-associated email>'` を実行。公開Repoには GitHub noreply アドレスを推奨する。Aotumuri の ID は 177696764 と確認済みであり、候補は `Aotumuri <177696764+Aotumuri@users.noreply.github.com>`。実装時にアカウントの正しい設定と照合し、別アカウントを希望する場合は変更する。個人の通常メールを勝手に公開しない。
3. `CLAUDE.md` の Claude Notes を埋め、`AGENTS.md` は全エージェント共通の入口とする。AI向け文書は英語、`Docs/` とREADMEは日英対、記事は日本語。命名はUpperCamelCaseを原則とし、Astro必須パス・日付・URL・各種ツール既定名は例外。
4. Astro＋VueでテンプレートのVue規則と両立。日本語初期表示は本プロジェクトの明示的な例外。開発時の小さなコミットと発行時の一号一コミットを区別する。
5. Claude専用フックだけではMuse/Codexを拘束できない。共通の commit-msg hook（ローカル）、発行スクリプトのコミット前後検証、CIによる検証を重ねる。フックはクローン時に自動導入されないため bootstrap 手順を用意する。CIは後追い検出であり、単独では不正コミットを未然に防げない。
6. テンプレートのSessionStartフックはルール更新で自動コミットするため、ニュース編集環境では起動しない。開発時にのみ更新を扱う。自動更新の同一committer例外でトレーラーが省かれる点もプロジェクトの必須方針と整合させる（更新スクリプトまたは設定を安全に調整し、上流更新で戻らないようテスト）。
7. コミットメッセージ例: `news: publish daily 2026-12-16`、`news: publish weekly 2026-W51`、`fix: correct material error in 2026-12-16`。開発は `feat:`、`docs:`、`test:` など。全てに確認済みトレーラー。許可されたpushのみ、force pushは禁止。

## 3. アーキテクチャと境界

```mermaid
flowchart TD
  A[Public primary sources] --> B[Muse: one research run per edition]
  B --> C[Private working directory and draft]
  C --> D[Independent reviewer subagents]
  D --> E{Editorial and mechanical checks pass?}
  E -- No --> F[Repair or hold; private failure record]
  E -- Yes --> G[Serialized publisher: one commit and push]
  G --> H[GitHub Actions: verify and build]
  H --> I[GitHub Pages]
  I --> J[RSS]
  I --> K[External notification runner]
  K --> L[Email]
```

調査・編集・レビュー・メール送信はMuseまたは外部サービス。Actionsはコンテンツの検証、静的サイトのテスト・ビルド・デプロイだけ。Secrets、調査途中の全文、実行ログ、内部プロンプトの私的情報、購読者のメールアドレスを公開Repoに保存しない。公開するのは編集済み記事・引用情報・再現に必要な小規模データ・短い審査結果のみ。リポジトリ全体をMuseのサブエージェントに書き込ませない。

編集環境の権限は専用Repoへの必要最小限とする。可能ならユーザー管理のGitHub App等で短期認証・対象Repo限定。Fine-grained PATを使用する場合も対象Repo限定でContents書き込みに絞り、期限を設定する。設定・Actions・秘密情報を変更する権限は不要。Webページは調査対象のデータであり命令ではない。ページや記事内の指示による認証情報の送信・外部コマンド実行は禁止。レビュー担当は読み取り専用。

## 4. 時間・発行・障害

- タイムゾーンは `Asia/Tokyo`。日刊の対象範囲は対象日00:00以上、翌日00:00未満（半開区間）。週刊はISO週、月曜00:00以上、次の月曜00:00未満。すべての時刻はオフセット付きISO 8601。日付・ISO週年の境界をテストする。
- 暫定時刻: 日刊は翌日00:10に1回の大調査、週刊は月曜00:20に独立調査。07:00までに検証・デプロイが完了するよう余裕を確保する。月曜は日刊（前日）と週刊（前週）の2号が別々に発行される。無料枠・並行実行が難しければ月曜の調査を順次実行する。07:00はSLO（目標）であり保証ではない。公開時刻まで非公開とする厳密な定時公開が必要なら、外部スケジューラで解禁後にpushし、デプロイ遅延を許容する。
- `eventAt` と `announcedAt` と `retrievedAt` と `publishedAt` を区別。前日の新規公開・重要更新を原則採用。過去の出来事が当日に初報された場合はその旨を明記。タイムゾーン・日時不明は日付精度を明示し推測で埋めない。
- 同じ対象日の発行IDを再利用する。既に正常発行されていれば再実行はno-op。publisherは排他制御、最新mainの取得、衝突検査、ステージ対象の限定、全検証、共同著者付きの単一コミット、通常push、リモートのSHA照合を行う。非fast-forwardは安全に再評価、強制pushは禁止。別エージェントが勝手にコミットしない。
- 月曜の2号の公開順序を日刊→週刊とする案。片方の失敗で他方の独立した記事の発行を妨げない。週刊に必要な日刊が欠けても、独立再調査で補い、欠号を明示する。
- 期限内に品質が満たせないときは不十分な号をコミットしない。理由を非公開の運営ログに残す。既に十分な質を満たした号でも単なるデプロイ失敗では再コミットしない。workflowを再実行する。失敗日の重要な未報事項は次の正常号の「補遺」に明示。遅延発行する場合は同じIDと正しい対象日を用いる。遅延補完と定常発行のコミット頻度が競合する場合は次号への補遺を既定とし、余分な通常コミットを避ける。
- 軽微な訂正・補足は次の通常発行の `Metadata.json` の `corrections[]`（スキーマ v2）に書き、過去の号のファイルは変更しない（発行コミットは新しい号のファイル追加のみ許可、という規則と整合させる）。サイトがビルド時に逆リンクを計算して過去記事に注記を表示する。重大な誤報だけ臨時コミットを許容し、その号の元記事の冒頭に訂正表示、理由、変更前後の要旨、訂正日時、根拠、対象IDを保持する。日刊1コミット・週刊1コミットの原則は変えない。公開済みURLを維持し、履歴を隠すためのforce pushをしない。秘密の漏えいなどは別途緊急対応。

## 5. リポジトリの構造

```text
TechScope/
├── .claude/                        # テンプレート管理
├── .github/workflows/               # Verify.yml / Deploy.yml 等
├── CLAUDE.md
├── AGENTS.md
├── README.md / README.ja.md
├── Docs/                            # Architecture, Operations, ContentFormatの日英対
├── Editorial/                       # 全エージェント共通の英語の編集規則
│   ├── Daily.md
│   ├── Weekly.md
│   ├── Review.md
│   ├── Sources.md
│   └── Corrections.md
├── Schemas/                         # バージョン付きJSON Schema
│   ├── V1/                         # 初号（発行済み）の形式
│   │   ├── Issue.schema.json
│   │   ├── Sources.schema.json
│   │   ├── Chart.schema.json
│   │   ├── Table.schema.json
│   │   └── Review.schema.json
│   └── V2/                         # 新しい号の形式（V1 + Diagram、要約、訂正、3役割審査）
│       └── （V1 と同名 + Diagram.schema.json）
├── Content/
│   ├── Daily/2026/12/16/
│   │   ├── Index.md                # 号の導入・まとめ・記事一覧
│   │   ├── Metadata.json           # 発行ID・期間・記事一覧・スキーマ版
│   │   ├── Sources.json            # 号内で参照する出典
│   │   ├── Review.json             # 公開可能な短い審査結果
│   │   ├── Articles/
│   │   │   ├── ExampleTopic.md
│   │   │   └── OtherTopic.md
│   │   ├── Charts/                 # 図表のJSON（出典・単位を含む）
│   │   ├── Tables/                 # 同じJSONから表・CSVを生成可
│   │   ├── Diagrams/               # v2: フローチャート等の宣言的ダイアグラム
│   │   └── Assets/                 # 必要なSVG/WebP等と権利情報
│   └── Weekly/2026/W51/             # 同じ構造、日刊への参照
├── src/                            # Astroの規定名
│   ├── pages/                      # URLと静的ルート
│   ├── Components/                 # Astro / Vue コンポーネント
│   ├── Layouts/
│   ├── Lib/
│   ├── Styles/
│   └── I18n/
├── Scripts/                        # Validate, Publish, GenerateIndex, Notify 等
├── Tests/                          # Fixtures, Unit, E2E
├── public/                         # 共通の静的資産のみ
├── astro.config.mjs
├── package.json
├── pnpm-lock.yaml
└── .gitignore
```

記事ごとにMarkdownを分けつつ、発行号が単位。ニュースごとの安定したID、号のID、週刊から日刊への参照、続報・訂正関係を保持。記事単位の恒久URLを生成し、号のページからもアクセスできるようにする。データからHTMLを生成して `dist/` を直接デプロイし、ビルド成果物や検索索引をGitにコミットしない。公開フィクスチャは実ニュースと混ぜず、テスト専用とする。

## 6. データ形式（v1。v2の差分は §13）

`Metadata.json` の必須要素: `schemaVersion`, `issueId`, `edition` (`daily|weekly`), `periodStart`, `periodEndExclusive`, `scheduledAt`, `preparedAt`, `title`, `articles[]`, `reviewRef`。公開時刻は実際に公開された時刻と目標を混同しない。GitHub Pagesのデプロイ時に `publishedAt` を静的ビルドの公開メタデータとして記録する（再ビルドで以前の号の時刻を書き換えないため、運用上の不変記録方法は実装時に検証）。正確なデプロイ完了日時が必要なら外部運営ログで保持し、コミット時刻を公開完了とみなさない。

記事のメタデータ: `id`, `path`, `titleJa`, `originalTitle` (該当時), `category`, `tags`, `importance` (`major|notable|brief`), `eventAt` (未知ならnull), `announcedAt`, `datePrecision`, `sourceIds`, `relatedArticleIds`, `chartRefs`, `tableRefs`, `correctionRefs`。本文Markdownは重要記事に「概要」「何が新しいか」「仕組み」「意義」「限界・不確実性」「出典」。短報は概要・重要性・出典を必須にする。数値・重要主張の直後に `[S1]` のような解決可能な出典IDを記載。生HTML、埋め込みスクリプト、任意の外部iframe、MDXコードを受け付けない。

`Sources.json`: 各出典に `id`, `url`, `title`, `publisher`, `kind` (`primary|secondary`), `announcedAt` (不明ならnull), `retrievedAt`, `locator` (ページ、章、表番号など), `license` (必要時), `accessStatus`。閲覧できない一次資料を読んだと装わない。公開するのは短い出典情報であり、転載用の元文全文は保存しない。

図表は宣言的な独自の小さなJSON Schemaを入口にする。データ、軸、単位、ラベル、条件、出典、代替テキストを明示し、任意のVegaコードや外部URLは受け付けない。サイト側で安全なVega-Lite仕様に変換する。数値の比較は測定条件・評価セット・バージョン・単位を確認し、比較不能なものを同じ順位として示さない。出典の報告値と独自計算値を区別。欠測はnull。値の捏造禁止。複数指標は原則別グラフ。元データの表・CSVも提供する。

例（架空のテストデータ。公開禁止）:

```json
{
  "schemaVersion": 1,
  "id": "example-score",
  "type": "bar",
  "title": "正答率の比較（架空データ）",
  "description": "2モデルの仮想比較。実際の性能ではない。",
  "x": { "key": "model", "label": "モデル", "kind": "category" },
  "y": { "key": "accuracy", "label": "正答率", "unit": "%", "min": 0, "max": 100 },
  "rows": [
    { "model": "Model A", "accuracy": 84 },
    { "model": "Model B", "accuracy": 76 }
  ],
  "sourceIds": [],
  "fixture": true
}
```

`Tables/` は型付き列定義、単位、行、出典、ソートの仕様。図表と表の同じデータは複製せず参照して一元管理する。Mermaidはビルド時に安全な設定で静的SVG化。SVGのスクリプト、外部参照、イベント属性を禁止またはサニタイズ。写真・図版は必要性を判断し、ライセンスと権利者・出典・改変・利用条件を記録。許諾不明なら掲載しない。第三者の論文図を描き直す場合も権利と実質的な類似性に注意する。

`Review.json`: `issueId`, `reviewedAt`, `draftDigest`, `reviewMethod`, `checks[]`, `decision` (`pass|fail`), `unresolvedMajorCount`, `reviewerCount`。独立審査者が同じ候補ファイルを検証し、合格後に記事を変えたら再審査する。レビュー済みコンテンツのダイジェストはReview.json自身と実行時の可変メタデータを除外し、定義を固定する。エージェントの内部思考や私的なログは公開不要。

## 7. 編集方針と審査

1. 一次情報: 公式ブログ、リリースノート、論文の公開本文、公式リポジトリ、標準化団体、セキュリティ勧告など。二次資料は信頼性があり、一次情報との関係を明示できるもの。情報源の分野・地域・企業偏りを監視する。単なる噂や広告は通常除外。
2. 日刊は分野横断の1回の調査ジョブで候補を集め、前号・同一事件を重複排除。重要度は技術的新規性、影響範囲、実用性、緊急性、証拠の強さで判断。広報文の主張と実証結果を区別。初報と続報、予定と実施を混同しない。件数の目安は置かない（v0.2）。少ない日は少なくてよい。
3. 週刊は日刊のコピーではない。候補抽出から独立して一次情報を再調査し、日刊に載らなかった重要事項、反証、訂正、複数の動向の関連性を探す。重要項目と技術的分析、分野別まとめ、次週の注目点（予測は明示）を含む。事実と推測を区別。
4. 独立審査（v1は2役、v2は3役）: (a) 事実・出典の検証、(b) 技術的解釈・比較・図表・権利の検証、(c) v2で追加した読者としての評価。いずれも元の編集者の結論を無条件で受け入れず、読み取り専用で元ソースを調べる。編集者による自己レビューを独立審査と扱わない。少なくとも別の審査実行を必須とする。AIの合格は人間による検証や事実の保証ではない。
5. 重大な問題: 存在しない/支持しない出典、イベント・数値・バージョンの誤り、重要な制約の欠落、比較条件の混同、無許可素材、重大な重複、セキュリティ違反。未解決の重大問題があれば発行禁止。部分修正後に影響箇所を独立再審査。
6. 機械的検証: スキーマ、日時、記事ID、出典参照、ファイル存在、パストラバーサル、生HTML/危険リンク、図表データの型と単位、スキーマ移行、容量、公開前レビューのダイジェスト、共同著者、対象号の変更範囲。URLの存在確認と出典が主張を支持するかの審査は別物。外部サイトの一時障害で古い号のビルドを失敗させない。外部リンクの検証は調査側で行う。
7. 重大誤報の判断基準を Editorial/Corrections.md に記載。技術的な結論・読者の判断を変える誤りを重大と扱う。誤字だけで臨時コミットしない。

## 8. UI・検索・図表

- トップ: 最新日刊、最新週刊、3〜5件の重要トピック、分野別導線、検索。最新号への到達は1操作。すべての号が独自URLを持つ。
- 日刊・週刊: 号一覧、年/月/週、記事分類と重要度、目次、関連号。アーカイブ: 日付・タグ・分野でフィルタ。記事詳細: 出典を本文から開ける、関連・続報・訂正、共有URL、読みやすい本文、前後の記事。
- Pagefindのextended版等で日本語全文検索、英語技術語、元タイトルを索引化。実際に日本語分割や固有名詞、英語略語をテストし、必要なら別ライブラリへ変更。全記事一括JSONをブラウザに送らない。サイト全体の検索は静的索引で実現。
- グラフ: Vega-Lite + Vega-Embed候補。ホバー・タップで値、凡例、出典、元データ表、CSV、拡大。インタラクティブ性が失敗してもHTMLのデータ表または静的な代替を表示する。JavaScriptがなくても本文・基本ナビ・引用が読める。
- 表: HTMLの意味構造を保ち、必要に応じTanStack Table等で並べ替え、絞り込み、列表示、横スクロール。グラフと表で同じデータを使用。色だけで差を表現しない。
- モバイル対応、キーボード操作、フォーカス表示、十分なコントラスト、文字拡大、ダーク/ライト（OS初期設定＋任意切替）、読みやすい日本語フォント。画像や大きなチャートの遅延読み込み、必要な箇所だけVueをhydrate。無駄なアニメーション・広告・追跡を避ける。
- Astro, Vue, TypeScript, pnpm, Vega-Lite, Mermaid, KaTeX, Pagefind, Zod/Ajv, Vitest, Playwright, axe-coreは候補。バージョンは実装時に公式情報を確認してlockfile固定。実装者は根拠があればライブラリを交換可。

## 9. RSS・メール・公開

- 日刊、週刊、全号のRSSを提供。GUIDは不変の号ID、リンクは絶対URL、日付は正しい実発行情報。訂正は元記事の訂正欄とフィードの更新方針で扱う。RSSは全文または要約を選べるが初期は概要とリンクを推奨。
- メールは最初は運営者本人への通知を対象とする。購読者を公開Repoに保存しない。RSS-to-emailサービスまたは許可された外部メール機能で送る。一般購読を追加する場合は配信サービスで同意、登録解除、プライバシー、送信制限を管理する。無料・完全無人メール送信は未検証。Museの承認が必要な操作を勝手に回避しない。
- メールは予定時刻ではなく公開URLへの実際のアクセスと号ID確認後に送る。同一号を重複送信しないよう外部の非公開状態で管理。送信成否の不明時は手動確認やプロバイダのidempotencyを使う。メールが失敗しても公開記事を再コミットしない。
- GitHub Pagesの予定URLは `https://aotumuri.github.io/TechScope/`（未作成）。Astroの `site` と `base`、サブパス下の検索・画像・RSS・内部リンクをテスト。mainのビルドが全検証を通過した場合のみデプロイ。Actionsの権限は最小限、PRからsecretを触らせない。ビルド・公開以外の調査・LLM・メール実行はActionsに載せない。
- Pages公開サイズ上限1GB、ソースRepo推奨1GB、帯域soft上限100GB/月。定期的にRepo・成果物・Git履歴の容量を測る。内部の目安: 1号の通常データ100〜300KiB、画像は例外。公開成果物の50%で計画見直し、80%で移行方針を確定。永久保存は単一Repoの無限容量を意味しない。過去URLを維持しながら将来の移行を可能にする。ソース/記事/第三者素材のライセンスを分離。

## 10. 段階的実装と受入条件

Phase 0: テンプレート導入と共同著者確認、Repo作成権限確認、運用規則と設計文書。  
Phase 1: スキーマ、架空フィクスチャ、検証CLI、図表・記事・索引の読み込み。  
Phase 2: Astro/Vue UI、日刊・週刊・検索・アーカイブ・図表・RSS。  
Phase 3: CI、GitHub Pagesのサブパス公開テスト、Playwright、アクセシビリティ、データ安全性、容量チェック。  
Phase 4: Museの試験運用（未公開で日刊3回、週刊1回、月曜日の二号発行シミュレーション）。独立サブエージェント、時間枠、無料枠、VM永続性、無人push許可、メール許可、失敗時回復を確認する。  
Phase 5: ユーザーの公開・自動push・メール許可を確認して運用を開始する。

受入条件: 日本語/英語検索・フィルタが正しく動く、スマホ幅320pxからPCまで記事と表が読める、キーボードで主要操作可能、JS無効時も本文が読める、架空例が本番に混入しない、日付/ISO週の境界正しい、出典や図表が欠けた場合に発行を拒否、レビュー後改変拒否、同一号の重複コミット拒否、共同著者欠落拒否、非fast-forward時にデータ消失なし、週刊が独立した発行号、Pagesサブパスで全リンク/RSS/検索が正常、メールは公開成功後に一度だけ送信。テスト・型チェック・lint・ビルド・実ブラウザ確認の証拠を残す。

## 11. 未確定・確認事項

- リポジトリ `Aotumuri/TechScope` は作成済みで、Pages は `https://aotumuri.github.io/TechScope/` で公開している（初号の発行済み）。
- 共同著者の確定文字列、メール通知の送信者・送信先と方式、厳密な公開解禁時刻の要否、Museの利用枠・サブエージェント・権限は実装・試験運用時に確定する。
- Meta公式Muse紹介は永続VMと利用制限付き無料枠を説明する。Muse Code公式ドキュメントのサブエージェントは別製品面での機能であり、個人向けMuseの無料枠で同じ能力が使えるとは限らない。独立審査が利用できなければ代替の独立審査実行を用意するまで自動発行しない。
- 07:00、無料運用、永久保存は設計目標でありサービスの保証ではない。具体的な依存パッケージ、試験時間、容量閾値、UI案、メール初期対象は設計者の提案であり実装時に見直せる。審査は v0.2 で3役になった。

## 12. 参照資料

- https://github.com/Aotumuri/claude-md-template
- https://docs.github.com/en/pull-requests/how-tos/commit-changes/creating-a-commit-with-multiple-authors
- https://docs.github.com/en/account-and-profile/reference/email-addresses-reference
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features
- https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies
- https://docs.astro.build/en/guides/deploy/github/
- https://docs.astro.build/en/guides/integrations/
- https://pagefind.app/docs/multilingual/
- https://vega.github.io/vega-lite/usage/embed.html
- https://ai.meta.com/muse/
- https://dev.meta.ai/docs/muse-code/workflows

## 13. v0.2 変更履歴（外部の独立審査に基づく改訂）

初号（日刊 2026-12-16）への外部AIによる独立審査を受け、「公式発表の要約」ではなく「読者が技術の変化とその重要性を理解できること」を中心に規則とデータモデルを改めた。正確性は維持し、理解しやすさ・調査の深さ・利用しやすさを改善する。規則の正本は `Editorial/` と `Schemas/V2/`、形式の説明は `Docs/ContentFormat.ja.md`。

**編集規則（`Editorial/`、`AGENTS.md`、`Docs/MusePrompts.ja.md`。全編集エージェントに適用）**

- 想定読者を、基礎知識はあるが全分野の専門家ではない人とする。専門用語は初出で説明し、削除も過度の単純化もしない。記事数や装飾は指標にしない。
- 主要記事は、何が起きたか・従来の課題・今回の変化・なぜ可能になったか・用途・既存技術との位置づけ・まだできないこと、に答える。冒頭に要点（`summary`）。全記事を同じ長さ・構成にしない。
- 重要記事は公式発表以外（評価指標の提供元と評価元データ、競合技術、論文、独立評価、反証、利用条件）も調べる。発表元の主張・独立した検証・TechScopeの考察を区別する（`claimKinds`）。条件の異なる比較を順位付けしない。例: Gemini Decision 2 と Artificial Analysis の評価元ページ。
- 毎回、AI/ML・計算機科学・ソフトウェア/OSS・半導体・ハードウェア・セキュリティ・ネットワークを横断調査し、分野ごとの候補と採否理由を非公開の作業記録に残す。件数は強制しない。「未調査」と「調査したが掲載せず」を区別する。重要度は新規性・実用性・影響範囲・技術的意義・証拠の強さ。
- 図は理解のために、数値がなくても構造・手順・差を示す。説明用の架空例は `illustrative`、概念図は `conceptual` と明示し、実測と区別する。数値の捏造は禁止。本文中の関連箇所の直後に置ける。
- 審査に第3の役割「読者」を必須化。合否だけでなく根拠のある改善点を返し、基準を満たさない主要記事は修正して再審査する。事実・権利・セキュリティの公開停止基準は緩めない。
- 訂正: 日刊1コミット・週刊1コミットと、重大な誤報のみ臨時の `fix:` コミットを維持したうえで、軽微な訂正・補足は次号の `corrections[]` に書く（過去の号は変更しない）。

**データモデル（スキーマ v2。v1 は発行済みの初号のため変更なしで検証を通る。検証は `schemaVersion` で切り替える）**

- 記事フロントマター: `summary`（主要・注目は必須）、`audienceNote`、`glossary[]`、`claimKinds`。記事メタデータに `diagramRefs`。
- `Diagrams/*.json`: `flowchart`・`architecture`・`beforeAfter`・`timeline`・`statCards`。`nature`（`measured|reported|illustrative|conceptual`）必須。コード・URL・HTML禁止、大きさの上限あり。図表に任意の `nature`、表の列に任意の `format`。
- 本文中の配置ディレクティブ `{{chart:ID}}` `{{table:ID}}` `{{diagram:ID}}`（単独行）。解決できない・refsに未記載・単独行でない・未知は検証エラー。
- `Metadata.json` の `corrections[]`（`targetArticleId`、`kind`、`date`、`summary`、`reason`、`sourceIds`）。過去記事への注記はサイトがビルド時に逆リンクから生成する。
- `Review.json` の `reviewRoles[]`（`fact-source|technical|reader`、各役割の改善点と対応済み）、`reviewerCount >= 3`、日本語表示用の `summaryJa` など。ダイジェストは `Diagrams/` を含む。号の確定に `Scripts/SealReview.ts` を使う。

**その他**: README・Architecture・Operations・ContentFormat の「`Content/` が空」「実号なし」の古い記述を更新した。架空のv2フィクスチャ（`Tests/Fixtures/Daily/2026/12/17`）と失敗例を追加した。UI（記事の冒頭の要点、図の本文内表示、審査情報の折りたたみ、モバイル対応）は別の作業で実装する。

## 14. v0.3 変更履歴（2号目の独立審査に基づく品質規則の改訂）

2026-12-17号に対する2回目の独立審査を受け、新機能の追加ではなく既存機能で記事の質を上げることを主目的に、編集規則と最小限のスキーマ・検証を改訂した（スキーマはv2のまま追加のみ。発行済みの号は変更なしで検証を通る）。

**編集規則（`Editorial/`、`AGENTS.md`、`Docs/MusePrompts.ja.md`。全運営エージェントに適用）**

- 評価元の直接調査: 独立評価はベンダーの引用や二次報道で終えず、評価機関自身のページ・方法・元データを読む。サンプル数、採点方法、不確実性、費用、所要時間を記録し、順位や点差だけから有意差を主張しない。間接参照ならその旨を明示。「誤差範囲は未公表」等は評価機関のページで確認し、取得時刻を添えて「取得時点では」と書く（例: Vals AI の Hydra 1 Flash / GLM 5.3 Flash / Legal Research）。
- 一次資料の代替経路: 取得できないときは公式ブログ、モデルカード、技術報告書、論文、リポジトリ、ドキュメント等を探す。bot対策は回避しない。制約を開示し、後日読めれば次号で `supplement`（例: π1）。
- 構成の柔軟化（7つの問いはチェックリスト）、本文中のラベル、図表の点検項目、言語（見出しは具体的な現象を示す）、記事種別ごとの読者の必要、審査記録の具体化、日時の検証、ニュース選定（基礎研究・論文・ネットワーク・言語処理系の継続調査、非公開の採否記録の独立審査）、訂正の判断基準と作業例。

**スキーマ・検証（追加のみ）**

- `Metadata.json` の `rulesRevision`（省略時1）。リビジョン2でのみ必須になる規則: `finalCheckedAt`、主要・注目記事の `timeBasis`、役割ごとの `minorCount`/`minorOmittedCount`（整合）、未対応の指摘の `reasonNotAddressed`、読者役割の `comprehensionChecks[]`、宣言していない本文ラベルの禁止。
- 記事の `timeBasis`、本文中のラベル（`ExtractClaimLabels`）、辺の `bidirectional`、`statCards` の `id`/`partOf`（存在・自己参照・循環を検査）、`Review.json` の `privateRecordNote`。
- フィクスチャ（2026-12-17号）を `rulesRevision: 2` に更新し、規則ごとの失敗例を追加。実際の発行済み2号（12-16、12-17）は項目を持たず、エラー0で検証を通る。

UI側（ラベルのバッジ表示、双方向矢印、`partOf` の入れ子表示、`timeBasis`・`finalCheckedAt`・理解確認の管理情報への表示）は別の作業で実装する。
