import OptionDropdown from "@/components/OptionDropdown";
import { useState, type JSX } from "react";

type Props = { styles: string[] };

/** スタイル選択を閉じた状態で表示する */
export function StyleDropdownClosed({ styles }: Props): JSX.Element {
  return <StyleDropdownDemo styles={styles} />;
}

/** スタイル選択を開いた状態で表示する */
export function StyleDropdownOpened({ styles }: Props): JSX.Element {
  return <StyleDropdownDemo styles={styles} debugForceOpen={true} />;
}

function StyleDropdownDemo({
  styles,
  debugForceOpen,
}: Props & { debugForceOpen?: boolean }): JSX.Element {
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
