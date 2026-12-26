---
id: ling-3-3-flash-formal-announcement
title: "Ling-3.3-flash、正式発表でAA指数41とMIT公開を確定。クロスアプリ課題の起点値には不整合"
summary: "前号で重み公開を報じたLing-3.3-flashについて、Ant Groupが正式発表を行い、MITライセンス、AA指数41、API価格を公表した。評価の大半は測定主体の明記がない公表値で、起点値の不整合もある。"
glossary:
  - term: MoE
    definition: "Mixture of Experts。入力ごとに一部の専門家ネットワークだけを活性化するモデル構成。"
  - term: TTFT
    definition: "Time to First Token。入力から最初の出力トークンまでの時間。"
  - term: AA指数
    definition: "Artificial Analysis Intelligence Index。複数の評価課題を合成した指数で、単一課題の正答率ではない。高いほど良い。"
  - term: オープンウェイト／投機的デコード／ハーネス
    definition: "オープンウェイトはモデルの重みが公開されていること。投機的デコードは小さなモデルに候補を先読みさせて生成を速くする手法。ハーネスはモデルに課題を与えて実行・採点する評価の枠組み。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

Ant Groupは2026年12月26日07時UTC（日本時間16時）、Ling-3.3-flashのオープンソース公開を正式に発表した [S7]。重み自体は前号で報じたとおり先行公開されており、本記事は正式発表と公表数値の確定を扱う続報である。総560B・活性25B、1Mトークン文脈、テキスト・画像・動画入力、MITライセンスという仕様は前号から変わらない [S7] [S8]。発表文はモデルの公開がMITライセンス下にあると述べるが、コードや学習データへの適用範囲は発表文とモデルカードでは区別して確認できていない [S7] [S8]。

【発表元の主張】Artificial Analysis Intelligence Index v5.1.1で41（Ling-3.2-flashの30から+11）、オープンウェイトFlash系で1位、全オープンウェイトで2位とされる [S7]。API価格は入力2.2元、出力8.8元、キャッシュ入力0.22元（いずれも100万トークンあたり）と公表された [S7]。推論効率については、8基のH20-3EとDSpark投機的デコードを用い、同一ハードウェア・同一の遅延制約の下で、128K〜256K入力のコード生成テストの最大スループットが前世代比2.75倍になったと発表文が明記する [S7]。一方、32枚画像入力時の平均TTFTが25.11秒から12.34秒へ短縮したという数値は、前世代側のハードウェアや投機的デコードの有無が示されておらず、条件が揃った比較かは確認できない [S7]。

{{table:ling-3-3-scores}}

## TechScopeの考察

【TechScopeの考察】注意点は三つある。第一に、測定主体の明記があるのはAA指数と、モデルカードが「AAによる評価」と明記するFrontierCode-AA 2.0（表外）だけで、表の他の指標は名称にAAを含むものも含め測定主体が明記されておらず、開発側の公表値として扱うべきである。モデルカード自身がSkillsBench 87課題中32件、Toolathlon 108課題中28件の改変と、複数評価でのClaude Codeハーネス使用を開示している [S8]。原ベンチマークとの直接比較はできない。また前世代値についても、評価版・ハーネス・effort設定が両世代で同一かは示されておらず、表の並置は公表値の記録であって条件一致が確認できた比較ではない。第二に、クロスアプリ課題の前世代値が発表文では54.5% [S7]、モデルカードのAutomationBench-AAでは64.4（単位表記なし）[S8] と一致せず、起点の定義が確認できない。第三に、標準サービングは8基の141GB級GPU等が前提で、ライセンスがMITでも実行環境の門は高い [S8]。正式発表で確定したのは公開条件と価格であり、性能の独立検証はこれからである。

AA-Omniscienceの幻覚率は全問中の誤答割合ではなく、正解でなかった回答（誤答・部分回答・未回答）のうち誤答が占める割合で、低いほど良い [S27]。正答率は31.8%から34.0%への変化が併記されている [S8]。

## 限界・不確実性

- AA指数のモデル別ページは直接確認しておらず、指数41は発表文とモデルカードの記載に基づく [S7] [S8]。幻覚率の定義はAA-Omniscienceの評価ページで確認した [S27]。
- API価格は公表されたが、公開APIの実在と提供開始時期は未確認である。
- Terminal-Bench 4.1の61.1%など他モデルとの比較は発表元の測定条件に基づき、条件の一致は確認できていない [S7]。

## 出典

- [S7] Ant Group「Ant Group Open-Sources Ling-3.3-flash with Major Agentic Gains and Up to 2.75x Throughput at the Same Model Scale」（Business Wire、2026年12月26日07時UTC、公式発表）。
- [S8] inclusionAI「inclusionAI/Ling-3.3-flash」モデルカード（Hugging Face）。
- [S27] Artificial Analysis「AA-Omniscience v1.1: Knowledge and Hallucination Benchmark」（幻覚率と正答率の定義部分を確認）。
