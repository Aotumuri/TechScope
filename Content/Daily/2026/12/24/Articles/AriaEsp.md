---
id: draft-hong-ipsecme-aria-esp
title: "IPsec ESPでブロック暗号ARIAを使う個人提出ドラフトが公開。変換IDは未割当で相互運用はまだ成立しない"
summary: "ARIAをIPsec ESPのCBC、CTR、GCM各モードで使う方式を規定するInternet-Draftが公開された。AES向け既存仕様の置換として定義され、IKEv2による交渉規約も含む。ただし個人提出ドラフトで、IANA変換ID5件はすべて未割当のため、標準化も相互運用もまだ成立していない。"
glossary:
  - term: IPsec ESP
    definition: "IPパケットを暗号化・認証して運ぶIPsecの仕組み。暗号アルゴリズムの選択肢が標準で定められる。"
  - term: AEAD
    definition: "暗号化と認証を一体で行う方式。別途の完全性アルゴリズムと併用しない。"
claimKinds:
  - analysis
---

## 要点

draft-hong-ipsecme-aria-esp-00は、ブロック暗号ARIA（RFC 5794、128ビットブロック、鍵長128・192・256ビット）をIPsec ESPで使う方式を規定するInternet-Draftである [S14]。CBC、CTR、GCMの3モードを、それぞれAES向け既存仕様（RFC 3602、RFC 3686、RFC 4106）のARIA置換として定義し、IKEv2によるChild SA交渉の規約も定める [S14]。IKE SA自体の暗号化や、ARIAベースのPRF・完全性アルゴリズムは範囲外である [S14]。

ARIA-CBCとARIA-CTRは別途完全性アルゴリズムとの併用が必須で、ARIA-GCMはAEADのため別途完全性アルゴリズムと併用してはならない [S14]。ARIA-GCMのICV長は8・12・16オクテットで、16オクテット対応が必須とされる [S14]。IANAにはIKEv2暗号化変換ID5件の割当が要請されているが、現時点ではすべてTBDである [S14]。

## TechScopeの考察

【TechScopeの考察】既存のAES仕様を置換する形の定義は、実装と審査の負担を下げる一方、変換IDが割り当てられるまでは標準化されたベンダー間相互運用は成立しない。2011年にも同趣旨のドラフトがあった [S14]。ワーキンググループ文書ではなく個人提出であり、標準化される保証はない。既存ESP暗号化アルゴリズムの必須実装要件は変更されないため、現時点で運用者が取るべき行動はないが、ARIA採用を検討する地域・組織にとっては交渉方式のたたき台になる。

## 出典

- [S14] Hong「The Use of the ARIA Cipher Algorithm in IPsec ESP」draft-hong-ipsecme-aria-esp-00（2026年12月、2027年6月27日失効）。
