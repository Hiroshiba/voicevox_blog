import { gotoAndWait } from "../helper";
import { getLocators, isMobile } from "./helper";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await gotoAndWait(page, "/song/");
});

test("ダウンロードボタン", async ({ page }) => {
  const { header, modal } = getLocators(page);

  await test.step("ファーストビューのダウンロードボタンでモーダルが表示される", async () => {
    const downloadButton = page.getByTestId("first-view").getByRole("button", {
      name: "ダウンロード",
    });
    await downloadButton.scrollIntoViewIfNeeded();
    await downloadButton.click();
    await expect(modal).toContainText("VOICEVOX ダウンロード");
  });

  await test.step("モーダルを閉じれる", async () => {
    await page.getByRole("button", { name: "閉じる" }).click();
  });

  await test.step("ヘッダーのダウンロードボタンでモーダルが表示される", async () => {
    if (isMobile(page)) await header.getByLabel("メニュー").click();
    const headerDownloadButton = header.getByRole("button", {
      name: "ダウンロード",
    });
    await headerDownloadButton.click();
    await expect(modal).toContainText("VOICEVOX ダウンロード");
  });
});

test("ソングとハミングのサンプルを切り替えて再生できる", async ({ page }) => {
  const songCard = page
    .getByRole("region", { name: "ソング", exact: true })
    .getByRole("article", { name: "波音リツ" });
  const hummingCard = page
    .getByRole("region", { name: "ハミング", exact: true })
    .getByRole("article", { name: "波音リツ" });
  const previousSample = hummingCard.getByRole("button", {
    name: "前のサンプル音声へ",
  });
  const nextSample = hummingCard.getByRole("button", {
    name: "次のサンプル音声へ",
  });
  const hummingStyle = hummingCard.getByRole("button", {
    name: /スタイルを選択/,
  });
  const songSample01 = songCard.getByRole("button", {
    name: /サンプル01を再生$/,
  });
  const songSample02 = songCard.getByRole("button", {
    name: /サンプル02を再生$/,
  });
  const hummingNormal01 = hummingCard.getByRole("button", {
    name: /ノーマルのサンプル01を再生$/,
  });
  const hummingNormal03 = hummingCard.getByRole("button", {
    name: /ノーマルのサンプル03を再生$/,
  });
  const hummingQueen01 = hummingCard.getByRole("button", {
    name: /クイーンのサンプル01を再生$/,
  });
  const hummingQueen02 = hummingCard.getByRole("button", {
    name: /クイーンのサンプル02を再生$/,
  });

  const playedAudios = await page.evaluateHandle(() => {
    const audios: HTMLMediaElement[] = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (
      this: HTMLMediaElement,
    ): Promise<void> {
      this.loop = true;
      audios.push(this);
      return play.call(this);
    };
    return audios;
  });
  const expectPlayback = async (
    playCount: number,
    ...playingFiles: string[]
  ): Promise<void> => {
    await expect
      .poll(() =>
        playedAudios.evaluate((audios) => ({
          playCount: audios.length,
          playing: audios
            .filter((audio) => !audio.paused)
            .map((audio) => ({
              url: audio.currentSrc,
              started: audio.currentTime > 0,
            })),
        })),
      )
      .toEqual({
        playCount,
        playing: playingFiles.map((fileName) => ({
          url: expect.stringContaining(fileName),
          started: true,
        })),
      });
  };

  const songFile = "namine_ritsu-song-normal-002";
  await test.step("ソングの2番目のサンプルを再生する", async () => {
    await songCard.scrollIntoViewIfNeeded();
    await expect(songSample01).toBeEnabled();
    await expect(songCard.getByText("ノーマル", { exact: true })).toHaveCount(
      0,
    );
    await expect(
      songCard.getByRole("button", { name: /スタイルを選択/ }),
    ).toHaveCount(0);
    await songCard
      .getByRole("button", { name: /サンプルを選択/ })
      .press("Enter");
    await page.getByRole("menuitemradio", { name: "サンプル02" }).click();
    await expect(songSample02).toBeEnabled();
    await expectPlayback(0);
    await songSample02.click();
    await expectPlayback(1, songFile);
  });

  await test.step("ハミングの先頭と末尾のサンプルを左右のボタンで行き来できる", async () => {
    await hummingCard.scrollIntoViewIfNeeded();
    await expect(hummingNormal01).toBeEnabled();
    await previousSample.press("Enter");
    await expect(hummingNormal03).toBeEnabled();
    await nextSample.click();
    await expect(hummingNormal01).toBeEnabled();
    await expectPlayback(1, songFile);
  });

  await test.step("ハミングのスタイルを変えるとサンプル01に戻る", async () => {
    await previousSample.click();
    await expect(hummingNormal03).toBeEnabled();
    await hummingStyle.press("Enter");
    await page.getByRole("menuitemradio", { name: "クイーン" }).click();
    await expect(hummingQueen01).toBeEnabled();
    await expect(
      songCard.getByRole("button", { name: /サンプル02を停止$/ }),
    ).toBeVisible();
    await expectPlayback(1, songFile);
  });

  await test.step("ハミングを再生するとソングが停止する", async () => {
    await hummingQueen01.click();
    await expectPlayback(2, "namine_ritsu-humming-queen-001");
  });

  await test.step("再生中のカードでサンプルを選び直すと停止する", async () => {
    await nextSample.click();
    await expect(hummingQueen02).toBeEnabled();
    await expectPlayback(2);
  });

  await test.step("再生中にスタイルを変えると停止してサンプル01に戻る", async () => {
    await hummingQueen02.click();
    await expectPlayback(3, "namine_ritsu-humming-queen-002");
    await hummingStyle.press("Enter");
    await page.getByRole("menuitemradio", { name: "ノーマル" }).click();
    await expect(hummingNormal01).toBeEnabled();
    await expectPlayback(3);
  });
});
