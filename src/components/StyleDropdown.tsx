import Button from "@/components/ui/Button/Button";
import type { ButtonShape } from "@/components/ui/Button/helper";
import { useAdaptivePopup } from "@/components/ui/popup/useAdaptivePopup";
import { faAngleDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import React, { useState } from "react";

export function useStyleDropdownController({ styles }: { styles: string[] }) {
  const [selectedStyle, setSelectedStyle] = useState(
    styles.length > 0 ? styles[0] : undefined,
  );
  return {
    selectedStyle,
    setSelectedStyle,
  };
}

type DropdownProps = {
  direction?: "up" | "down";
  debugForceOpen?: boolean;
  className?: string;
};

/** ボタンで選択肢を切り替える */
export function OptionDropdown({
  options,
  selectedIndex,
  onSelect,
  ariaLabel,
  size,
  shape,
  direction,
  debugForceOpen,
  className,
  triggerClassName,
}: {
  options: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  ariaLabel: string;
  size: "sm" | "md";
  shape: ButtonShape;
  triggerClassName?: string;
} & DropdownProps): React.JSX.Element {
  const isUp = direction === "up";
  const {
    contentRef,
    handleContentCloseAutoFocus,
    handleHoverLeave,
    handleOpenChange,
    handleTriggerKeyDownCapture,
    handleTriggerMouseEnter,
    handleTriggerPointerDownCapture,
    open,
    triggerWrapperRef,
  } = useAdaptivePopup({
    behavior: "menu",
    debugForceOpen,
  });

  return (
    <DropdownMenu.Root
      modal={false}
      open={open}
      onOpenChange={handleOpenChange}
    >
      <div className={`relative inline-block ${className ?? ""}`}>
        <div
          ref={triggerWrapperRef}
          onMouseEnter={handleTriggerMouseEnter}
          onMouseLeave={(event) => {
            handleHoverLeave(event.relatedTarget);
          }}
        >
          <DropdownMenu.Trigger asChild>
            <Button
              kind="outline"
              tone="neutral"
              shape={shape}
              size={size}
              className={triggerClassName}
              aria-label={ariaLabel}
              endIcon={<FontAwesomeIcon icon={faAngleDown} />}
              onMouseEnter={handleTriggerMouseEnter}
              onKeyDownCapture={handleTriggerKeyDownCapture}
              onPointerDownCapture={handleTriggerPointerDownCapture}
            >
              {options[selectedIndex]}
            </Button>
          </DropdownMenu.Trigger>
        </div>

        <DropdownMenu.Portal>
          <DropdownMenu.Content
            ref={contentRef}
            side={isUp ? "top" : "bottom"}
            align="start"
            className="p-2xs z-(--z-popup) w-max min-w-32 rounded-md bg-white text-neutral-900 shadow-lg ring-1 ring-black/5 dark:bg-neutral-800 dark:text-white dark:ring-white/10"
            onCloseAutoFocus={handleContentCloseAutoFocus}
            onMouseLeave={(event) => {
              handleHoverLeave(event.relatedTarget);
            }}
          >
            <DropdownMenu.RadioGroup
              value={String(selectedIndex)}
              onValueChange={(value) => onSelect(Number(value))}
            >
              {options.map((label, index) => (
                <DropdownMenu.RadioItem
                  key={index}
                  value={String(index)}
                  className={`vv-status-layer px-md data-[state=checked]:bg-primary block w-full rounded py-1.5 text-left ${size === "sm" ? "text-xs" : "text-sm"} whitespace-nowrap data-[state=checked]:font-semibold data-[state=checked]:text-neutral-900`}
                >
                  {label}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </div>
    </DropdownMenu.Root>
  );
}

/** サンプルボイスのスタイルを切り替える */
export default function StyleDropdown({
  styles,
  selectedStyle,
  setSelectedStyle,
  characterName,
  ...props
}: {
  styles: string[];
  selectedStyle: string;
  setSelectedStyle: (style: string) => void;
  characterName: string;
} & DropdownProps): React.JSX.Element {
  return (
    <OptionDropdown
      {...props}
      options={styles}
      selectedIndex={styles.indexOf(selectedStyle)}
      onSelect={(index) => setSelectedStyle(styles[index])}
      ariaLabel={`${characterName}のサンプルボイスのスタイルを選択`}
      size="md"
      shape="pill"
    />
  );
}
