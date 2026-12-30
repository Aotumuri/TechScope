---
id: steiner-forest-bcr-below-two
title: "Steiner Forestの緩和の丸めが2未満に。分数解のコストBに対して(2−1/115000)Bで全ペアを接続"
glossary:
  - term: Steiner Forest
    definition: "指定された頂点ペアをすべて接続する最小コストの辺集合を求める問題。"
  - term: 緩和
    definition: "整数条件を分数に緩めた問題。その最適値は元の下界になる。"
claimKinds:
  - analysis
---

## 何が起きたか

Alimi、Byrka、Łukasiewiczは、Steiner Forestに対するbidirected cut relaxation（各需要が根への分数割当を選ぶ緩和）への決定的多項式時間丸めアルゴリズムをarXivに投稿した [S15]。非負有理数の辺コストとコストBの分数実行可能点が与えられれば、全ペアを高々(2−1/115000)Bで接続できる [S15]。

手法は2方式の比較で、選択した接続を縮約してmoat growthを再実行する方式の最良試行が2B−sなら、もう一方はB+114846s以下の森を返す [S15]。鍵は根への分数割当に対する集中不等式である [S15]。

【TechScopeの考察】2倍という自然な壁を、緩和そのものの丸めで下回れることを示した点が新規性である。ただし査読前プレプリントであり、結果の確定には査読を待つ必要がある。

## 出典

- [S15] Alimi et al.「Rounding the Bidirected Cut Relaxation for Steiner Forest Below Two」（arXiv:2612.47077）。
