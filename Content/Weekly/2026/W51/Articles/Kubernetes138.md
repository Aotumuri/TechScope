---
id: weekly-kubernetes-138
title: "Kubernetes 1.38、リソース管理の単位がコンテナからPodへ広がりGPU分割が安定版に"
summary: "Kubernetes v1.38ではPod単位のリソース予算と再作成なしの調整、GPU等の分割割当が安定版になった。AIと大規模運用寄りの機能が本番の前提へ移る節目である。"
glossary:
  - term: Pod
    definition: "Kubernetesで配置と管理の単位になる、1つ以上のコンテナの組。"
  - term: DRA
    originalTerm: Dynamic Resource Allocation
    definition: "GPUなどのデバイスをワークロードへ割り当てる仕組み。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

Kubernetes v1.38は69件のenhancement（機能改善）を含み、Stable（安定版）12件、Beta（試用段階）28件、Alpha（実験段階）29件である [S21]。Pod単位のリソースと再作成なしのPod単位リサイズがStableになり、Linuxノードで既定有効になった [S21]。DRAの分割可能デバイスもStableで、ドライバがGPU等の分割方式を提示し、競合する分割の同時割当をスケジューラが防ぐ [S21]。

## 従来との差

従来はコンテナ単位でCPUとメモリの要求・上限を指定していた。Pod単位の予算では、Pod内のコンテナ同士で資源を分け合え、要求が変わってもPodを作り直さずに調整できる [S21]。kubectl（管理コマンド）のWebSocket（双方向通信）ストリーミングもStableになり、APIサーバとkubelet（ノード側エージェント）のfeature gate（機能スイッチ）は無効化できなくなった [S21]。一覧取得のストリーミング化もStableで、5000ノード規模テストではPodリストのP99（遅い側1%の境界）が60秒から約30秒になったと公式は述べる [S21]。

## 発表元の主張

【発表元の主張】運用者向けのworkload-aware scheduling関連はBeta、Dynamic PodsはAlphaであり、本番前提ではない [S21]。LimitedSwap（swap制限設定）を使うノードはswap挙動の変更確認が要る。再作成なしリサイズはランタイム側の対応も必要であり、マネージドサービスでは提供時期は事業者依存である [S21]。

## TechScopeの考察

【TechScopeの考察】v1.38の中心は新機能の数より、AIワークロード前提の資源管理が安定版へ移ったことにある。GPU分割とPod単位予算は、推論サーバと学習ジョブの混在運用で効く。一方、BetaとAlphaの機能を本番設計の前提にしない線引きは従来どおり重要である。

## 限界・不確実性

- 性能数値は公式の規模テストによるもので、条件は圧縮有効の5000ノード構成である [S21]。
- マネージドサービスでの提供時期は確認できていない [S21]。

## 出典

- [S21] Kubernetes公式「Kubernetes v1.38」（2026年12月16日）。
