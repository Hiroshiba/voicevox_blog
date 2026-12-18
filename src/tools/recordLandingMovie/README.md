# トップページの紹介動画を録画するツール

このツールは、AI がソースコードを読み書きして保守することを前提に作られています。
複雑なコードをすべて自力で読み解く必要はありません。修正は AI に依頼してください。

## ローカルで録画する

録画ツールは Linux x64 専用です。WSL 上の Linux でも実行できます。
`curl`、`tar`、`7z`、`ffmpeg`、`ffprobe` を用意し、`127.0.0.1` のポート `50021` と `5173` を空けておきます。

以下のコマンドをリポジトリのルートで実行します。

```bash
pnpm install

# Chromium の動作に必要なライブラリが不足している場合
# pnpm exec playwright install-deps chromium

# 録画用の Chromium をインストール
pnpm run recordLandingMovie install-browser

# 紹介動画を録画
pnpm run recordLandingMovie record
```

`record` は VOICEVOX ENGINE とブラウザー版エディターを自動で準備し、録画中だけ起動します。
`src/pages/talk/` の動画 `landing.mp4` とサムネイル `landing-movie-thumb.png` が更新されます。

コマンドやオプションは `pnpm run recordLandingMovie --help` で確認できます。

## クレジット

- VOICEVOX:ブイブイ・コバコ
- VOICEVOX:四国めたん
