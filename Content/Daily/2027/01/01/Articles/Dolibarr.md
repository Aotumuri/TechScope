---
id: dolibarr-ldap-empty-password
title: "Dolibarr、Active Directory連携の一部経路で空パスワードによる管理者ログインが可能。修正を含む正式リリースは未配布"
claimKinds:
  - analysis
---

## 何が起きたか

Dolibarr ERP CRMのCVE-2026-163740が2027年1月1日に公表された [S20]。LDAP認証でサーバータイプがactivedirectoryの構成のうち、openid_connect併用時のWebログイン、WebDAV、Webサービスキー所持時のSOAPという3経路では、空パスワードのバインドを成功と誤認し、任意のユーザーとしてログインできる [S20]。通常のldap単独のWebログインは2014年以来の空パスワード拒否により対象外である [S20]。影響は8.0.0から24.0.4とされるが、修正プルリクエストでは24.0.5までとされており表記が食い違う [S20]。CVSS 4.0で9.3と評価されている [S20]。修正は2026年12月29日に24.0ブランチへマージされたが、2027年1月1日時点で修正を含む正式リリースはないとされる [S20]。

【TechScopeの考察】LDAPの未認証バインドという仕様上の挙動を、認証成功と取り違える古典的な欠陥である。該当構成では修正の手動適用、不要なWebDAVやWebサービスの無効化、openid_connectとLDAPの併用回避が先決になる [S20]。

## 出典

- [S20] Corgea「Dolibarr LDAP empty password login bypass (CVE-2026-163740)」。
