import { APP_VERSION } from "@/constants";
import { execFile, execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { release, tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type { Page, Request } from "playwright";
import z from "zod";

export const editorUrl = "http://127.0.0.1:5173";
const engineUrl = "http://127.0.0.1:50021";
const synthesisPaths = new Set([
  "/synthesis",
  "/streaming_synthesis",
  "/synthesis_morphing",
]);
const execFileAsync = promisify(execFile);

/** 公式の指定版を取得し、ブラウザー版エディターを起動する。 */
export async function serveEditor(): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), "voicevox-landing-editor-"));
  const archive = join(directory, "voicevox.tar.gz");

  try {
    console.log(`VOICEVOX ${APP_VERSION} の公式ソースを取得します`);
    execFileSync(
      "curl",
      [
        "--disable",
        "--fail",
        "--silent",
        "--show-error",
        "--retry",
        "2",
        "--output",
        archive,
        `https://codeload.github.com/VOICEVOX/voicevox/tar.gz/refs/tags/${encodeURIComponent(APP_VERSION)}`,
      ],
      { stdio: "inherit" },
    );
    execFileSync(
      "tar",
      ["-xzf", archive, "--strip-components=1", "-C", directory],
      {
        stdio: "inherit",
      },
    );
    await copyFile(join(directory, ".env.example"), join(directory, ".env"));

    const isWindows = process.platform === "win32";
    const command = isWindows ? "pnpm.cmd" : "pnpm";
    const options = {
      cwd: directory,
      shell: isWindows,
      stdio: "inherit",
      // ブログの pnpm が版を切り替えて起動された場合も、エディター自身の指定を使う。
      env: { ...process.env, PNPM_CONFIG_PM_ON_FAIL: "download" },
    } satisfies Parameters<typeof execFileSync>[2];
    const { packageManager } = z
      .object({ packageManager: z.string() })
      .parse(
        JSON.parse(await readFile(join(directory, "package.json"), "utf8")),
      );
    const pnpmVersion = execFileSync(command, ["--version"], {
      ...options,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    }).trim();
    if (`pnpm@${pnpmVersion}` !== packageManager) {
      throw new Error(
        `エディターが指定する ${packageManager} に切り替えられませんでした。起動した版は ${pnpmVersion} です`,
      );
    }
    console.log(
      `Node.js ${process.version} と pnpm ${pnpmVersion} でエディターを起動します`,
    );
    // Electron 向けの postinstall はブラウザー版の起動に不要。
    execFileSync(
      command,
      ["install", "--frozen-lockfile", "--ignore-scripts"],
      options,
    );
    const server = spawn(
      command,
      [
        "run",
        "browser:serve",
        // 開発モードでは音声チャンクごとにストア全体を検査し、再生中の描画が滞る。
        "--mode",
        "production",
        "--host",
        "127.0.0.1",
        "--port",
        "5173",
        "--strictPort",
      ],
      { ...options, detached: !isWindows },
    );
    let stopping = false;
    const stop = (): void => {
      stopping = true;
      if (!isWindows && server.pid != null) {
        process.kill(-server.pid, "SIGTERM");
      } else {
        server.kill();
      }
    };
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
    try {
      const [code, signal] = await once(server, "exit");
      if (!stopping && code !== 0) {
        throw new Error(
          `エディターが終了しました。終了コード ${code}、シグナル ${signal}`,
        );
      }
    } finally {
      process.off("SIGINT", stop);
      process.off("SIGTERM", stop);
    }
  } finally {
    await rm(directory, { recursive: true });
  }
}

/** 録画対象のエンジンに対する音声合成を判別する。 */
export function isSynthesisRequest(request: Request): boolean {
  const url = new URL(request.url());
  return (
    url.origin === engineUrl &&
    synthesisPaths.has(url.pathname) &&
    request.method() === "POST"
  );
}

/** エンジンに接続し、WSL から直接接続できない場合は Windows 側に中継する。 */
export async function connectEngine(page: Page): Promise<void> {
  const versionUrl = `${engineUrl}/version`;
  const engineVersion = z.string().min(1);
  try {
    const response = await page.request.get(versionUrl, {
      timeout: 2000,
      headers: { Origin: editorUrl },
    });
    if (!response.ok()) {
      throw new Error(
        `VOICEVOX ENGINE の応答が HTTP ${response.status()} でした`,
      );
    }

    const version = engineVersion.parse(await response.json());
    console.log(`VOICEVOX ENGINE ${version} に接続しました`);
    return;
  } catch (error) {
    if (!release().toLowerCase().includes("microsoft")) {
      throw error;
    }
    console.warn("WSL からエンジンに有効な応答がありませんでした", error);
  }

  const versionResponse = await requestWindowsEngine({
    args: [
      "--fail",
      "--max-time",
      "3",
      "--header",
      `Origin: ${editorUrl}`,
      versionUrl,
    ],
    input: null,
    shouldRetry: true,
  });
  const version = engineVersion.parse(JSON.parse(versionResponse.toString()));

  await page.route(`${engineUrl}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    // Windows 側に中継するのは録画用エディターと固定ポート間の通信だけ。
    if (
      new URL(request.frame().url()).origin !== editorUrl ||
      !["GET", "POST", "OPTIONS"].includes(method)
    ) {
      await route.abort("blockedbyclient");
      return;
    }

    const args = [
      "--max-time",
      "90",
      "--request",
      method,
      "--write-out",
      "\n%{http_code}\t%{content_type}",
    ];
    const headers = request.headers();
    for (const name of [
      "content-type",
      "origin",
      "accept",
      "access-control-request-method",
      "access-control-request-headers",
    ]) {
      const value = headers[name];
      if (value != null) {
        args.push("--header", `${name}: ${value}`);
      }
    }
    const input = request.postDataBuffer();
    if (input != null) {
      args.push("--data-binary", "@-");
    }

    const response = await requestWindowsEngine({
      args: [...args, "--url", `${engineUrl}${url.pathname}${url.search}`],
      input,
      shouldRetry:
        method === "GET" ||
        (method === "POST" && url.pathname === "/streaming_synthesis"),
    });
    const boundary = response.lastIndexOf(10);
    const [status, contentType] = z
      .tuple([z.coerce.number().int().min(100).max(599), z.string()])
      .parse(
        response
          .subarray(boundary + 1)
          .toString()
          .split("\t"),
      );
    await route.fulfill({
      status,
      body: response.subarray(0, boundary),
      ...(contentType.length > 0 ? { contentType } : {}),
    });
  });
  console.log(
    `Windows 側の VOICEVOX ENGINE ${version} に接続しました。curl.exe で中継します`,
  );
}

// WSL で Windows プロセスの起動に失敗すると、curl.exe の応答がなく終了コード 1 になることがある。
const windowsLaunchFailure = z.object({
  code: z.literal(1),
  stdout: z.instanceof(Buffer).refine((stdout) => stdout.length === 0),
});

async function requestWindowsEngine({
  args,
  input,
  shouldRetry,
}: {
  args: string[];
  input: Buffer | null;
  shouldRetry: boolean;
}): Promise<Buffer> {
  const curl = [
    "--disable",
    "--silent",
    "--show-error",
    "--globoff",
    "--noproxy",
    "*",
    ...args,
  ];
  const maxAttempts = 3;
  for (let attempt = 1; ; attempt++) {
    const transfer = execFileAsync("curl.exe", curl, {
      encoding: "buffer",
      maxBuffer: 64 * 1024 * 1024,
    });
    if (input != null) {
      transfer.child.stdin?.end(input);
    }

    try {
      return (await transfer).stdout;
    } catch (error) {
      if (
        !shouldRetry ||
        attempt === maxAttempts ||
        !windowsLaunchFailure.safeParse(error).success
      ) {
        throw error;
      }
      console.warn("Windows 側へのエンジン要求を再試行します", error);
    }
  }
}
