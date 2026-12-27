---
id: vercel-ai-gateway-auto-routing
title: "Vercel AI Gateway、判定モデルが難易度で振り分けるAuto Routingを公開ベータ化"
summary: "VercelがAI GatewayのAuto Routingを公開ベータにした。モデル名の代わりにvercel/autoを指定すると、判定モデルが依頼を4段階の難易度に評価して振り分ける。プロンプトキャッシュが温かい間は原則同一モデルに固定する（能力差が大きい場合は例外）。ルーティング手数料はないが判定呼び出しの料金はかかる。BYOKは未対応である。"
glossary:
  - term: プロンプトキャッシュ
    definition: "過去の入力（会話履歴やファイル内容など）の処理結果を再利用して費用と遅延を下げる仕組み。モデルを切り替えると失われる。"
  - term: BYOK
    definition: "Bring Your Own Key。利用者が自分のAPIキーを持ち込んで使う方式。"
claimKinds:
  - vendor-claim
  - analysis
---

## 何が起きたか

Vercelは2026年12月27日08時44分（日本時間）に、AI GatewayのAuto Routing公開ベータを発表した [S8]。アプリケーションが `vercel/auto` を指定すると、判定モデル `vercel/decision` が依頼をLight、Standard、Advanced、Frontierの4段階に評価し、能力と推定コストで順位付けしたモデルへ振り分ける [S8]。判定モデル自体はユーザー向け回答を生成しない [S8]。

【発表元の主張】プロンプトキャッシュが温かい間は原則として同一モデル・同一プロバイダに固定するsession affinity（会話を同じ相手に留める仕組み）を採用するが、より高能力なモデルへの切替の利益がキャッシュ喪失コストを上回る場合は切り替える [S8]。順位付けは能力が優先で、キャッシュ調整後の価格が第二の基準である [S8]。ツール結果のターンでは追加の判定呼び出しをしない [S8]。対応はAI SDK 6以降、OpenAI Chat Completions、OpenAI Responses、Anthropic Messages APIである [S8]。価格はルーティング手数料なしで、実際に回答したモデルの通常料金に加え、判定呼び出しが走った場合はその料金もかかる [S8]。

{{diagram:vercel-routing}}

## TechScopeの考察

【TechScopeの考察】モデル選択そのものをゲートウェイ側の判定モデルに委ね、キャッシュ費用まで含めて最適化する点が設計上の変化である。一方、振り分け先一覧はベンチマークに基づくキュレーションで将来自動更新されるため、同じ `vercel/auto` でも挙動が変わり得る [S8]。品質・コスト削減の定量ベンチマークは公式発表に示されておらず、「安くなる」と断定はできない。BYOK未対応と、回答モデルのデータ保持条件がチーム設定に従う点も導入時の確認事項である [S8]。

## 限界・不確実性

- 実トラフィックでの品質・コスト削減を独立に検証した評価は確認できていない。
- 判定モデルの誤判定率や、難易度評価の方法は公表されていない [S8]。
- 公開ベータであり、仕様や価格が変わる可能性がある [S8]。

## 出典

- [S8] Vercel「Auto Routing is now available on AI Gateway」（2026年12月27日、公式changelog）。
