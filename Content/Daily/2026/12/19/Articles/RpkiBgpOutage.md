---
id: cloudflare-ripe-rpki-bgp-analysis
title: "遅報: RPKI障害でInvalid経路が数千件可視化。CloudflareとRIPE NCCがBGP観測を公開"
summary: "遅報。11月のRIPE NCC RPKI障害のBGP影響分析はRIPE Labsで12月17日に初出、Cloudflareが再掲した。RFC 10097未実装の検証器では未有効の証明書で検証が消え、Invalid経路が数千件見える一方、Valid経路は最大85件が不可視化した。"
glossary:
  - term: RPKI
    originalTerm: Resource Public Key Infrastructure
    definition: "IPアドレスの正当な発信元を証明書で示す仕組み。経路の乗っ取りや誤発信を検証で弾くために使う。"
  - term: NotFound
    definition: "RPKI検証で、対象経路を裏付ける証明が見つからない状態。Invalid（証明と矛盾）とは異なり、通常は受け入れるのが推奨される。"
claimKinds:
  - analysis
---

## 何が起きたか

遅報である。11月18日のRIPE NCC RPKI障害がBGPに与えた影響の分析は、RIPE Labsで2026年12月17日に初出し、Cloudflareが12月18日16時45分UTC（日本時間12月19日01時45分）に再掲した [S17]。前号に掲載されていないため遅報として扱う。障害自体は11月の出来事で、本記事はその観測分析を扱う。

前提として、RPKI検証の結果はValid（証明と一致）、Invalid（証明と矛盾）、NotFound（証明が見つからない）の三状態である。通常はInvalidだけが拒否され、ValidとNotFoundは受け入れられる。今回の問題は、検証結果そのものが消えて全てNotFound化した点にある。

{{diagram:rpki-outage-flow}}

## 仕組みと観測結果

トラストアンカー証明書は有効期間開始（14時25分43秒UTC）の最大約15分前に公開過程へ入り、未有効の証明書を取得した、RFC 10097未実装の検証器では当該アンカー配下の検証結果が全て消えた [S17]。当時の標準ではトラストアンカー証明書に対するfailed-fetch（前回の有効な状態を使い続ける）挙動が未定義で、対策を定めたRFC 10097は障害当日に発行された [S17]。最大シェアのRoutinatorは当時未実装で、rpki-clientは2024年6月の9.1で対応済みだった [S17]。

BGP観測では、従来Invalidだったプレフィックスが数千件規模でNotFoundとして可視化した。多くは発信元ASが正しくmaxLengthが誤っていたものだった [S17]。従来Validだったプレフィックスは最大85件が不可視化し、NotFoundを拒否する上流にフィルタされたとみられる [S17]。BGP UPDATE量は前後を大きく上回り、RPKI状態をBGP community（経路に付ける属性タグ）に格納するネットワークが不要なchurn（経路情報の頻繁な更新）を発生させた [S17]。

## TechScopeの考察

【TechScopeの考察】教訓は3点に集約される。RFC 10097の実装、検証器の多様化、そしてValidとNotFoundの両方を受け入れるfail-open（障害時に通す側へ倒す設計）である [S17]。NotFoundを拒否する運用は、検証基盤の障害をそのまま到達性障害に変える。RPKI状態を推移的属性に格納しないというRFC 10102の推奨も、今回のchurnで裏付けられた [S17]。経路セキュリティの基盤自体が単一障害点にならない設計が問われている。

## 限界・不確実性

- 分析はRIPE RISコレクタで安定していたセッションに限られ、インターネット全体の完全な姿ではない [S17]。
- Invalid可視化の正確な件数は図表中心で、本文では数千件規模とされる [S17]。

## 出典

- [S17] Cloudflare Blog「Observing BGP during an RPKI outage」（2026年12月18日16時45分UTC、RIPE NCC共著）。
