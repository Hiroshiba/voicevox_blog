/**
 * トップページの紹介動画を生成する。
 * VOICEVOX のブラウザー版を自動操作し、画面と音声を合わせた動画とサムネイルを書き出す。
 * カーソルやクリックの波紋の動きを保つため、映像の補正は静止時間の調整にとどめ、異常があれば撮り直す。
 */
import { RecordingTimingError, captureDemo } from "./demo";
import { writeMovie } from "./movie";
import { withRecordingServers } from "./servers";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import z from "zod";

const defaultOutputDir = "src/pages/talk";
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    "output-dir": { type: "string" },
    help: { type: "boolean" },
  },
});
const showHelp = values.help === true;
const commandSchema = z.tuple([z.enum(["install-browser", "record"])]);
const [command] =
  showHelp && positionals.length === 0 ? [] : commandSchema.parse(positionals);

const outputDir = values["output-dir"];
if (outputDir != null) {
  if (command !== "record") {
    throw new Error("--output-dir は record でのみ指定できます");
  }
  z.string().min(1).parse(outputDir);
}

if (!showHelp && (process.platform !== "linux" || process.arch !== "x64")) {
  throw new Error("録画ツールは Linux x64 専用です");
}

if (showHelp) {
  console.log(`使い方
  pnpm run recordLandingMovie --help
  pnpm run recordLandingMovie <コマンド> [オプション]

コマンド
  install-browser  録画用の Chromium をインストール
  record           紹介動画とサムネイルを保存

オプション
  --help
    このヘルプを表示
  --output-dir <ディレクトリ>
    record の保存先を指定。既定は ${defaultOutputDir}`);
} else if (command === "install-browser") {
  const cli = new URL(
    "./cli.js",
    import.meta.resolve("playwright/package.json"),
  );
  execFileSync(process.execPath, [fileURLToPath(cli), "install", "chromium"], {
    stdio: "inherit",
  });
} else {
  await record(resolve(outputDir ?? defaultOutputDir));
}

async function record(output: string): Promise<void> {
  const work = mkdtempSync(join(tmpdir(), "voicevox-landing-"));
  const movie = "landing.mp4";
  const poster = "landing-movie-thumb.png";
  const maxAttempts = 3;
  try {
    await withRecordingServers(work, async (signal) => {
      for (let attempt = 1; ; attempt++) {
        signal.throwIfAborted();
        const take = join(work, `take-${attempt}`);
        mkdirSync(take);
        console.log(`録画を開始します。${attempt} / ${maxAttempts} 回目`);
        try {
          const capture = await captureDemo(take);
          signal.throwIfAborted();
          await writeMovie(take, movie, poster, capture);
        } catch (error) {
          signal.throwIfAborted();
          if (
            !(error instanceof RecordingTimingError) ||
            attempt === maxAttempts
          ) {
            throw error;
          }
          console.warn(`撮り直します。${error.message}`);
          rmSync(take, { recursive: true });
          continue;
        }

        signal.throwIfAborted();
        publishMovie(take, output, [movie, poster]);
        return;
      }
    });
  } catch (error) {
    console.error(`録画作業用ファイルを ${work} に残しました`);
    throw error;
  }

  console.log(`録画とサムネイルを ${output} に保存しました`);
  rmSync(work, { recursive: true });
}

function publishMovie(work: string, output: string, names: string[]): void {
  mkdirSync(output, { recursive: true });
  const staging = join(output, ".record-landing-movie");
  mkdirSync(staging);
  try {
    for (const name of names) {
      const destination = join(output, name);
      const current = lstatSync(destination, { throwIfNoEntry: false });
      if (current != null && !current.isFile()) {
        throw new Error(
          `通常のファイルではないため更新できません。${destination}`,
        );
      }
      copyFileSync(join(work, name), join(staging, name));
    }

    for (const name of names) {
      renameSync(join(staging, name), join(output, name));
    }
  } finally {
    rmSync(staging, { recursive: true });
  }
}
