import OptionDropdown from "@/components/OptionDropdown";
import PlayButton from "@/components/PlayButton/PlayButton";
import IconButton from "@/components/ui/IconButton/IconButton";
import type { CharacterInfo } from "@/constants/type";
import { assertNonNullable } from "@/helper";
import {
  faBackwardStep,
  faForwardStep,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState, type JSX } from "react";

/** ソングまたはハミングのサンプル音声を選んで再生する */
export default function AudioSample({
  audioSamples,
  characterName,
  color,
}: {
  audioSamples: CharacterInfo["songVoiceAudios"];
  characterName: string;
  color: string;
}): JSX.Element {
  const [{ style, sampleIndex }, setSelection] = useState({
    style: audioSamples[0].style,
    sampleIndex: 0,
  });
  const selectedAudioSample = audioSamples.find(
    (audio) => audio.style === style,
  );
  assertNonNullable(selectedAudioSample);
  const { styleType, urls, sampleNames } = selectedAudioSample;
  const isSong = styleType === "song";
  const libraryName = isSong ? "ソング" : "ハミング";
  const hasMultipleStyles = audioSamples.length > 1;

  const selectStyle = (nextStyle: string): void => {
    if (nextStyle === style) return;
    setSelection({ style: nextStyle, sampleIndex: 0 });
  };

  const songTriggerClass = "vv-button-compact border-none bg-transparent";
  const styleSelector = (
    <>
      {hasMultipleStyles && (
        <OptionDropdown
          options={audioSamples.map(({ style }) => ({
            value: style,
            label: style,
          }))}
          value={style}
          onValueChange={selectStyle}
          ariaLabel={`${characterName}の${libraryName}のスタイルを選択。現在は${style}`}
          size={isSong ? "md" : "sm"}
          shape={isSong ? "rounded" : "pill"}
          triggerClassName={
            isSong ? songTriggerClass : "border-none bg-transparent"
          }
        />
      )}
      {/* NOTE: スタイルを選択できるカードと文字の大きさ・太さ・位置を揃えるため */}
      {!isSong && !hasMultipleStyles && (
        <p className="vv-button-size-sm flex h-(--vv-button-height) items-center text-(length:--vv-button-font-size) font-(--vv-button-font-weight)">
          {style}
        </p>
      )}
    </>
  );
  if (urls.length === 0) return styleSelector;

  const moveSample = (offset: -1 | 1): void => {
    setSelection({
      style,
      sampleIndex: (sampleIndex + offset + urls.length) % urls.length,
    });
  };

  const getSampleName = (index: number): string =>
    sampleNames?.[index] ?? `サンプル0${index + 1}`;
  const sampleName = getSampleName(sampleIndex);
  const sampleUrl = urls[sampleIndex];
  const playButton = (
    <PlayButton
      key={sampleUrl}
      url={sampleUrl}
      name={`${characterName}の${libraryName} ${style}の${sampleName}`}
      color={color}
    />
  );

  return (
    <>
      {styleSelector}
      {isSong ? (
        <div
          className={`gap-xs flex items-center ${hasMultipleStyles ? "pt-2xs" : "pt-sm"}`}
        >
          {playButton}
          <OptionDropdown
            options={urls.map((_, index) => ({
              value: String(index),
              label: getSampleName(index),
            }))}
            value={String(sampleIndex)}
            onValueChange={(value) =>
              setSelection({ style, sampleIndex: Number(value) })
            }
            ariaLabel={`${characterName}のソングのサンプルを選択。現在は${sampleName}`}
            size="md"
            shape="rounded"
            triggerClassName={songTriggerClass}
          />
        </div>
      ) : (
        <div className="gap-xs pt-2xs mt-auto flex items-center">
          <IconButton
            size="sm"
            border
            className="text-xs"
            style={{ color }}
            aria-label="前のサンプル音声へ"
            onClick={() => moveSample(-1)}
          >
            <FontAwesomeIcon icon={faBackwardStep} />
          </IconButton>
          {playButton}
          <IconButton
            size="sm"
            border
            className="text-xs"
            style={{ color }}
            aria-label="次のサンプル音声へ"
            onClick={() => moveSample(1)}
          >
            <FontAwesomeIcon icon={faForwardStep} />
          </IconButton>
        </div>
      )}
    </>
  );
}
