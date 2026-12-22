---
id: ietf-nat64-wkp-1918
title: "IETF、NAT64の Well-Known Prefix を非グローバルIPv4宛にも使えるよう標準化を承認"
summary: "RFC 6052の禁止を改め、64:ff9b::/96でプライベートアドレス等のIPv4宛先も表せるようにする文書がProposed Standardとして承認された。通知は12月21日付で時刻は未確認。"
glossary:
  - term: NAT64
    definition: "IPv6のみの端末がIPv4のみのサービスへ到達できるよう、アドレスとパケットを変換する仕組み。"
  - term: CLAT／PLAT
    definition: "CLATは端末側、PLATはネットワーク側の変換器。両方が対応して初めて通信が成立する。"
claimKinds:
  - analysis
---

## 何が起きたか

IESGは「Using the Well-Known IPv6 Prefix to Represent Non-Globally Reachable IPv4 Addresses」をProposed StandardとするProtocol Actionを通知した。通知は12月21日付で、時刻は確認できていないため、日本時間12月21日の通知かどうかは確定できない [S14]。従来RFC 6052は、変換器がWell-Known Prefix 64:ff9b::/96を非グローバル到達可能IPv4アドレスの表現に使うことを禁じていたが、本書はこれを「使ってよい（MAY）」に改める [S12] [S14]。設定選択肢を提供しない端末側変換器（CLAT）は既定で変換することが求められる。ネットワーク側変換器（PLAT）は無効化設定を提供し、設定で破棄しない限り変換するが、既存PLATの既定の破棄動作は変えるべきでないとされ、新規実装の既定も一律ではない [S12]。

## TechScopeの考察

IPv6のみのネットワークでは、社内のプライベートIPv4サービスへの到達が別プレフィックスの併用を強いてきた。単一のWell-Known Prefixで扱えるようになれば、端末側のアドレス合成と運用が単純になる。ただしMAYへの緩和であり、CLATとPLATの両方の対応が前提になる。暗黙のセキュリティポリシー（プライベート宛は変換されない前提）への影響も運用側で確認が要る。RFCとしての発行はこれからで、実装の追随が実効性を決める。

## 出典

- [S12] IETF Internet-Draft draft-ietf-v6ops-nat64-wkp-1918-14（2026年12月20日付）。
- [S14] ietf-announce Protocol Action通知（2026年12月21日付）。
