import OptionDropdown from "@/components/OptionDropdown";
import { useState, type JSX } from "react";

const styles = ["ノーマル", "あまあま", "ツンツン", "セクシー"];

/** スタイル選択の開閉例を表示する */
export default function StyleDropdownDemo({
  debugForceOpen,
}: {
  debugForceOpen?: boolean;
}): JSX.Element {
  const [selectedStyle, setSelectedStyle] = useState(styles[0]);

  return (
    <OptionDropdown
      options={styles.map((style) => ({ value: style, label: style }))}
      value={selectedStyle}
      onValueChange={setSelectedStyle}
      ariaLabel="デモのサンプルボイスのスタイルを選択"
      size="md"
      shape="pill"
      debugForceOpen={debugForceOpen}
    />
  );
}
