# ことば帳

「言えそうで言えない英単語」をジャンル別に学習・仕分け・復習するiPhone向けExpoアプリです。

## 開発

```sh
npm install
npm run ios
```

Supabase未設定でも同梱fixtureで動作します。公開コンテンツ同期を使う場合は `.env.example` を参考に公開用URLとキーだけを設定してください。

Supabase連携は `ienai-voca`（project ref: `iiagwuhadiyvxcxivxku`、東京リージョン）へ設定済みです。`supabase db push` でmigrationを適用し、公開RPC、非公開schema、Storageバケット、v1 fixtureカタログを構成しています。Publishable Keyはローカルの `.env.local` に保存し、Gitへは含めません。

## 検証

```sh
npm run typecheck
npm test
npm run test:sql
npm run lint
npm run content:validate
npm run content:compile
npm run doctor
npm run export:ios
```

`content:compile` は単一fixture manifestから、同梱SQLite seed、アセットregistry、ローカルSupabase seedを再生成します。Supabase CLI起動後は `npm run supabase:test` で公開RPCと匿名権限を確認できます。

本番公開前に、fixture画像・確認用音声を権利処理済みの正式素材へ差し替えてください。
