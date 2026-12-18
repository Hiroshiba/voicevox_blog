import type { CharacterInfo, Styles } from "../type";
import {
  bustupImages,
  toppageBustupImages,
  portraitImages,
  dormitoryAudios,
  dormitoryImages,
  songAudiosAndPaths,
  talkAudiosAndPaths,
  productShareImages,
  dormitoryShareImages,
} from "@/constants/characterAsset";
import {
  characterEntries,
  type CharacterKey,
} from "@/constants/characterEntry";
import z from "zod";

function getBasename(filePath: string): string {
  return filePath.split("/").pop() || filePath.split("\\").pop() || filePath;
}

/** トーク用音声をスタイルごとに分ける */
function makeTalkVoiceAudios(key: CharacterKey, styles: Styles) {
  return styles
    .filter((v) => v.type == "talk")
    .map((v) => {
      const urls = talkAudiosAndPaths[key]
        .filter((obj) => getBasename(obj.path).includes(v.id))
        .map((obj) => obj.asset);
      if (urls.length !== 0 && urls.length !== 3) {
        throw new Error(
          `キャラクター「${key}」の音声（スタイル：${v.name}、タイプ：${v.type}）の数が0または3ではありません。現在の数：${urls.length}`,
        );
      }
      return { style: v.name, urls };
    });
}

const sampleNumberSchema = z
  .string()
  .regex(
    /^(?!000)\d{3}$/,
    "サンプル音声の番号には001から999を指定してください",
  );
const sampleNameSchema = z
  .string()
  .trim()
  .min(1, "サンプル音声の表示名を入力してください");

/** ソング音声をスタイルごとに分ける */
function makeSongVoiceAudios(
  key: CharacterKey,
  styles: Styles,
): CharacterInfo["songVoiceAudios"] {
  const audios: CharacterInfo["songVoiceAudios"] = [];
  for (const style of styles) {
    if (style.type === "talk") continue;

    const prefix = `${characterEntries[key].id}-${style.type}-${style.id}-`;
    const files = songAudiosAndPaths[key].flatMap(({ path, asset }) => {
      const fileName = getBasename(path);
      if (!fileName.startsWith(prefix)) return [];

      const number = fileName.slice(prefix.length, -".wav".length);
      return [{ number: Number(sampleNumberSchema.parse(number)), url: asset }];
    });

    for (const number of Object.keys(style.sampleNames ?? {})) {
      if (!files.some((file) => String(file.number) === number)) {
        throw new Error(
          `キャラクター「${key}」の${style.type}スタイル「${style.name}」にサンプル音声${number}がありません。`,
        );
      }
    }
    if (files.length === 0) continue;
    if (files.length !== 3) {
      throw new Error(
        `キャラクター「${key}」の音声（スタイル：${style.name}、タイプ：${style.type}）の数が0または3ではありません。現在の数：${files.length}`,
      );
    }
    if (files[0].number !== 1) {
      throw new Error(
        `キャラクター「${key}」の${style.type}スタイル「${style.name}」にサンプル音声001がありません。`,
      );
    }

    const samples = files.map(({ number, url }) => ({
      name: sampleNameSchema.parse(
        style.sampleNames?.[number] ??
          `サンプル${String(number).padStart(2, "0")}`,
      ),
      url,
    }));
    audios.push({ style: style.name, styleType: style.type, samples });
  }
  return audios;
}

/** キャラクターごとのアセットを取得する */
export function getCharacterAssets(key: CharacterKey, styles: Styles) {
  return {
    bustupImage: bustupImages[key],
    toppageBustupImage: toppageBustupImages[key],
    portraitImage: portraitImages[key],
    talkVoiceAudios: makeTalkVoiceAudios(key, styles),
    songVoiceAudios: makeSongVoiceAudios(key, styles),
    productShareImage: productShareImages[key],
    dormitoryVoiceAudios: dormitoryAudios[key],
    dormitoryImages: dormitoryImages[key],
    dormitoryShareImage: dormitoryShareImages[key],
  };
}
