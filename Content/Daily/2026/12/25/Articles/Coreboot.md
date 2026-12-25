---
id: coreboot-26-12-ampere-turin
title: "coreboot 26.12、Ampere Altraと未発表Qualcomm SoCに対応しAMD Turinはマルチソケット化"
summary: "coreboot 26.12が公開された。Ampere Altraサーバプロセッサと未発表Qualcomm SoCへの対応が加わり、AMD Turinはマルチソケット構成に対応した。AI支援貢献のルールも改定され、コミットメッセージへのAIクレジット行が禁止された。"
glossary:
  - term: coreboot
    definition: "PCやサーバの起動初期処理を担うオープンソースのファームウェア。"
  - term: SoC
    definition: "System on a Chip。CPUや周辺回路を1チップに統合した半導体。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

corebootプロジェクトは2026年4回目で最後のリリースとなる26.12を発表した [S13]。26.09以降で1,000超のコミット、100人超の作者（初参加25人超）が参加し、年間では4,000超のコミットになったとされる [S13]。公式ブログのURLは12月24日付だが、報道時刻は日本時間12月25日早朝に当たるため本号で扱う。時刻の根拠はMetadataのtimeBasisに記録した。

## 発表元の主張

【発表元の主張】新規SoCとしてAmpere Altra／Altra Max（arm64サーバ）と、ChromeOS/corebootでのコードネーム「Dougie」と呼ばれる未発表Qualcomm SoCへの対応が加わった [S13]。「Dougie」は公式製品名ではない [S13]。Ampere側ではTF-AがDRAMを初期化してcorebootへ入る構成で、起動可能イメージにはAmpereのTF-A、ボード設定、BL33署名鍵が必要であり、無くてもビルドは通るが起動しない警告が出る [S13]。最初の搭載ボードはADLINK Alvaである [S13]。

【発表元の主張】AMD Turinは単一ソケット前提を脱し、ソケットごとのPCIリソース発見やNUMA情報の公開などマルチソケット対応が進んだ [S13]。ASRock Rack TURIND8UDとAMDの参照ボードPurico、Titaniteが追加された [S13]。Haswellのネイティブメモリ初期化はBroadwell対応とLate Command Trainingを獲得した [S13]。外部データ解析コードの堅牢化も続き、ifdtoolには約15件の修正が入った [S13]。

【発表元の主張】AI支援貢献のルールが改定され、コミットメッセージにAIツールやベンダーをクレジットする行は禁止され、lintで検出される [S13]。従来の`AI-generated`タグ要求は廃止され、Signed-off-byの作者が責任を負う形になった [S13]。

## TechScopeの考察

【TechScopeの考察】サーバ向けarm64とマルチソケットx86の両方で対応範囲が広がったことは、corebootが組み込み・Chromebook中心からサーバファームウェアとしても現実味を増していることを示す。ただしファームウェアはボード個別対応が前提であり、署名鍵やベンダーバイナリへの依存も残る。AIクレジット行の禁止と作者責任の明確化は、生成AI時代の貢献ルールとして他プロジェクトの参考になる。

## 限界・不確実性

- 公式ブログ自体の公開時刻は未確認で、日付判定は報道時刻に基づく [S13]。
- 「Dougie」は未発表SoCのコードネームであり、製品仕様は公表されていない [S13]。
- 対応ボード以外での動作は保証されず、実機検証は利用者側の責任になる [S13]。

## 出典

- [S13] corebootプロジェクト「Announcing coreboot 26.12」（公式ブログ）。
