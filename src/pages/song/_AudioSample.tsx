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
  const [{ style, sampleUrl }, setSelection] = useState({
    style: audioSamples[0].style,
    sampleUrl: audioSamples[0].samples.at(0)?.url,
  });
  const selectedAudioSample = audioSamples.find(
    (audio) => audio.style === style,
  );
  assertNonNullable(selectedAudioSample);
  const { styleType, samples } = selectedAudioSample;
  const isSong = styleType === "song";
  const libraryName = isSong ? "ソング" : "ハミング";
  const hasMultipleStyles = audioSamples.length > 1;

  const selectStyle = (nextStyle: string): void => {
    if (nextStyle === style) return;
    const nextAudioSample = audioSamples.find(
      (audio) => audio.style === nextStyle,
    );
    assertNonNullable(nextAudioSample);
    setSelection({
      style: nextStyle,
      sampleUrl: nextAudioSample.samples.at(0)?.url,
    });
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
  if (samples.length === 0) return styleSelector;

  const sample = samples.find(({ url }) => url === sampleUrl);
  assertNonNullable(sample);

  const selectSample = (url: string): void => {
    setSelection({ style, sampleUrl: url });
  };

  const moveSample = (offset: -1 | 1): void => {
    const index =
      (samples.indexOf(sample) + offset + samples.length) % samples.length;
    selectSample(samples[index].url);
  };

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
      {styleSelector}
      {isSong ? (
        <div
          className={`gap-xs flex items-center ${hasMultipleStyles ? "pt-2xs" : "pt-sm"}`}
        >
          {playButton}
          <OptionDropdown
            options={samples.map(({ name, url }) => ({
              value: url,
              label: name,
            }))}
            value={sample.url}
            onValueChange={selectSample}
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
