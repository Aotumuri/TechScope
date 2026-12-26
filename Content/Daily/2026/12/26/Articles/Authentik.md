---
id: authentik-cve-2026-160086-160087
title: "authentik認証バイパス2件、修正から約1か月後にCVEが公開。CVEフィード依存運用の盲点"
summary: "authentikの認証バイパス2件のCVEレコードが12月26日に公開された。修正版は11月25日に出ており、CVEフィードだけを見る運用では約1か月検知できなかった可能性がある。"
glossary:
  - term: forward-auth
    definition: "リバースプロキシが認証を外部の認証基盤に問い合わせ、許可された場合だけアプリへ通す方式。"
  - term: federated OIDC
    definition: "外部のIDプロバイダが発行したトークンを受け入れてログインさせる連携方式。"
claimKinds:
  - analysis
---

## 何が起きたか

authentikの認証バイパス2件、CVE-2026-160086とCVE-2026-160087のレコードが2026年12月26日02時04分UTC（日本時間11時04分）に公開された [S13]。ただし公式アドバイザリと修正版2026.5.9／2026.8.7は2026年11月25日に公開済みである [S13]。

160086はnginx forward-authモードで、ゲートウェイとoutpostがリクエストパスを異なる形で解釈するため、細工したリクエストが内部エンドポイント向けの認証免除を主張し、保護リソースとして配信される問題である [S11]。影響はnginx forward-auth統合のみで、匿名で読み書きできる [S11]。160087はfederated OIDCソースのJWTがusernameのみで既存ユーザに一致し、任意の既存ユーザとして振る舞えるうえ、アカウントがサービスアカウント化される問題である [S12]。影響はOAuth2プロバイダがfederated OIDCのJWTを受け入れる構成のみである [S12]。CVSS 3.1はそれぞれ9.1と8.7と報じられている [S13]。同じ修正版では全デプロイに影響するリクエストスマグリング（GHSA-hp5v-fgcf-jhrh、CVSS 3.1で9.0）も直っている [S13]。

## TechScopeの考察

【TechScopeの考察】今回の新規性は脆弱性そのものではなく、CVE公開が修正の約1か月後だった点にある。CVEフィード駆動のスキャナやチケット運用は、その間これらを検知できなかった可能性がある [S13]。アクセス制御を担う製品については、プロジェクトのセキュリティアドバイザリ自体を購読し、CVEを補助として扱うべきである。未更新の場合は2026.5.9／2026.8.7以降へ上げ、outpost側も同版に揃え、説明のつかないサービスアカウント化がないか確認したい [S13]。160086については回避策がなく、更新まではforward-auth統合の停止が勧められている [S11]。160087については公式の回避策はないが、更新まではfederated OIDCソース側で利用者が自分のusernameやnicknameを自由に設定できないようにすることが推奨されている [S12] [S13]。

## 限界・不確実性

- 悪用の報告は確認時点ではなく、アドバイザリにも攻撃への言及はない [S13]。
- CVSS値は二次報道に基づく。公式アドバイザリ本文にはスコアの記載を確認できなかった [S11] [S12]。
- 2026.5系のサポート継続期間は確認した出典では分からなかった。

## 出典

- [S11] authentik「Unauthenticated Access via Path Normalization Differential in Nginx Forward-Auth Mode」（GHSA-55mc-jpww-xm3p、公式アドバイザリ）。
- [S12] authentik「Federated JWTs matched to existing users by username」（GHSA-6v2c-352p-ghmw、公式アドバイザリ）。
- [S13] CloudNews「authentik flaws: patched in November, CVEs in December」（2026年12月26日、二次報道）。
