---
id: systemd-263-late
title: "遅報: systemd 263、初のRustコンポーネントと、硬化設定で壊れうる/runの修正"
summary: systemd 263が12月17日に公開された。初のRust製コンポーネントは任意のビルドオプションで、実務上の要点はProtectSystem=strict下で/runが読み取り専用になる修正など互換性変更の点検である。
glossary:
  - term: ProtectSystem=strict
    definition: サービスから見えるファイルシステム全体を読み取り専用にするsystemdの硬化設定。
claimKinds:
  - analysis
---

## 遅報としての位置づけ

systemd 263は2026年12月17日に公開された。正確な公開時刻は今回読んだ出典では確認できていないが、日付は対象期間（12月18日）より前であり、前号にも掲載されていないため遅報として扱う [S21]。

## 何が起きたか

systemd 263は、プロジェクト初のRust製コンポーネントsystemd-keyring-setupを含む [S21]。カーネルキーリングへ証明書を登録する実験的サービスで、Rustは任意のビルドオプションであり、コアのC実装の置換ではない [S21]。独立した検証記事によれば、Fedora Rawhideは同コンポーネントを含むがDebian sidは含まず、配布側の判断で有無が割れる [S21]。

## 重要性

運用者が先に点検すべきは互換性変更である。ProtectSystem=strict下で/runが誤って書き込み可能だった問題が修正され、PIDファイルやソケットを/runへ置いていたサービスは起動に失敗しうる。RuntimeDirectoryやReadWritePathsの明示が対処になる [S21]。ほかにも、ネットワーク名前空間ごとのvsock分離（配布版によって既定が異なり、Debian sidでは従来のまま）、重複JSONキーの拒否、実験的なptyブローカー、ファイルマニフェスト生成・検証、ポスト量子DNSSEC署名対応が含まれる [S21]。

## TechScopeの考察

見出しはRustだが、実務影響は硬化設定の「本来の姿」への修正にある。セキュリティ修正が互換性を壊す典型例であり、配布版へ263が入る前に自前のユニットを点検する価値が高い。

## 出典

- [S21] systemd 263の独立検証記事（Debian sidとFedora Rawhideで実測）。
