---
id: sample-diffusers-js-preview
title: 【改善サンプル】Diffusers.js
fixture: true
summary: Diffusers.jsは、画像・動画・音楽を生成する拡散モデルを、サーバーやAPIキーなしにブラウザ内の利用者のGPUで動かすJavaScriptライブラリのプレビュー。モデルを選ぶ際は、数GBのダウンロード量とモデルごとに異なるライセンスの確認が必要になる。
audienceNote: 画像生成AIの利用経験があれば読める想定。ブラウザ側で動く仕組みとライセンスの違いに注目して読む。
glossary:
  - term: 拡散モデル
    originalTerm: diffusion model
    definition: ノイズから段階的に取り除いていくことでデータを生成する種類の生成モデル。
  - term: WebGPU
    definition: ブラウザからGPUの計算能力を使うためのWebのAPI。
  - term: LoRA
    originalTerm: low-rank adaptation
    definition: 元のモデルを書き換えず、少量の追加パラメータだけで挙動を調整する手法。
  - term: スケジューラ
    originalTerm: scheduler
    definition: 拡散モデルで、ノイズを取り除く段階の進め方を決める部品。
  - term: safetensors
    definition: モデルの重みを安全に保存・読み込みするためのファイル形式。
  - term: GGUF
    definition: 量子化した言語モデルなどの重みを一つのファイルにまとめて配布するために使われる形式。
claimKinds:
  - vendor-claim
  - analysis
---

> これは公開済みの初号を基にした改善サンプルです。新しい事実は加えていません。

## 何が起きたか

Hugging Faceは、拡散モデルをブラウザ内でローカル実行するJavaScriptライブラリDiffusers.jsをプレビュー公開した [S5]。公式発表の日付は2026年12月15日で、日本時間では12月16日の対象期間に当たる [S5] [S9]。

## 従来の課題

今回読んだ出典は、従来の課題を詳しくは述べていない。発表は、画像生成・編集・アップスケール、短い動画、音楽生成を、サーバーやAPIキーなしに利用者のGPUで実行すると説明している [S5]。これは、サーバーやAPIキーを使う方式との対比として読める。

{{diagram:sample-diffusers-before-after}}

## 今回の変化

初期対応は8つのモデルファミリーで、Qwen-Image 2.1、FLUX.3 Klein、Wan 2.1、ACE-Step 1.5などが含まれる [S5]。Python版Diffusersに似た`from_pretrained`などのAPIを持ち、LoRA、スケジューラ、CPUオフロード、PyTorchと一致するシード付き生成器を備える [S5]。

{{diagram:sample-diffusers-stats}}

## なぜ可能になったか

実行基盤は`@huggingface/kernels`の最適化されたWebGPUカーネルで、発表時点では257個のカーネルがあるとされる [S5]。各モデルはJavaScriptで直接実装され、Python版と同じチェックポイントファイルを読む [S5]。モデルは変換なしに、safetensors、GGUF、MLX、bitsandbytes NF4などの公開形式のままHubから読み込まれる [S5]。

{{diagram:sample-diffusers-flow}}

## 何に使えるか

用途は、画像生成・編集・アップスケール、短い動画、音楽生成と説明されている [S5]。次の表は、モデルを選ぶ際に必要な容量とライセンスを並べたものである。用途・形式・パラメータ数はモデルごとの記載を読んでいないため空欄で、「ない」ではなく「未確認」を意味する。

{{table:sample-diffusers-models}}

{{chart:sample-diffusers-download-sizes}}

容量の大小は性能の順位ではない。ライセンスは、非商用や研究用途に限るものを含み、利用前に条文の確認が必要である [S5]。

## 既存技術との比較

Python版Diffusersに似たAPIを持つ [S5]。ブラウザ内で動かす他のランタイムとの比較や、速度の独立した測定は、今回読んだ出典では確認していない。

## 発表元の主張

速度の主張は発表者の測定に基づく [S5]。

## TechScopeの考察

生成処理を端末側に寄せることで、プロンプトや生成物が外部サーバーへ送られない設計にできる。既存のHub資産を変換なしに使える点は、ブラウザ向け再配布の手間を減らす可能性がある。これは出典の記述に基づくTechScopeの見方である。

## 限界・不確実性

- プレビューでありAPIは変更され得るため、正確なバージョン固定が推奨されている [S5]。
- WebGPU対応ブラウザが必要で、最高性能には実験的なWebGPU機能の有効化が推奨されている [S5]。
- 初回実行では通常数GB規模の重みをダウンロードしてキャッシュする。初期対応モデルのダウンロード量は3.6GBから13.1GBと大きい [S5]。
- ライブラリ自体と各モデルのライセンスは別であり、個別確認が必要である [S5]。
- 公式発表の後半は読んでいない（`accessStatus` は部分的な読了）。モデルごとの用途・形式・パラメータ数は今回の範囲では確認していない。

## 出典

- [S5] Hugging Face公式ブログの発表記事。モデル表を含む前半を中心に読んだ。
- [S9] 発表時刻の確認に使った二次情報。
