# トップページの紹介動画を録画するツール

## ローカルで録画する

Linux または WSL で `curl`、`tar`、`ffmpeg`、`ffprobe`、日本語フォントを用意します。
Node.js は [`.node-version`](../../../.node-version)、pnpm は [`package.json`](../../../package.json) で指定したバージョンを使います。
「ブイブイ・コバコ」と「四国めたん」が使える VOICEVOX ENGINE を `127.0.0.1:50021` で起動します。WSL では Windows 側で起動したエンジンも使えます。

以下のコマンドはリポジトリのルートで実行します。

```bash
pnpm install

# Chromium の動作に必要なライブラリが不足している場合
pnpm exec playwright install-deps chromium

# 録画用の Chromium をインストール
pnpm run recordLandingMovie install-browser

# VOICEVOX のブラウザー版エディターを起動
pnpm run recordLandingMovie serve
```

エディターが `http://127.0.0.1:5173` で起動したら、`serve` を実行したまま別の端末で録画します。

```bash
pnpm run recordLandingMovie record
```

`src/pages/talk/` の動画 `landing.mp4` とサムネイル `landing-movie-thumb.png` が更新されます。
動画の音声クレジットは「VOICEVOX:ブイブイ・コバコ」「VOICEVOX:四国めたん」です。

コマンドやオプションは `pnpm run recordLandingMovie --help` で確認できます。

## 録画ツールを修正する

このツールは、AI がソースコードを読み書きして保守することを前提に作られています。
複雑なコードをすべて自力で読み解く必要はありません。修正は AI に依頼してください。
