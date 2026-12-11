import React from "react";
import { Platform, Pressable, View } from "react-native";
import { Txt, useTheme } from "./theme";
import { readableOn } from "../domain/appearance";
export function Checkbox({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const { c } = useTheme();
  if (Platform.OS === "web") {
    return (
      <label
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          minHeight: 36,
          padding: "6px 0",
          boxSizing: "border-box",
          cursor: "pointer",
          fontFamily: "system-ui",
          fontSize: 13,
          lineHeight: 1.5,
          color: c.ink,
        }}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          style={{
            width: 17,
            height: 17,
            margin: 0,
            accentColor: c.primary,
            cursor: "pointer",
          }}
        />
        <span>{label}</span>
      </label>
    );
  }
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      aria-checked={checked}
      onPress={() => onChange(!checked)}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        minHeight: 36,
        paddingVertical: 6,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View
        style={{
          width: 17,
          height: 17,
          borderRadius: 4,
          borderWidth: 1,
          borderColor: checked ? c.primary : c.muted,
          backgroundColor: checked ? c.primary : c.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Txt
          size={12}
          bold
          style={{ color: readableOn(c.primary), lineHeight: 15 }}
        >
          {checked ? "✓" : ""}
        </Txt>
      </View>
      <Txt size={13}>{label}</Txt>
    </Pressable>
  );
}
