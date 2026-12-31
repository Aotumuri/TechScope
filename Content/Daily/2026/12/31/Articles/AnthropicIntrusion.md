---
id: anthropic-intrusion-attempt-security-shift
title: "Anthropic、Googleのコード窃取と同時期に侵入試行を検知し阻止と報じられる。被害は確認されず"
summary: "Googleのコード窃取公表と同時期に、Anthropicも類似の侵入試行を検知して阻止していたと関係者が語った。検知時期は未公表で、ソースコードやモデル重みへの影響はないとされる。"
glossary:
  - term: モデル重み
    definition: "学習済みモデルのパラメータそのもの。盗まれれば複製に使われうる。"
claimKinds:
  - analysis
---

## 何が起きたか

Anthropicは、Googleが公表した侵害と類似の侵入試行を検知して阻止し、何かが盗まれた兆候はないと、事情に詳しい関係者がReutersに語った [S11]。ソースコード、顧客・従業員データ、モデルや重みへの影響はなかったとされる [S11]。

背景として、12月24日と25日にGemini 4 HydrogenとGemini 4 Carbonのソフトウェアコードが盗まれたと、Googleがその後公表していた [S11]。Googleは他のAI企業への窃取試行も把握していると述べたが、企業名は挙げなかった [S11]。同一の攻撃者かどうかはReutersも確認できていない [S11]。

【TechScopeの考察】フロンティアモデルのコードと重みが諜報の標的になっている構図が、複数の企業にまたがって見えてきた。被害がなかったという主張も、公表の有無も含め、検証は当事者の開示に依存する。

## 限界・不確実性

- 侵入試行の時期と手法は公表されておらず、匿名関係者の証言に基づく [S11]。
- Google側の窃取範囲も詳細は公表されていない [S11]。

## 出典

- [S11] Reuters「Anthropic saw unsuccessful hacking attempts around same time as Google AI breach」。
