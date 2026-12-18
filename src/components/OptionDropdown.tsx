import Button from "@/components/ui/Button/Button";
import type { ButtonShape } from "@/components/ui/Button/helper";
import { useAdaptivePopup } from "@/components/ui/popup/useAdaptivePopup";
import { assertNonNullable } from "@/helper";
import { faAngleDown } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import type { JSX } from "react";

/** ボタンで選択肢を切り替える */
export default function OptionDropdown({
  options,
  value,
  onValueChange,
  ariaLabel,
  size,
  shape,
  direction,
  debugForceOpen,
  className,
  triggerClassName,
}: {
  options: { value: string; label: string }[];
  value: string;
  onValueChange: (value: string) => void;
  ariaLabel: string;
  size: "sm" | "md";
  shape: ButtonShape;
  direction?: "up" | "down";
  debugForceOpen?: boolean;
  className?: string;
  triggerClassName?: string;
}): JSX.Element {
  const selectedOption = options.find((option) => option.value === value);
  assertNonNullable(selectedOption);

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
              {selectedOption.label}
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
              value={value}
              onValueChange={onValueChange}
            >
              {options.map(({ value, label }) => (
                <DropdownMenu.RadioItem
                  key={value}
                  value={value}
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
