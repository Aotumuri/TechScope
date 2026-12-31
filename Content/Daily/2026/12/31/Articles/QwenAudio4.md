---
id: qwen-audio-4-live-asr-tts
title: "Qwen-Audio-4、聞きながら話して作業も進める全二重音声モデルなど3種をAPIで提供。重みは未公開"
summary: "AlibabaのQwenチームが全二重対話Live、153言語対応の音声認識ASR、138言語対応の音声合成TTSをAPIで提供開始した。独立評価ではTTSとASRが上位だが、Liveは応答の遅さが課題とされる。"
glossary:
  - term: 全二重
    definition: "相手の話を聞きながら同時に話せる方式。割り込みや相づちを扱える。"
  - term: 話者分離
    definition: "録音の中で誰がいつ話したかを切り分ける処理。"
claimKinds:
  - vendor-claim
  - independent-verification
  - analysis
---

## 何が起きたか

AlibabaのQwenチームは2026年12月31日、音声モデル群Qwen-Audio-4を発表した [S4]。構成は、聞きながら話せる全二重対話のLive、153言語の音声認識ASR、138言語の音声合成TTSの3種で、いずれもAPI専用で重みは公開されていない [S4]。モデル自体は12月30日にModel Studioで確認されていたとの記録もあり、公式発表時刻を採用した [S4]。

{{table:qwen-audio4-models}}

【発表元の主張】Liveは前景の音声モデルと背景の推論モデルを組み合わせ、会話を続けながら複雑な作業を背景で進め、途中で指示の変更や取り消しもできるという [S3]。入力上限は64K、レート上限は60 RPMと公式ページに記されている [S3]。TTSは声の同一性と話し方を別々に制御でき、ASRは話者分離と時刻付き書き起こしに対応するとされる [S4]。後段学習の一部に自社チップ真武810を使ったとも報じられている [S4]。

【独立評価】Artificial Analysisの評価では、TTSが英語の音声合成で上位 [S22]、ASRの単語誤り率は1.58%（二次報道経由、評価条件未確認）で首位級、Live（alpha版）は音声対話指標で5位と報じられている [S22]。ただし上位との差は小さく、Liveは応答開始までの遅さが指摘されている [S22]。これらの数値は二次報道経由で確認したもので、評価機関のページを直接読んだものではない。

【TechScopeの考察】対話・認識・合成を一体で出し、価格も明示した点は実務で試しやすい。一方で重み未公開のため再現性はなく、評価対象のalpha版と提供中の版が同じかも未確認である。

## 限界・不確実性

- モデル規模、学習データ、技術報告書は取得時点では公表されていない [S4]。
- 独立評価の数値は二次報道経由であり、評価条件の詳細は未確認である [S22]。
- 提供地域は限られ、米国APIは未開放と報じられている [S4]。

## 出典

- [S3] QwenCloud「Qwen-Audio-4-Live」（公式モデルページ）。
- [S22] Syncroma「Alibaba Qwen-Audio-4: features, pricing and benchmarks」（価格と独立評価の二次確認）。
- [S4] Meerkat Updates「Alibaba released the Qwen-Audio-4 family」（価格と発表経緯の二次確認）。
