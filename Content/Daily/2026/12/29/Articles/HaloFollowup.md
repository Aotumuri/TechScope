---
id: halo2shell-exploitation-followup
title: "Halo2Shell続報、実悪用を観測。未更新の自己ホスト型は更新と侵害点検が必須"
claimKinds:
  - independent-verification
  - analysis
---

## 何が起きたか

前号で扱ったHaloPSAの公開エクスプロイトHalo2Shellについて、Huntressは2026年12月28日08時47分UTCから実悪用を観測したと更新した [S14]。影響を受けた1組織では3つのIPアドレスから計223件の悪用リクエストがあり、封じ込めが行われ、プログラム実行の証拠は見つからなかった [S14]。対象組織は修正版を未適用だった [S14]。

【独立評価】公開エクスプロイトは管理者APIキー作成、管理者パスワードリセット、サーバー上でのプログラム実行が可能と解析されている [S14]。修正版はstable 2.250.115とbeta 2.264.9で、ホスト型は全て修正済みとされる [S14]。

【TechScopeの考察】更新しても既に入られた攻撃者は消えないため、自己ホスト型は更新に加え、不審なAPIアプリケーションや管理者変更の点検が必要である [S14]。

## 出典

- [S14] Huntress「Public Halo2Shell Exploit Gives Unauthenticated Attackers SYSTEM Access on HaloPSA Servers」（更新版）。
