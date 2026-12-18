import PlayButton from "@/components/PlayButton/PlayButton";
import { OptionDropdown } from "@/components/StyleDropdown";
import IconButton from "@/components/ui/IconButton/IconButton";
import type { CharacterInfo } from "@/constants/type";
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
  const [{ styleIndex, sampleIndex }, setSelection] = useState({
    styleIndex: 0,
    sampleIndex: 0,
  });
  const { style, styleType, samples } = audioSamples[styleIndex];
  const sample = samples[sampleIndex];
  const isSong = styleType === "song";
  const libraryName = isSong ? "ソング" : "ハミング";
  const hasMultipleStyles = audioSamples.length > 1;

  const selectStyle = (index: number): void => {
    if (index !== styleIndex) {
      setSelection({ styleIndex: index, sampleIndex: 0 });
    }
  };

  const selectSample = (index: number): void => {
    setSelection({ styleIndex, sampleIndex: index });
  };

  const moveSample = (offset: -1 | 1): void => {
    selectSample((sampleIndex + offset + samples.length) % samples.length);
  };

  const songTriggerClass = "vv-button-compact border-none bg-transparent";
  const playButton = (
    <PlayButton
      key={sample.url}
      url={sample.url}
      name={`${characterName}の${libraryName} ${style}の${sample.name}`}
      color={color}
    />
  );

  return (
    <>
      {hasMultipleStyles && (
        <OptionDropdown
          options={audioSamples.map(({ style }) => style)}
          selectedIndex={styleIndex}
          onSelect={selectStyle}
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

      {isSong ? (
        <div
          className={`gap-xs flex items-center ${hasMultipleStyles ? "pt-2xs" : "pt-sm"}`}
        >
          {playButton}
          <OptionDropdown
            options={samples.map(({ name }) => name)}
            selectedIndex={sampleIndex}
            onSelect={selectSample}
            ariaLabel={`${characterName}のソングのサンプルを選択。現在は${sample.name}`}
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
