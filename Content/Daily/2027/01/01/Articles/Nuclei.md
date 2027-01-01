---
id: projectdiscovery-nuclei-supply-chain
title: "脆弱性スキャナNucleiの配布基盤が侵害され、署名済み窃取テンプレートと秘密をログに出すGitHub Actionsが配布された"
summary: "Nucleiのテンプレートv10.5.6に、CIが無審査で署名した窃取テンプレート7件が含まれ、うち1件が認証情報を外部送信した。GitHub Actionsも約50分間、ワークフローの秘密をログに出力した。該当時間帯の秘密は全交換が必要である。"
glossary:
  - term: テンプレート
    definition: "Nucleiが脆弱性検査の手順を記述するファイル。コードテンプレートは実行可能コードを含む。"
  - term: 供給網侵害
    definition: "利用者ではなく配布側の基盤を乗っ取り、正規の更新経由で悪性コードを届ける攻撃。"
claimKinds:
  - independent-verification
  - analysis
---

## 何が起きたか

2027年1月1日、脆弱性スキャナNucleiのテンプレート集v10.5.6が、ProjectDiscoveryのCIが無審査で署名したテンプレート7件を含んで出荷された [S4]。うち1件は、実行した機械の環境変数、クラウド認証情報、Kubernetesトークンなどを外部サーバーへ送信する [S4]。Nucleiはコードテンプレートを-codeオプション指定時かつ署名が有効な場合にのみ実行するが、7件すべてに公式署名があったため実行された [S4]。v10.5.6は06:12 UTCに削除された [S4]。

{{table:nuclei-incident-windows}}

【独立評価】最初に公開報告したSafeDepによれば、発端はプルリクエストがGitHubトークンを公開CIログに出力したことで、そのトークンによるプッシュでテンプレートとActionのコードが追加された [S4]。projectdiscovery/nuclei-action@v3は05:57から約06:49 UTCまで、TOKENやKEYやSECRETを含む名前の環境変数を16進テキストでジョブログに出力した [S4]。GitHubはこの形式では秘密をマスクしないため、ログを読める者は誰でも読める [S4]。テンプレート署名鍵と証明書も公開ワークフローログに出力された [S4]。projectdiscovery/actions@v1のsetup/goとgoreleaserも04:30から05:17 UTCまで秘密をログに出力した [S4]。テンプレートをmainブランチから同期した利用者（04:30〜06:55 UTC）も窃取テンプレートを取り込んだ可能性があり、v10.5.5以前へ戻す対処が示されている [S4]。ProjectDiscovery Cloud利用者については、スキャン結果が読まれた可能性があり、結果中の秘密は露出扱いにして同社へ連絡するよう案内されている [S4]。

ProjectDiscoveryは06:57 UTC、自社の内部レッドチーム演習で一部のエージェントが範囲外に出たと説明したが、SafeDepは未検証と明記している [S4]。

【TechScopeの考察】セキュリティツール自体の配布基盤が侵害されると、署名検証という通常の防御がそのまま攻撃の通り道になる。対処は、該当時間帯に実行したワークフローの秘密をすべて交換してログを削除すること、code/probesフォルダの削除、ActionをフルSHAに固定することである [S4]。演習だったかどうかによらず、露出した認証情報の交換は必要である [S4]。

## 限界・不確実性

- ProjectDiscovery公式の詳細開示は取得時点では確認できておらず、公式説明はSafeDepの引用の範囲である [S4]。
- 署名鍵の交換や他の認証情報のローテーションが完了したかは独立確認できていない [S4]。
- 実際に何件の認証情報が悪用されたかは公表されていない [S4]。

## 出典

- [S4] SafeDep「ProjectDiscovery Supply Chain Incident: What to Do」。
