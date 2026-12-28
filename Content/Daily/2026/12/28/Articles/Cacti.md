---
id: cacti-nginx-admin-creation
title: "Cacti、nginx構成条件でログインなしに管理者アカウントを作成可能。修正版は未公開"
summary: "監視基盤Cacti 1.2.31とdevelopで、nginxがPHPファイルの存在確認をしない構成では、ログインなしで管理者アカウントを作成できる欠陥が公表された。CVSS 3.1は9.8（構成条件を攻撃複雑度に数えれば8.1）。修正版はなく、nginxへのファイル存在確認追加などの緩和策が示されている。"
glossary:
  - term: PHP-FPM
    definition: "PHPを実行する常駐プロセス管理機構。nginxからリクエストを受けて処理する。"
claimKinds:
  - analysis
---

## 何が起きたか

CactiのセキュリティアドバイザリGHSA-qpc4-4j9q-wc9gが2026年12月27日21時40分UTC（日本時間12月28日06時40分）に公表された [S15] [S22]。nginx＋PHP-FPMで、nginxがPHPファイルの存在確認をせずに転送する構成では、ログインしていない第三者が任意のページを開いて恒久的な管理者アカウントを作成できる [S15]。Rocky 9のパッケージ標準default serverや、nginx公式のPHP例が該当するとされる [S15]。深刻度はCVSS 3.1で9.8、nginx条件を攻撃複雑度「高」と数えれば8.1とアドバイザリ自体が併記している [S15]。CVEは未割当である [S15]。

仕組みは、ログイン確認をページ名で省略する判定が、URL末尾に付けた文字列に騙されることにある [S15]。PoCはアドバイザリ内に公開されている [S15]。

修正版はまだない。緩和策として、nginxのPHP locationへファイル存在確認を追加すること（default serverを含む全server block）、またはPHP-FPMのcgi.fix_pathinfo=0が示されている [S15]。コード修正案もアドバイザリに提示済みである [S15]。

【TechScopeの考察】落とし穴は「忘れられたdefault server」である。本体の仮想ホストを正しく設定していても、パッケージ標準のdefault serverが同じWebルートで有効だと成立しうる。運用者は設定全体を棚卸しすべきである。

## 限界・不確実性

- 影響する公開サイト数は不明である [S15]。実環境での悪用はアドバイザリに報告されていない [S22]。
- 検証は1.2.31中心で、developやプラグイン環境では未実施の部分がある [S15]。

## 出典

- [S15] Cacti「GHSA-qpc4-4j9q-wc9g」（GitHubセキュリティアドバイザリ）。
- [S22] ForeThreat「Cacti advisory describes an unauthenticated administrator bypass」（2026年12月28日、二次報道。公開時刻の判定に使用）。
