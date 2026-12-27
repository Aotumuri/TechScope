---
id: weekly-protocol-gaps
title: "仕様の隙間が署名を偽造させる: DNSSECとSMBで示されたプロトコルの穴"
summary: "DNSSECでは子ゾーンの正しい署名が親ゾーンの偽応答を認証してしまう欠陥の詳細が公表された。SMB署名nonce再利用はSambaが12月10日に修正し、12月23日にMicrosoftがWindows影響と緩和策を公表した。どちらも仕様の組み合わせの問題である。"
glossary:
  - term: DNSSEC
    definition: "DNS応答に署名を付け、改竄されていないことを検証する仕組み。"
  - term: nonce
    definition: "暗号処理で一度だけ使うべき値。再利用すると署名偽造につながる場合がある。"
  - term: wildcard
    definition: "存在しない名前にも一致してしまうDNSレコードの指定方法。"
  - term: NSEC
    definition: "DNSSECで「その名前は存在しない」ことを証明するレコード。"
  - term: ADビット
    definition: "応答がDNSSEC検証済みであることを示す印。"
claimKinds:
  - vendor-claim
  - independent-verification
  - analysis
---

## 何が起きたか

Unit 42は12月22日に、DNSSECのRFC群を組み合わせて形式検証した研究の詳細を公表した [S19]。署名済み子ゾーンの保有者が、RRSIGのLabelsを小さくした署名で親ゾーンのwildcardとしてキャッシュさせ、親のNSECと組み合わせて不存在名へADビット付き偽応答を返させる欠陥である [S19]。経路上の位置、鍵漏洩、設定ミスは不要とされる [S19]。

SMBでは、SMB 3.1.1のAES-128-GMAC署名でnonceが再利用される欠陥（CVE-2026-126983）をSambaが12月10日に修正し [S20]、12月23日にMicrosoftがWindows 11とWindows Server 2022・2025への影響を勧告ADV260003で公表した [S26]。セッションを別接続へbindする際にMessageId由来のnonceが同一鍵で再利用され、通信を傍受できる位置の攻撃者が署名を偽造できる [S20] [S26]。

平易に言い換えると次の3ステップである。(1)子ドメインの正しい署名を、親ドメイン側の名前にも効く形でキャッシュさせる。(2)存在しない名前への問い合わせに、その署名と「存在しない証明」を組み合わせる。(3)検証する側が偽の答えに「検証済み」の印（ADビット）を付けてしまう。SMB側も同様に、「一度だけ使うはずの値」が再利用されることで、本物そっくりの署名を作れてしまう。

## 独立した検証・反証

【独立評価】Unit 42の検証では、BIND 9.20.22、Knot Resolver 6.2.0、PowerDNS Recursor 5.4.0で偽応答にAD=1が付いた。Unbound 1.24.2は基本攻撃ではSERVFAIL、DS variantではAD=0の偽応答だった [S19]。2026年5月1日のスキャンでは、検証する公開リゾルバ62,618台中3,742台（6.0%）がキャッシュNSECから合成していたが、これは悪用テストではない [S19]。修正版はBIND 9.20.26など各ベンダから配布済みである [S19]。

【発表元の主張】Samba公式は、session bindのnonce再利用はMS-SMB2仕様の問題で、Windows含む他実装も影響すると明記する [S20]。Sambaの修正はAES-128-GMAC署名を削除してAES-128-CMACへ寄せるもので、Samba評価のCVSSは8.1、Microsoft評価は7.4である [S20] [S26]。前提条件として、DNSSEC側はaggressive synthesis（キャッシュから不存在を合成する機能）が有効なリゾルバで、親NSECが対象名を覆う場合に成立し、TLDの91.0%が使うNSEC3は攻撃経路外である [S19]。

## 対応の優先度

再帰リゾルバ運用者は修正版へ更新し、DNSSEC検証は有効のままにする [S19]。Samba利用者は修正版4.25.3等以降の最新版へ更新するか、未更新時は署名アルゴリズムからAES-128-GMACを外す緩和策を実施する [S20]。Windows側は修正版が未提供で、MicrosoftはSMB暗号化の強制、署名アルゴリズム順からAES-GMACを外す、SMB Multichannel無効化の3緩和策を示す [S26]。ただしSMB over RDMA環境では署名方式変更がBug Check 0x27のクラッシュを起こすため、暗号化強制のみが推奨される [S26]。CMACへの移行は署名処理がやや重くなる影響がある [S26]。AES-128-GMACのみを指定した設定は更新後に空リストとなり接続不可になるため、設定削除による既定化が推奨される [S20]。

## TechScopeの考察

【TechScopeの考察】2件に共通するのは、個々の仕様や実装が正しく見えても、組み合わせで検証の前提が崩れる点である。DNSSECでは「署名が正しい」ことと「その名前に対して正しい」ことがずれ、SMBでは「署名必須」が中間者対策の前提だった環境ほど影響が大きい。形式検証や仕様横断のレビューが、実装テストでは見つからない欠陥を掘り起こす好例である。

## 限界・不確実性

- DNSSECの修正自体は以前に配布済みで、週内の新規性は詳細手口と形式検証結果の公表である [S19]。
- SMB欠陥自体は対象週外の12月10日にSambaが修正済みで、週内の出来事は12月23日のMicrosoft勧告である [S20] [S26]。Windows修正版の提供時期は未公表である [S26]。
- どちらの攻撃観測も確認できていない。

## 出典

- [S19] Unit 42「A Valid Signature in the Wrong Zone: DNSSEC Insights From ACM CCS 2026」（2026年12月22日）。
- [S20] Samba公式セキュリティアドバイザリ「CVE-2026-126983」（2026年12月10日修正）。
- [S26] Microsoft Security Response Center「ADV260003: SMB AES-GMAC Signing Nonce Reuse」（2026年12月23日）。
