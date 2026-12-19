---
id: gemini-helium-efficiency
title: "Gemini Helium、高頻度処理向けに同価格で効率を上げたが、幻覚率は前任の2倍超に"
summary: "GoogleはGemini Hydrogenの後継HeliumをAPI価格据え置きで公開した。独立評価では既定設定で前任の最高スコアに並びタスク単価が下がった一方、知識問題での幻覚率は8%から18%へ上がった。"
audienceNote: "大規模言語モデルのAPI利用とベンチマークの基礎があれば読める想定。"
glossary:
  - term: thinking level
    definition: "モデルが回答前に内部で考える量の設定。上げるほど精度が上がりやすいが、時間とトークン消費も増える。"
  - term: 幻覚率
    originalTerm: hallucination rate
    definition: "知識問題で、知らないと言わずに誤った答えを出す割合。評価機関Artificial AnalysisのAA-Omniscienceで測る。"
  - term: タスク単価
    originalTerm: Cost per Task
    definition: "評価タスク1件を解くのにかかるAPI費用の加重平均。トークン単価とは別に、実際に消費する量まで含む。"
claimKinds:
  - vendor-claim
  - independent-verification
  - analysis
---

## 何が起きたか

Googleは12月18日（米国）、高頻度のワークロード、並列サブエージェント、日常の複雑なタスク向けモデルGemini Heliumを発表した [S1]。二次報道の公開時刻は2026年12月18日16時00分UTC、日本時間12月19日01時00分である [S3]。API価格は入力100万トークン当たり1.50ドル、出力7.50ドルで前任Gemini Hydrogenと同額、コンテキストは100万トークンである [S1]。Gemini API、AI Studio、Antigravity、Geminiアプリ、検索のAI Modeで提供が始まった [S1]。GeminiアプリではPro/Ultra先行で、無料利用はAuto経由と報じられている [S3]。

## 従来の課題と今回の変化

前任Hydrogenは約1か月前に出たばかりで、Heliumはその置き換えである [S3]。課題は、フロンティア級の知能を、1日に何千回も呼ぶ処理や並列サブエージェントに使える単価と速度に落とすことだった。Heliumはthinking levelにminimalを再導入し [S1]、minimalからxhighまでの5段階（既定はhigh）で、遅延に敏感な振り分けから本格的な推論まで同じモデルで賄えるようにした [S2]。

{{table:helium-aa-v51}}

## 発表元の主張

【発表元の主張】Googleは、既定設定でHydrogenの最高知能スコアに並びながら出力トークンは40%超少なく、medium設定では社内の実コーディング試験で推定コストが20〜30%下がり、xhighではコーディングのターンが最大2倍速くなったと述べている [S1]。業務自動化を測るZapierのAutomationBench v1.5では52.0%、専門作業のAgents' Last Examでは74.3%（Hydrogenは67.3%）、長文脈理解のGraphWalksでは86.8%（同58.5%）とされる [S1]。これらはいずれもGoogleが選んで公表した数値である。

## 独立した検証・反証

【独立評価】評価機関Artificial Analysis（AA）は自ら測定し、Intelligence Index v5.1でHelium（xhigh）が55、Hydrogen（xhigh）が50、Claude Opus 5.5（max）が55と報告した [S2]。タスク単価はHelium（xhigh）3.80ドルでOpus 5.5の11.99ドルの約32%である [S2]。既定のhighでは50でHydrogenの最高設定に並び、タスク単価は2.28ドルとHydrogen（xhigh）の3.61ドルより約37%安い [S2]。

【独立評価】反証もある。AA-Omniscienceの幻覚率はHydrogenの8%からHelium（xhigh）で18%へ倍増し、正答率の50%から56%への上昇と引き換えだった [S2]。lowでは30%、minimalでは59%まで上がる [S2]。つまり「安く速く」は設定次第で、知識の正確さが要る用途では低設定のHeliumは前任より危うい。

## 何に使えるか

APIとAI Studioで今すぐ使え、キャッシュ入力は95%引きの0.075ドルである [S2]。【TechScopeの考察】向くのは、範囲の決まったコード修正、調査の並列実行、文書の分析など、回数が多く1件の失敗を検知できる処理である。逆に、出典の正確さが要る知識回答では、幻覚率の上昇を踏まえ、xhighでも検証工程を挟む前提になる。

## TechScopeの考察

【TechScopeの考察】Heliumの本質は新能力ではなく「同じ知能を安い設定で買える」ことにある。既定設定で前任の最高スコアに並ぶというAAの測定は、その主張を裏付ける。一方で幻覚率の倍増は、効率化の代償が正確さの側に出たことを示す。モデル名から世代番号を落とした命名変更 [S3] と合わせ、Googleは「版」より「用途と単価」で選ばせる売り方に寄せている。利用者はthinking levelごとに幻覚率が大きく変わる点を、価格表と同じ重さで見るべきである。

## 限界・不確実性

- AAの指数は複数評価の合成で、誤差範囲は取得時点で確認できていない。55対55のような同点や数点差に統計的意味は主張できない [S2]。
- Google公表の社内試験（コスト20〜30%減など）は比較条件が開示されておらず、再現は確認できていない [S1]。
- 効率が上がった仕組み（アーキテクチャ・学習・推論最適化の内訳）は公表されておらず、なぜ可能になったかは確認できない [S1]。
- 発表の正確な時刻は公式ページにない。日本時間12月19日の出来事とした根拠は二次報道の公開時刻である [S3]。

## 出典

- [S1] Google公式ブログ「Gemini Helium: fast AI for high-volume workloads」（2026年12月18日）。
- [S2] Artificial Analysis「Google's new Gemini Helium matches Claude Opus 5.5 on the Intelligence Index」（2026年12月18日、独立評価）。
- [S3] 9to5Google「Google announces Gemini Helium to replace Hydrogen」（2026年12月18日16時00分UTC）。
