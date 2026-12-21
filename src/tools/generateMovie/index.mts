/**
 * トップページの紹介動画を生成する。
 * VOICEVOX のブラウザー版を自動操作し、画面と音声を合わせた動画とサムネイルを書き出す。
 * カーソルやクリックの波紋の動きを保つため、映像の補正は静止時間の調整にとどめ、異常があれば撮り直す。
 */
import { RecordingTimingError, captureChromiumDemo, captureDemo } from "./demo";
import { verifyChromiumMovie, writeMovie } from "./movie";
import { withRecordingServers } from "./servers";
import {
  copyFileSync,
  mkdirSync,
  mkdtempDisposableSync,
  mkdtempSync,
  renameSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import z from "zod";

const defaultOutputDir = "src/pages/talk";
const movie = "landing.mp4";
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    "output-dir": { type: "string" },
  },
});
const [command] = z
  .tuple([z.enum(["record", "record-chromium"])])
  .parse(positionals);
const outputDir = z.string().min(1);

if (process.platform !== "linux" || process.arch !== "x64") {
  throw new Error("録画ツールは Linux x64 専用です");
}

if (command === "record-chromium") {
  await recordChromium(resolve(outputDir.parse(values["output-dir"])));
} else {
  await record(
    resolve(outputDir.parse(values["output-dir"] ?? defaultOutputDir)),
  );
}

async function recordChromium(output: string): Promise<void> {
  mkdirSync(output, { recursive: true });
  using work = mkdtempDisposableSync(join(tmpdir(), "voicevox-landing-"));
  const take = await withRecordingServers(work.path, (signal) =>
    recordWithRetries(output, signal, true, async (take) => {
      const capture = await captureChromiumDemo(take, movie);
      signal.throwIfAborted();
      verifyChromiumMovie(take, movie, capture);
    }),
  );
  console.log(`Chromium の録画が品質基準を満たしました。${take}`);
}

async function record(output: string): Promise<void> {
  const work = mkdtempSync(join(tmpdir(), "voicevox-landing-"));
  const poster = "landing-movie-thumb.png";
  try {
    const take = await withRecordingServers(work, (signal) =>
      recordWithRetries(work, signal, false, async (take) => {
        const capture = await captureDemo(take);
        signal.throwIfAborted();
        await writeMovie(take, movie, poster, capture);
      }),
    );
    publishMovie(take, output, [movie, poster]);
  } catch (error) {
    console.error(`録画作業用ファイルを ${work} に残しました`);
    throw error;
  }

  console.log(`録画とサムネイルを ${output} に保存しました`);
  rmSync(work, { recursive: true });
}

async function recordWithRetries(
  directory: string,
  signal: AbortSignal,
  keepFailedTakes: boolean,
  recordTake: (take: string) => Promise<void>,
): Promise<string> {
  const maxAttempts = 3;
  for (let attempt = 1; ; attempt++) {
    const take = join(directory, `take-${attempt}`);
    mkdirSync(take);
    console.log(`録画を開始します。${attempt} / ${maxAttempts} 回目`);
    try {
      await recordTake(take);
    } catch (error) {
      signal.throwIfAborted();
      if (!(error instanceof RecordingTimingError) || attempt === maxAttempts) {
        throw error;
      }
      console.warn(`撮り直します。${error.message}`);
      if (!keepFailedTakes) {
        rmSync(take, { recursive: true });
      }
      continue;
    }

    return take;
  }
}

function publishMovie(work: string, output: string, names: string[]): void {
  mkdirSync(output, { recursive: true });
  const staging = join(output, ".record-landing-movie");
  mkdirSync(staging);
  try {
    for (const name of names) {
      copyFileSync(join(work, name), join(staging, name));
    }

    for (const name of names) {
      renameSync(join(staging, name), join(output, name));
    }
  } finally {
    rmSync(staging, { recursive: true });
  }
}
