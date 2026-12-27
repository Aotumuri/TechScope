---
id: weekly-compute-supply
title: "計算基盤の供給側: 8段HBM4Eの量産開始と、128コアEPYCの量産入り"
summary: "SK hynixは8-High 32GB HBM4Eの量産を開始し、AMDはEPYC 9006 SP8の量産入りを発表した。どちらも「量産開始」と「顧客向け本格出荷」は別段階である点が読みどころである。"
glossary:
  - term: HBM
    definition: "GPUなどに積層して使う高帯域メモリ。High Bandwidth Memoryの略。"
  - term: ベースダイ
    definition: "HBM積層の最下部でデータ転送を制御するチップ。"
  - term: 1c
    definition: "DRAM微細化世代の呼称。第6世代10nm級を指す。"
  - term: MR-MUF
    definition: "積層ダイ間を樹脂で埋める封止方式。"
  - term: SKU
    definition: "製品の型番単位。"
  - term: MRDIMM
    definition: "高速化したサーバー向けメモリモジュール規格。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

SK hynixは12月27日に、8-High 32GBのHBM4Eの開発完了と量産開始を発表した [S16]。32Gb DRAMダイを8枚積層し、DRAMは第6世代10nm級の1c、ベースダイは12nm、Advanced MR-MUFを採用する [S16]。12-High 48GB版は6月からサンプル出荷していたが、先に量産入りしたのは8-High版である [S16]。

AMDは12月21日（米国太平洋時間、日本時間12月22日）にEPYC 9006 SP8の量産入りを発表した [S17]。先行する128コアSKUが量産準備完了で、パートナープラットフォームの出荷開始は2027年上半期見込みである [S17]。Zen 6、8〜128コア、130W〜400W、DDR5は8チャネル、PCIe Gen 6は最大128レーンである [S17]。

{{table:compute-supply-stage}}

## 発表元の主張

【発表元の主張】SK hynixはピン当たり16Gbps超、前世代HBM4比で電力効率20%超改善と主張する [S16]。配信文自体に独立検証を経ていない旨の注記がある [S16]。AMDは2ソケットEPYC 9746がIntel Xeon 6980P比でサーバー価格当たり性能が最大50%高いと推定するが、AMD内部測定と推定サーバー価格に基づく [S17]。メモリ帯域819.2GB/sはMRDIMM-12800使用時の理論値であり実効帯域ではない [S17]。

## TechScopeの考察

【TechScopeの考察】HBMで8段が12段より先に量産入りしたことは、容量最大化より「アクセラレータ1基当たりの個数と供給速度」を優先する需要変化を示す。アルゴリズムの効率化でHBMキューブの需要が増えたという説明は、モデル側のFlash化やLoop化と表裏である [S16]。CPU側では、エージェント用サンドボックスのようなCPUワークロードがサーバー需要の理由として明記されるようになった [S17]。GPUだけでなく、メモリとCPUの供給がAIインフラの律速になる構図が強まっている。

## 限界・不確実性

- HBM4Eの顧客名、出荷量、価格、本格出荷時期は未公表である [S16]。
- EPYCの量産入りと顧客向けサーバー出荷開始は別段階である [S17]。
- 性能・電力効率はいずれも発表元の主張である [S16] [S17]。

## 出典

- [S16] SK hynix発表（PR Newswire配信、2026年12月27日）。
- [S17] AMD公式ブログ「AMD EPYC 9006 SP8 Server CPUs Now in Production」（2026年12月21日米国太平洋時間）。
