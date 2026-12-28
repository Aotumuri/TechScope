---
id: vim-modeline-command-execution
title: "Vim、細工ファイルを開くだけでコマンド実行。9.2.1608で修正"
summary: "端末版Vim 9.2.1608未満で、modelineから端末キーコードを設定でき、細工したテキストファイルを開くだけで作者の選んだOSコマンドが実行される欠陥CVE-2026-160591が公表された。GUI版は影響を受けず、修正は9.2.1608である。"
glossary:
  - term: modeline
    definition: "ファイル内に書かれたVim向け設定行。開いたときに自動適用される。"
claimKinds:
  - analysis
---

## 要点

VimのアドバイザリGHSA-f7c2-f595-5frh（CVE-2026-160591、二次報道では2026年12月27日20時00分UTC公開 [S21]）によれば、modelineで端末キーコードを設定でき、modelinestrict有効時でも回避できる [S16]。端末が自動送信するカーソル位置応答などをキー入力に化けさせ、ユーザーのキー操作なしにコマンドを実行させる [S16]。条件は、カーソル位置要求に応答する端末上のUnix系端末版Vimで、modeline有効（非rootでは既定）であること [S16]。GUI版は影響を受けない [S16]。tagsファイル経由ではnomodelineでも成立しうる [S16]。

修正は9.2.1608で、modelineとサンドボックスからのキーコード設定を拒否するようになった [S16]。

【TechScopeの考察】READMEのような無害に見えるファイルを開く行為が実行の引き金になる点が重要である。更新が難しい環境では、信頼できないファイルを開かないことが実質的な緩和策になる。

## 出典

- [S16] Vim project「Arbitrary Command Execution via Key Codes Set from a Modeline in Vim < 9.2.1608」（GitHubセキュリティアドバイザリ）。
- [S21] Reef Sentinel「Vim Flaw CVE-2026-160591」（2026年12月28日、二次報道。公開時刻の判定に使用）。
