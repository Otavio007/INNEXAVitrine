"use client";

import { ArrowRight } from "lucide-react";
import { Platform } from "react-native";
import { Button, useTheme } from "../../ui/theme";

type FlowButtonProps = {
  text?: string;
  children?: string;
  onPress?: () => void;
  secondary?: boolean;
};

export function FlowButton({
  text = "Modern Button",
  children,
  onPress,
  secondary,
}: FlowButtonProps) {
  const { dark } = useTheme();
  const label = children ?? text;
  if (Platform.OS !== "web") {
    return (
      <Button secondary={secondary} onPress={() => onPress?.()}>
        {label}
      </Button>
    );
  }
  return (
    <button
      type="button"
      className="flow-button"
      data-dark={dark}
      onClick={onPress}
    >
      <ArrowRight aria-hidden="true" size={16} className="flow-in" />
      <span>{label}</span>
      <ArrowRight aria-hidden="true" size={16} className="flow-out" />
    </button>
  );
}

export const flowButtonStyles = `
.flow-button {
  --ink: #14213D;
  --outline: #14213D66;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
  overflow: hidden;
  isolation: isolate;
  box-sizing: border-box;
  max-width: 100%;
  min-height: 42px;
  border: 1.5px solid var(--outline);
  border-radius: 100px;
  background: transparent;
  padding: 10px 34px;
  color: var(--ink);
  font: 600 14px/1.4 system-ui, sans-serif;
  cursor: pointer;
  transition: border-color .6s, border-radius .6s, color .4s, transform .2s;
}
.flow-button[data-dark="true"] { --ink: #F4EDE0; --outline: #F4EDE099; }
.flow-button::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 0;
  background: #F25C54;
  clip-path: circle(0% at center);
  transition: clip-path .8s cubic-bezier(.19,1,.22,1);
}
.flow-button svg {
  position: absolute;
  transition: transform .8s cubic-bezier(.34,1.56,.64,1);
}
.flow-button .flow-in { left: 14px; transform: translateX(-48px); }
.flow-button .flow-out { right: 14px; }
.flow-button span { transform: translateX(-12px); transition: transform .8s ease-out; }
.flow-button:is(:hover,:focus-visible,:active) {
  border-color: transparent;
  border-radius: 12px;
  color: #14213D;
}
.flow-button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
.flow-button:is(:hover,:focus-visible,:active)::before { clip-path: circle(75% at center); }
.flow-button:is(:hover,:focus-visible,:active) .flow-in { transform: translateX(0); }
.flow-button:is(:hover,:focus-visible,:active) .flow-out { transform: translateX(48px); }
.flow-button:is(:hover,:focus-visible,:active) span { transform: translateX(12px); }
.flow-button:active { transform: scale(.95); }
@media (prefers-reduced-motion: reduce) {
  .flow-button, .flow-button::before, .flow-button svg, .flow-button span { transition: none; }
}
`;
