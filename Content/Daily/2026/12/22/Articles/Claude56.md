---
id: anthropic-claude-opus-sonnet-5-6
title: "Claude Opus 5.6とSonnet 5.6、価格据え置きで独立評価首位。ただし生物・暗号・事前学習の依頼は旧モデルへ自動で回される"
summary: "AnthropicはOpus 5.6とSonnet 5.6を前世代と同価格で公開した。独立評価Artificial AnalysisではOpus 5.6が首位で、課題あたり費用も大きく下がった。一方、高リスク分野の依頼を旧モデルへ回す分類器が増え、使える範囲は分野で割れる。"
glossary:
  - term: effort（推論努力）
    definition: "モデルが答える前にどれだけ計算を使うかの設定。lowからmaxまで5段階あり、高いほど精度は上がりやすいが費用と時間も増える。"
  - term: Intelligence Index
    definition: "Artificial Analysisが9つの評価を合成した総合指標。版が変わると数値の意味も変わるため、v5.1同士で比べる必要がある。"
  - term: 分類器（classifier）
    definition: "依頼の内容を自動で判定する仕組み。ここでは高リスク分野と判定した依頼を、より弱い旧モデルへ回すために使われる。"
  - term: CB-2
    definition: "Anthropicの責任あるスケーリング方針の閾値の一つ。対策なしでは、十分な資源を持つチームが新規の化学・生物兵器を作るのに必要な希少な専門知識を与えうる水準を指す。"
  - term: 事前学習（pretraining）
    definition: "大規模言語モデルの土台を作る最初の学習段階。データ、トークナイザ、構造、最適化手法、規模の決め方が対象になる。"
claimKinds:
  - vendor-claim
  - independent-verification
  - analysis
---

## 価格は据え置き、Sonnet 5.6は無料プランの既定に

AnthropicはClaude Opus 5.6とClaude Sonnet 5.6を公開した。公式発表は12月21日付で、公式アカウントの投稿は19時36分UTC、すなわち日本時間12月22日4時36分と二次情報が伝えている [S1] [S3]。API価格は前世代と同じで、Opus 5.6が入力100万トークンあたり4ドル・出力20ドル、Sonnet 5.6が入力2ドル・出力10ドルである [S1]。両モデルともAWS、Google Cloud、Microsoft Foundryを含む全プラットフォームで使え、Sonnet 5.6は無料プランの既定モデルになった [S1]。モデルIDは `claude-opus-5-6` と `claude-sonnet-5-6` で、文脈長は100万トークンである [S1] [S2]。

従来の課題は、性能を上げるたびに課題あたりの費用が膨らむことだった。今回の変化は、トークン単価を変えずに、同じ課題をより少ないトークンで解く方向に進んだ点にある。ただし思考（thinking）は常時有効になり、切る指定はエラーになる [S1]。Sonnet 5.5を思考なしで使っていた利用者は、effortをLowにし、`max_tokens` を増やすよう案内されている [S1]。

## 発表元の主張

【発表元の主張】Anthropicの表では、Opus 5.6はFrontierCode 2.0 Mainで57.6%（xhigh effort）、Terminal-Bench 4.1で73.0%、Terminal-Bench-Science 0.1で79.3%（後2項目は最高effort）を記録した [S1]。同じ表でGPT-6.3 Astraは44.1%、67.3%、78.9%であり、科学研究では差が小さい [S1]。業務ワークフローのAutomationBench 1.5ではOpus 5.6の63.0%に対しGemini 4 Neonが71.0%で上回っており、全項目で首位ではない [S1]。RoboDojo Simの数値はAnthropic自身の実行、CVE Rediscoveryはサイバー・生物の対策を切った内部評価である [S1]。

【発表元の主張】Opus 5.6は視覚と空間把握が伸び、シミュレーションや可視化、3Dモデルの作成に強くなったとされる [S1]。Sonnet 5.6はClaude Codeで道具を多く文脈に取り込むため、既定設定では前世代より費用が約10%増える [S1]。Opus 5.6の一般公開は、高リスク分野の対策を強めるために遅らせたとAnthropicは説明している [S1]。

## 独立した検証・反証

【独立評価】Artificial AnalysisはIntelligence Index v5.1を5段階のeffortすべてで測り、Opus 5.6（max）が65点で首位、従来首位のFable 5.2より3点、Opus 5.5より10点高いと報告した [S2]。Opus 5.6（low）は59点で、Opus 5.5（max）の55点を上回る [S2]。課題あたり費用はOpus 5.6（xhigh）が3.35ドルで、Fable 5.2（max）の32.63ドルと同水準の知能を約10%の費用で得たとされる [S2]。単価は変わっていないため、節約は課題あたりのトークン使用量の減少による、と評価元は説明している [S2]。評価はAnthropicの既定フォールバック（旧モデルへの振り替え）を有効にして行われた点に注意が要る [S2]。

{{table:claude-56-cost}}

【独立評価】弱点も独立評価で示された。長い知識労働を測るAA-BriefcaseではOpus 5.6が1758 EloでOpus 5.5の1789 Eloを下回り、信頼区間の外だった [S2]。Sonnet 5.6も1732 EloでSonnet 5.5の1804 Eloを下回った [S2]。一方、AA-Omniscienceの幻覚率（誤答などの割合の定義は評価元の指標による）はOpus 5.6（max）31%で、Opus 5.5（max）50%から下がった [S2]。

## 使える範囲は分野で割れる

今回のもう一つの変化は、対策の範囲である。生物、サイバーセキュリティ、暗号、LLM事前学習の一部について、分類器が依頼を旧モデルへ回す [S1]。Opus 5.6は対策なしではCB-2閾値に達するとAnthropicが判断し、生物の依頼はOpus 5へ回される [S1]。Sonnet 5.6はCB-2未満だが、Sonnet系で初めて同じ生物対策が適用され、Sonnet 5.5へ回される [S1]。暗号と高度な数学では、暗号・数論・計算量理論・量子アルゴリズムの研究の大半が対象になり、Opus 5.5／Sonnet 5.5へ回される [S1]。事前学習の分類器はOpus 5.6のみで、事前学習データ、トークナイザ、構造、最適化、規模に関する作業が対象となり、Anthropicの推定では全セッションの0.1%未満である [S1]。一般的なコーディング、従来型の機械学習、微調整は対象外とされる [S1]。

Anthropicは対策が現時点では保守的で、正当な作業を止める場合があることを認めている [S1]。APIでは振り替えは開発者が有効化できる仕組みで、アプリ内では自動で働く [S1]。Opus 5.6はセルフサーブ利用では30日間のデータ保持が前提で、ゼロ保持は条件を満たす企業向けである [S1]。

## TechScopeの考察

【TechScopeの考察】選ぶ基準は単価ではなく、effortごとの課題あたり費用である。独立評価ではOpus 5.6の低effortが前世代の最高設定を上回るため、まずlowかmediumで自社の課題を測り、必要な場合だけ上げる運用が費用面で合理的である。ただしAA-Briefcaseの後退は、長い文書作業では前世代の方が良い場合があることを示す。生物・暗号・事前学習に近い研究では、最新モデルを指名しても旧モデルが答える場合があるため、応答したモデル名の確認が実務上の前提になる。

## 限界・不確実性

- Anthropicの比較表の数値は発表元の報告であり、他社モデルの実行条件は最高effort設定など条件がそろわない部分がある [S1]。
- Artificial Analysisの費用は同社の指標課題の平均であり、実際の請求額は課題の長さで変わる。誤差範囲は、取得時点で読んだ評価元の記事には示されていなかった [S2]。
- 分類器の誤判定率や、どの依頼が回されるかの正確な境界は公開されていない。対策は今後狭めるとされている [S1]。
- 発表時刻は公式ページに日付のみで、時刻は二次情報に基づく [S1] [S3]。
- 性能向上とトークン使用量削減の仕組み（学習方法や構造の変更）は、Anthropicが開示していない [S1]。

## 出典

- [S1] Anthropic公式発表「Introducing Claude Opus 5.6 and Claude Sonnet 5.6」。
- [S2] Artificial Analysis「Claude Opus 5.6 takes the #1 spot on the Artificial Analysis Intelligence Index」（評価元）。
- [S3] Lotook報道（公式投稿時刻19:36 UTCの確認）。
