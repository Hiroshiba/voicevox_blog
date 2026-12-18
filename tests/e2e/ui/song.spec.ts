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
  const song = page
    .getByRole("region", { name: "ソング", exact: true })
    .getByRole("article", { name: "波音リツ" });
  const humming = page
    .getByRole("region", { name: "ハミング", exact: true })
    .getByRole("article", { name: "波音リツ" });
  const songSample = song.getByRole("button", { name: /サンプルを選択/ });
  const hummingStyle = humming.getByRole("button", { name: /スタイルを選択/ });
  const previous = humming.getByRole("button", { name: "前のサンプル音声へ" });
  const next = humming.getByRole("button", { name: "次のサンプル音声へ" });
  const playSong02 = song.getByRole("button", { name: /サンプル02を再生$/ });
  const playNormal01 = humming.getByRole("button", {
    name: /ノーマルのサンプル01を再生$/,
  });
  const playQueen01 = humming.getByRole("button", {
    name: /クイーンのサンプル01を再生$/,
  });

  await test.step("ソングはスタイル名を表示せず、サンプルを選択できる", async () => {
    await song.scrollIntoViewIfNeeded();
    await expect(
      song.getByRole("button", { name: /サンプル01を再生$/ }),
    ).toBeEnabled();
    await expect(song.getByText("ノーマル", { exact: true })).toHaveCount(0);
    await expect(
      song.getByRole("button", { name: /スタイルを選択/ }),
    ).toHaveCount(0);

    await songSample.press("Enter");
    await Promise.all([
      page.waitForRequest(/namine_ritsu-song-normal-002/),
      page.getByRole("menuitemradio", { name: "サンプル02" }).click(),
    ]);
    await expect(songSample).toContainText("サンプル02");
    await expect(playSong02).toBeEnabled();
  });

  await test.step("ハミングは先頭と末尾のサンプルを左右のボタンで行き来できる", async () => {
    await humming.scrollIntoViewIfNeeded();
    await expect(playNormal01).toBeEnabled();
    await previous.press("Enter");
    await expect(
      humming.getByRole("button", { name: /ノーマルのサンプル03を再生$/ }),
    ).toBeEnabled();
    await next.click();
    await expect(playNormal01).toBeEnabled();
  });

  await test.step("ハミングのスタイルを変えるとサンプル01に戻り、ソングの選択は変わらない", async () => {
    await next.click();
    await expect(
      humming.getByRole("button", { name: /ノーマルのサンプル02を再生$/ }),
    ).toBeEnabled();
    await hummingStyle.press("Enter");
    await Promise.all([
      page.waitForRequest(/namine_ritsu-humming-queen-001/),
      page.getByRole("menuitemradio", { name: "クイーン" }).click(),
    ]);
    await expect(hummingStyle).toContainText("クイーン");
    await expect(playQueen01).toBeEnabled();
    await expect(songSample).toContainText("サンプル02");
  });

  await test.step("ソングの再生中にハミングを再生するとソングが停止する", async () => {
    await playSong02.click();
    await expect(
      song.getByRole("button", { name: /サンプル02を停止$/ }),
    ).toBeVisible();
    await playQueen01.click();
    await expect(
      humming.getByRole("button", { name: /クイーンのサンプル01を停止$/ }),
    ).toBeVisible();
    await expect(playSong02).toBeEnabled();
  });

  await test.step("ハミングの再生中にサンプルやスタイルを変えると再生ボタンに戻る", async () => {
    await Promise.all([
      page.waitForRequest(/namine_ritsu-humming-queen-002/),
      next.click(),
    ]);
    await humming
      .getByRole("button", { name: /クイーンのサンプル02を再生$/ })
      .click();
    await expect(
      humming.getByRole("button", { name: /クイーンのサンプル02を停止$/ }),
    ).toBeVisible();
    await hummingStyle.press("Enter");
    await page.getByRole("menuitemradio", { name: "ノーマル" }).click();
    await expect(playNormal01).toBeEnabled();
  });
});
