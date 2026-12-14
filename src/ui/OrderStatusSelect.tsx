import React, { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { Txt, useTheme } from "./theme";

export function OrderStatusSelect({
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);
  if (Platform.OS === "web")
    return (
      <View style={{ gap: 5 }}>
        <Txt size={12} bold>
          {label}
        </Txt>
        {React.createElement(
          "select",
          {
            "aria-label": label,
            value,
            disabled,
            style: {
              width: "100%",
              minHeight: 42,
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid " + c.border,
              background: c.surface,
              color: c.ink,
              fontSize: 16,
            },
            onChange: (event: React.ChangeEvent<HTMLSelectElement>) =>
              onChange(event.target.value),
          },
          options.map((option) =>
            React.createElement(
              "option",
              { key: option.value, value: option.value },
              option.label,
            ),
          ),
        )}
      </View>
    );
  return (
    <View style={{ gap: 5 }}>
      <Txt size={12} bold>
        {label}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open, disabled }}
        accessibilityLabel={label + ": " + current?.label}
        disabled={disabled}
        onPress={() => setOpen(!open)}
        style={{
          padding: 10,
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 8,
        }}
      >
        <Txt>{current?.label} ▾</Txt>
      </Pressable>
      {open &&
        options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            style={{ padding: 10 }}
            onPress={() => {
              setOpen(false);
              onChange(option.value);
            }}
          >
            <Txt bold={option.value === value}>{option.label}</Txt>
          </Pressable>
        ))}
    </View>
  );
}
