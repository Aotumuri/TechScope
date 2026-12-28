---
id: zerolang-v0-20-0
title: "zerolang v0.20.0、エージェント生成バイナリの検証基盤でhost-abi-v1を確定"
summary: "Vercel Labsのzerolang v0.20.0が公開され、Linux/macOS/Windows共通のhost-abi-v1が33ホストスロットで確定した。エージェントが書いた機械語をコンパイルなしで検証・実行するツールチェーンで、証明キャッシュ束や証明書検証も強化された。ホスト直接実行はサンドボックス化されない点に注意が要る。"
glossary:
  - term: ABI
    definition: "Application Binary Interface。バイナリとホスト環境の間の呼び出し規約。"
claimKinds:
  - analysis
---

## 要点

zerolangはエージェントが書いた機械語をコンパイルなしで検証・実行するツールチェーンで [S23]、v0.20.0ではhost-abi-v1がLinux・macOS・Windows共通の33ホストスロットで確定した [S18]。Windows/macOSネイティブランチャーは環境変数を除去し、DLL検索をSystem32に制限し、不正なMach-O署名IDを拒否する [S18]。動的PIEバイナリ向けのrun-elf／fuzz／trace-elf拡張、検証済みカタログ追加（WebSocket、Protobuf、MessagePackなど）、proveの証明キャッシュ束と証明書検証強化も含まれる [S18]。ライセンスはApache-2.0とされる [S23]。

【TechScopeの考察】論点は「エージェント生成コードをどう信頼するか」であり、ABI確定と証明の携行はその基盤整備である。ただし移植可能性は安全性の証拠ではなく、ホストで直接実行するバイナリはサンドボックス化されない点に注意が要る。

## 出典

- [S18] Vercel Labs「zerolang Releases」（GitHub、v0.20.0リリースノート）。
- [S23] AICoder「Vercel Labs Releases zerolang v0.20.0」（2026年12月28日、二次報道。公開時刻とライセンスの判定に使用）。
