---
id: weekly-open-weights-licenses
title: "「オープン」の内実が割れた週: 条件付きライセンス、Apache 2.0、日付版更新の3形態"
summary: "Mistral 5は条件付きライセンス、Muse Glimmer 1.5はApache 2.0、DeepSeekはAPI互換のまま日付版へ更新した。重みが公開されていることと、商用利用の自由度は別問題である。"
glossary:
  - term: オープンウェイト
    originalTerm: open weights
    definition: "モデルの重みが公開されている形態。ライセンス条件はモデルごとに大きく違う。"
claimKinds:
  - vendor-claim
  - independent-verification
  - analysis
---

## 何が起きたか

今週のオープンウェイトは3形態に割れた。Mistral 5 NanoとFlashは、NVIDIAと共同事前学習しMistralが事後学習したプレビューで、Mistral Ecosystem Open-Weight 5（改変MIT）の下、モデルホスターや大企業は無料利用の対象外になる [S9]。MetaのMuse Glimmer 1.5は30B級で、重みと量子化版がApache 2.0で公開され、24から32GB級の消費者機向け4ビット量子化版（数値精度を落として小型化した版）が用意されたと二次報道にある [S23]。DeepSeek-V4.1-Flash-1214は、API互換のまま日付版（-1214）へチェックポイント（重みの版）を更新し、並列ツール呼び出しとcomputer useを追加した [S10]。

{{table:open-weights-compare}}

## 発表元の主張

Mistral 5 Flashは422B総量・24B稼働、Nanoは95B総量・7B稼働（モデル全体の大きさと1回の推論で使う部分）で、プレビュー価格は入力100万トークンあたりFlash 0.21ドル・Nano 0.105ドル、出力Flash 0.60ドル・Nano 0.30ドル、キャッシュ入力Flash 0.025ドル・Nano 0.0125ドルである [S9]。Glimmer 1.5はAPI提供がなく、費用は自社ハードウェアと電力になる [S23]。DeepSeekは重みをHugging FaceとModelScopeで公開したが、公式ページにライセンス名の明記はなかった [S10]。Mistralの社内評価（訓練から除外したマージ済みPR（コード変更提案）200件でFlash 77%）は自社条件の測定である [S9]。

## 独立した検証・反証

Glimmer 1.5について、Artificial Analysisの指数v5.1で31点という値が二次報道で伝えられているが、Meta公表表の旧版指数34点とは版が違い直接比べられない [S23]。DeepSeekのベンチマーク表は画像形式で、編集側は数値を確認できていない [S10]。

## TechScopeの考察

【TechScopeの考察】「オープン」という一語で選定すると失敗する週だった。商用利用の可否、ホスティング事業者への制限、API提供の有無、重み更新の追跡可能性がそれぞれ違う。導入時はライセンス条文と、評価の版と条件を確認することが、見出しの性能比較より先に来る。

## 限界・不確実性

- Glimmer 1.5の詳細は二次報道経由であり、Meta公式ページを編集側は直接確認できていない [S23]。
- DeepSeekのライセンスとベンチマーク数値は公式ページで確認できていない [S10]。

## 出典

- [S9] Mistral AI公式「Mistral 5」（2026年12月17日）。
- [S10] DeepSeek公式「DeepSeek-V4.1-Flash-1214」（2026年12月14日）。
- [S23] LLMs Ranked「Muse Glimmer 1.5」（二次報道、2026年12月19日）。
