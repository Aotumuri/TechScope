---
id: sample-databricks-unity-ontology
title: 【改善サンプル】Unity Ontology
fixture: true
summary: DatabricksのUnity Ontologyは、企業の業務用語や定義を、データと同じ権限・来歴管理の下に置いてAIエージェントに渡す層。初期のオープンソース実装も公開されたが、示された91%という数値は前身製品の発表元ベンチマークである。
audienceNote: データ基盤の専門家でなくても、AIエージェントが業務の言葉を誤解する問題に関心があれば読める想定。
glossary:
  - term: オントロジー
    originalTerm: ontology
    definition: ある領域の概念と、概念どうしの関係を形式的に書き表したもの。
  - term: ガバナンス
    originalTerm: governance
    definition: データの利用権限や変更履歴、責任の所在などを管理する仕組み。
  - term: MCP
    originalTerm: Model Context Protocol
    definition: AIエージェントが外部のツールやデータに接続するための通信規約。
  - term: RDF
    originalTerm: Resource Description Framework
    definition: 知識を「主語・述語・目的語」の組で表すW3Cの標準的なデータモデル。
  - term: OWL
    originalTerm: Web Ontology Language
    definition: オントロジーを記述するためのW3C標準の言語。
claimKinds:
  - vendor-claim
  - analysis
---

> これは公開済みの初号を基にした改善サンプルです。新しい事実は加えていません。

## 何が起きたか

Databricksは、Genie Ontologyを発展させた企業向けコンテキスト層Unity Ontologyを発表した [S4]。Unity Catalogに組み込まれ、データやAI資産と同じガバナンスの下で業務知識をオントロジーとして扱う設計である [S4]。

## 従来の課題

発表の文脈では、エージェントごとに業務用語の定義がずれる問題が想定されている。ただし、この問題の具体的な規模や事例は、今回読んだ出典では確認していない。

## 今回の変化

初期のオープンソース実装がUnity Catalog OSSの一部として公開され、Ontology Managerは一般提供となった [S4]。MCPとAPIを通じて、MCP互換のエージェントがガバナンスされた業務知識を取得し、学んだ内容を還元できる [S4]。提供状況を次の表にまとめる。

{{table:sample-unity-status}}

## なぜ可能になったか

ドメイン、ページ、メトリクスビューといったモデル化された知識と、自動学習されたOntology Snippetsを同じカタログに置く [S4]。OntoRankは学習知識とガバナンス済み知識の権威を評価し、ガバナンス済み定義を優先する [S4]。

{{diagram:sample-unity-architecture}}

エージェントが作成したページ案はドラフトとしてレビューを受けてから公開される [S4]。

{{diagram:sample-unity-review-flow}}

## 何に使えるか

MCP互換のエージェントが、ガバナンスされた業務知識を取得し、学んだ内容を還元できる [S4]。具体的な導入事例は、今回読んだ出典には含まれていない。

## 既存技術との比較

RDF、OWL、OKF、Ossieといった形式での入出力が掲げられているが、Ossie対応は本文では近日対応とされている [S4]。他社の同種の仕組みとの比較は、今回読んだ出典では確認していない。

## 発表元の主張

Databricksは、前身のGenie Ontologyを搭載したGenieが業務質問の91%に正答したというTuringとのベンチマーク結果を示している [S4]。

{{diagram:sample-unity-stats}}

これは同社の発表に基づく数値であり、Unity Ontology自体の評価ではない。

## TechScopeの考察

コンテキストをデータと同じ権限・来歴管理に置くという提案は、業務知識の定義のずれを抑える方向の設計である。これは出典の記述に基づくTechScopeの見方で、効果が実証されたという意味ではない。

## 限界・不確実性

- オープンソース版は初期実装であり、独立プロジェクトではなくUnity Catalog OSSのブランチとして提供される [S4]。
- ベンチマークの条件や他社エージェントとの比較の公平性は、発表文だけでは十分に検証できない。
- コンテキストの自動学習が誤った定義を取り込むリスクも残る。
- 独立した検証、OKFやOssieの内容、実際の導入条件は、今回読んだ出典では確認していない。

## 出典

- [S4] Databricks公式ブログの発表記事。
