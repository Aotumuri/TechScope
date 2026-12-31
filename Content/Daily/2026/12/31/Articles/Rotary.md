---
id: rotary-transformers-no-new-regular-languages
title: "回転位置埋め込みは認識できる正則言語を増やさない。固定精度Transformerで証明"
glossary:
  - term: 正則言語
    definition: "有限オートマトンで認識できる文字列の集合。計算能力の物差しになる。"
  - term: RoPE
    definition: "クエリとキーを位置に応じて回転させる位置埋め込み方式。"
claimKinds:
  - analysis
---

## 何が起きたか

固定数値精度の因果Transformerが認識できる正則言語のクラスは、回転位置埋め込み（RoPE）では変わらないことが証明された [S19]。代数的周波数のあらゆるスケジュールで成立し、入力長が偶数かどうかすら判定できない [S19]。

対照的に、入力長Nに対してΘ(log N)ビットの精度と多項式パディングがあれば、標準RoPEや正弦波符号化でちょうどL-uniform TC⁰が得られ、対数精度が必要であることも示された [S19]。

【TechScopeの考察】実モデルの性能主張ではなく、位置符号化の表現力の限界を定めた理論結果である。精度という前提が結論を左右する点が読みどころである。

## 出典

- [S19] Li et al.「Rotary Transformers Recognize No New Regular Languages」（arXiv:2612.47198）。
