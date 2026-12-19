---
id: github-apps-workload-federation
title: "GitHub Apps、ActionsワークフローのOIDCトークンを資格情報として信頼。秘密鍵の保管が不要に"
summary: "GitHubはAppsのworkload federationをpublic previewにした。信頼したワークフローがOIDCトークンと引き換えに短命のinstallation tokenを得るため、App秘密鍵をActions secretsに置く必要が減る。"
glossary:
  - term: OIDC
    originalTerm: OpenID Connect
    definition: "ワークフローの実行主体を証明するトークンを発行する仕組み。長期の秘密鍵の代わりに、短命の証明で認証できる。"
  - term: installation access token
    definition: "GitHub Appがインストール先のリポジトリで操作するための短命トークン。権限はAppの許可範囲に限られる。"
  - term: workload federation
    definition: "外部の実行主体が発行した短命トークンを信頼し、長期の秘密鍵なしに資格情報を交換する連携方式。"
claimKinds:
  - analysis
---

## 何が起きたか

GitHubは12月18日19時13分UTC（日本時間12月19日04時13分）、GitHub Appsのworkload federationをpublic previewとして発表した [S16]。信頼したActionsワークフローがOIDCトークンをfederated credentialとして提示し、installation access tokenと交換できる [S16]。

{{diagram:github-oidc-exchange}}

## 使い方と制限

組織所有者またはApp管理者が、リポジトリ、ワークフローファイル、ブランチ、イベント種別を指定したポリシーを作る [S16]。ワークフロー側はactions/create-github-app-token v3.5.0以降でclient-idを指定し、private-keyを省略し、id-token権限のwrite付与を行う [S16]。ポリシーはApp当たり最大10件で、各ポリシーは1リポジトリ・1ワークフローファイル・1ブランチに限られる [S16]。preview対象は所有organization内でのみインストール可能なprivate GitHub Appsと同一organization内のワークフローで、発行者は現時点でGitHub Actionsのみである [S16]。

## TechScopeの考察

【TechScopeの考察】CI/CDで長期秘密鍵をsecretsに置く運用は、漏洩時の影響範囲とローテーション負荷が常について回る。短命トークンへの置き換えは、その両方を構造的に減らす。ただし一般的な運用上の注意として、移行が終わるまでは既存の秘密鍵自体は有効なままで、secretsから消すだけでは失効しない。移行完了後に鍵を無効化する手順まで含めて初めて効果が出る。ポリシー上限10件 [S16] は、大規模organizationでは設計上の制約になりうる。

## 限界・不確実性

- public previewであり、対象Appと発行者の範囲は限られる [S16]。
- ポリシーや鍵の監査ログの詳細は、取得した発表の範囲では確認できていない。

## 出典

- [S16] GitHub Changelog「GitHub Apps now trust Actions workflows as credentials」（2026年12月18日19時13分UTC）。
