---
id: unkernel-linux-wasm
title: "実LinuxカーネルをWebAssembly化するunkernelが注目。ユーザ空間だけをエミュレートし、forkはネイティブ並みと主張"
summary: "Linuxカーネル自体を単一のWebAssemblyモジュールにコンパイルし、ユーザプログラムだけをエミュレートするunkernelが紹介され注目を集めた。実MMUによりforkやmmapが実機同様に動くとし、起動は約70msと主張する。性能は自己申告である。"
glossary:
  - term: WebAssembly（Wasm）
    definition: "ブラウザやNodeで動く移植可能なバイナリ形式。"
  - term: MMU
    definition: "仮想メモリを管理する機構。forkやコピーオンライトの前提になる。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

unkernelはLinux 7.xを単一のwasmモジュールとして構築するプロジェクトで、2026年11月に開始され、2026年12月31日（日本時間2027年1月1日）の紹介を契機に注目を集めた [S24]。新規リリースではない点に注意が必要である。カーネル（システムコール、スケジューラ、メモリ管理、ext4、TCP/IP）はコンパイル済みコードであり、エミュレートされるのは未改変のaarch64ユーザプログラムだけである [S13]。

【発表元の主張】実MMUを持つため、fork、mmap、コピーオンライト、スレッド、シグナルが実機同様に振る舞うという [S13]。自己申告の性能では、/init到達まで約70ms、Node起動からAlpineのプロンプトまで0.3秒、ページのダウンロードは約10MBである [S13]。forkと終了と待ちの合計は約60マイクロ秒でネイティブ約70マイクロ秒と同水準だが、これは2026年11月14日に当初のriscv64ユーザ空間で測った値であり、現在のaarch64構成での測定ではない [S13]。CPU律速の処理は遅く、パッケージ追加に約3.4秒かかる例も示されている [S13]。ライセンスはGPL-2.0で、SDKはMITである [S13]。

【TechScopeの考察】サンドボックスの境界を、プロセス隔離ではなくカーネルごとWasmに閉じ込める形に移す試みである。前号で扱ったCube Sandboxのような長時間エージェント基盤とは補完関係にあり、ブラウザ内で実Linuxの意味論を使える点が独自性になる。

## 限界・不確実性

- 性能数値は自己申告であり、測定は2026年11月時点のものである [S13]。
- 実行にはJSPI対応環境が必要であり、対応ブラウザとNodeの版が限られる [S13]。
- 期間内の出来事は紹介による注目であり、プロジェクトの開始は2026年11月である [S13]。

## 出典

- [S13] GitHub「pithings/unkernel」。
- [S24] LivingRuntime「unkernel: a real Linux kernel compiled to WebAssembly」（紹介日時の二次確認）。
