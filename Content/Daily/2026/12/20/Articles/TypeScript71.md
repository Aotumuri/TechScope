---
id: typescript-7-1-content-mappers
title: "遅報: TypeScript 7.1、VueやSQLファイルをコンパイラ自身が型検査。外部コード実行の明示が必須"
summary: "二次報道によると、TypeScript 7.1はContent Mappersにより、.vueや.svelte、CSS Modules、SQLなどを仮想TypeScriptとして型検査できるようにした。Go実装で失われていたコンパイラAPIも復活したが、マッパーは外部実行ファイルのため明示許可が要る。"
glossary:
  - term: Content Mapper
    definition: "非TypeScriptファイルを、元の位置へ対応付けられた仮想TypeScript表現へ変換し、コンパイラに型検査させる拡張。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

Microsoftは12月17日にTypeScript 7.1を公開した [S8]。対象期間前のため遅報として扱う。目玉はContent Mappersで、拡張子ごとに登録したマッパーが仮想TypeScript表現と位置対応を返し、エラーや定義移動を元の.vueや.sqlファイルへ指せる [S8]。

## 従来の課題と今回の変化

VueやSvelteでは、vue-tscやsvelte-checkのような包み込み道具がtscを補ってきた。TypeScript 7のGo実装化でその前提が崩れ、7.1はVolarの方式をコンパイラ本体の拡張点にした [S8]。Astro、CSS Modules、Ember、MDX、Svelte、Vue向けマッパーが挙げられ、一部はプレリリース段階である [S8]。Go実装で欠けていたプログラム的APIも旧APIの復活ではなく置き換えとして、typescript/sync、async、fs、astなどの入口に分かれて入った [S8]。

## 発表元の主張

二次報道が伝えるMicrosoft測定では、4スレッドの--noEmit検査が7.0比で最大2.2倍速くなり（対象により1.3倍の例もある）、メモリは5プロジェクトで26〜49%減った [S8]。--target es2026も安定化した [S8]。

## 独立した検証・反証

公式発表本文は取得できておらず、本記事は二次報道と、公式発表を引用する解説に基づく。マッパーの成熟度はばらつき、型検査はできてもJavaScript生成はしないため、実行にはバンドラ側の仕組みが別に要る [S8]。

## 何に使えるか

移行時は、まず既存チェッカと並行実行してエラーを比べるのが安全である。マッパーは外部コードを実行するため、コマンドラインでは--runExternalCodeの明示が必須で、VS Codeではワークスペース信頼と許可が要る [S8]。新規エラーを生みうる変更として、DOM型生成の変更と、分配的conditional typeの検査強化がある [S8]。

## TechScopeの考察

TypeScript 7.1は、速度の版だった7.0に対して、エコシステムが移行できるかを決める版である。Content Mappersが定着すれば、フレームワークごとの包み込み道具は薄くなる。反面、型検査が外部コード実行を含むようになり、CIでは依存関係と同じ審査が要る。

## 限界・不確実性

- 公式発表本文を直接読めておらず、数値は二次報道経由である [S8]。
- マッパーの一部はプレリリースで、安定版として扱える範囲は限られる [S8]。
- 公開は12月17日で、対象期間外の遅報である [S8]。

## 出典

- [S8] CodeBeast「TypeScript 7.1: content mappers, a new API and faster checks」（2026年12月20日、二次報道）。
