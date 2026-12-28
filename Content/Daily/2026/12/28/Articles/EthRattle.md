---
id: eth-rattle-verified-client
title: "AltLayer、未定義動作なしを証明したEthereum実行クライアントを発表。正しさ自体は証明対象外"
summary: "AltLayerが、AnthropicのRattleで書かれ「任意入力で未定義動作なし」を証明したEthereum実行クライアントeth-rattleを発表した。ただし証明はメモリ破壊などが起きないことで、Ethereum規則への適合は証明されておらず、初期版が不正ブロックを受理するバグも見つかった。未監査で、バリデータ運用や資金保持には使うなと警告されている。"
glossary:
  - term: 未定義動作
    definition: "言語仕様が結果を定めていない動作。メモリ破壊など予測不能な挙動の原因になる。"
  - term: 実行クライアント
    definition: "ブロック内の取引を実行し、状態変化が提出内容と一致するか検証するソフトウェア。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

AltLayerは2026年12月28日、Ethereum実行クライアントeth-rattleを発表したと報じられた [S13]。AnthropicのRattle（Rust方言）で書かれ、stateless／import／client／conformanceの4実行ファイルについて、任意入力で未定義動作がないことを証明したとリポジトリは主張する [S12]。公式テストは5コレクションで1,201,397件の成功が記録されているが、重複するケースを含む [S13]。Hegotá devnetでは37,047ブロックを再生し、Frame取引130万件超とleanSPHINCS証明573,110件を検証したとされる [S13]。

{{table:eth-rattle-claims}}

【発表元の主張】証明付きバイナリはx86-64 Linux向けリリースのみで、Cargoビルドには証明が付かない [S12]。証明は証明チェッカとCPUモデルへの信頼を前提とし、panicやリソース枯渇までは防がない [S12]。初期版0.1.0／0.2.0では、GethやRethが拒否する不正取引入りブロックを受理するバグが12月27日のレビューで見つかり、修正された [S13]。

【TechScopeの考察】この事例の教訓は明確で、「安全に実行される」ことと「正しい判定を下す」ことは別である。形式検証の対象を正確に切り分けて公表している点は評価できるが、「形式検証済みクライアント」という短絡した見出しは誤解を招く。未監査であり、実運用には使えない [S12]。

## 限界・不確実性

- 一次発表（X投稿）は開けておらず、発表日は二次報道に依拠する [S13]。
- アーカイブ状態保持なし、Docker／arm64配布なし、外部監査なしである [S12]。

## 出典

- [S12] alt-research「eth-rattle」（GitHubリポジトリ、証明の範囲と注意書き）。
- [S13] crypto.news「AltLayer unveils eth-rattle Ethereum client built with Anthropic's Rattle」（2026年12月28日、二次報道）。
