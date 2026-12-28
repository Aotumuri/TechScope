---
id: halo2shell-halopsa-exploit
title: "HaloPSA、ログイン不要でSYSTEM権限を奪える公開エクスプロイト。ホスト型を全停止し同日復旧"
summary: "MSP向け業務基盤HaloPSAに、ログインなしでサーバのSYSTEM権限まで奪えるエクスプロイト連鎖「Halo2Shell」が公開され、ベンダーはホスト型全インスタンスを停止した。12月28日15時25分（日本時間）にパッチ済みで復旧し、セルフホスト向け修正版も配布された。悪用の確認報告はないが、初期段階は痕跡が残りにくい。"
glossary:
  - term: PSA
    definition: "Professional Services Automation。MSPのチケット・請求・顧客管理を担う業務基盤。"
  - term: MSP
    definition: "Managed Service Provider。他社のIT運用を請け負う事業者。"
claimKinds:
  - vendor-claim
  - independent-verification
  - analysis
---

## 何が起きたか

研究者がHaloPSAのエクスプロイト連鎖「Halo2Shell」と動作するPoCを公開した [S6]。ベンダーは12月28日06時39分（日本時間）にAPIチケット作成のセキュリティ問題を確認し、同07時37分に予防措置としてホスト型全インスタンスを停止した [S5] [S6]。追加の脆弱性も確認され、同15時25分に全ホスト型へパッチを適用して復旧し、セルフホスト向けファイルも配布した [S5]。根本原因分析（RCA）は7日以内に公表予定である [S5]。

{{diagram:halo-timeline}}

## 攻撃の仕組みと影響

Huntressの静的解析によれば、匿名のPOSTリクエストがSlack取り込みフラグで匿名ゲートを迂回し、攻撃者がSQLを実行して管理者APIキーを作成し、メールテンプレートプレビュー経由でコード実行、最終的にSYSTEM権限へ昇格する [S6]。検証されたのは2.250.112で、影響バージョン一覧はベンダー未公表のため、セルフホストは全て潜在的に影響ありとみなすべきとHuntressは指摘する [S6]。修正版はStable 2.250.115／Beta 2.264.9とされる [S6]。

【発表元の主張】ベンダーはWAFログに侵害の証拠はないとしている [S5]。

【独立評価】Huntressもパートナー環境で悪用を観測していないが、データベースアクセスやAPIキー作成などの初期段階はプロセスを起動しないため、エンドポイント監視では否定できないと注意している [S6]。

【TechScopeの考察】PSAは顧客の認証情報や資産情報を集約するため、MSP自身が侵害されると下流の全顧客へ波及する。セルフホスト運用者は修正版適用に加え、不審なAPIアプリケーションや管理者パスワード変更の有無を点検し、匿名・未認証機能は当面無効のままにすべきである [S6]。

## 限界・不確実性

- CVEは未割当で、公式CVSSもない。影響バージョン範囲は未公表である [S6]。
- セルフホスト側での侵害有無は未確認である [S6]。
- 追加脆弱性の全容はRCA公表待ちである [S5]。

## 出典

- [S5] Halo Service Solutions「Status Page - Security Issue」（公式ステータス、2026年12月28日）。
- [S6] Huntress「Public Halo2Shell Exploit Gives Unauthenticated Attackers SYSTEM Access on HaloPSA Servers」（2026年12月28日、独立分析）。
