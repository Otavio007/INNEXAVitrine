import React from "react";
import { Pressable, TextInput, View } from "react-native";
import type { ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "./theme";

const icons = {
  edit: "M4 16v4h4L20 8l-4-4L4 16z M14 6l4 4",
  history: "M4 12a8 8 0 1 1 2.3 5.7 M4 6v6h6 M12 8v5l3 2",
  expand: "M9 5l7 7-7 7",
  collapse: "M5 9l7 7 7-7",
};

export function TableRow({
  children,
  heading,
  style,
}: React.PropsWithChildren<{ heading?: boolean; style?: ViewStyle }>) {
  const { c } = useTheme();
  return (
    <View
      style={[
        {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 9,
          paddingVertical: heading ? 7 : 4,
          minHeight: 42,
          backgroundColor: heading ? c.bg : undefined,
          borderBottomWidth: 1,
          borderColor: c.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function TableIcon({
  icon,
  label,
  onPress,
  disabled,
  expanded,
}: {
  icon: keyof typeof icons;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  expanded?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, expanded }}
      disabled={disabled}
      onPress={onPress}
      style={({ hovered, pressed }) => ({
        width: 34,
        height: 34,
        borderRadius: 6,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: hovered || pressed ? c.light : "transparent",
        opacity: disabled ? 0.45 : 1,
      })}
    >
      <Svg width={16} height={16} viewBox="0 0 24 24" accessible={false}>
        <Path
          d={icons[icon]}
          stroke={c.primary}
          strokeWidth={1.8}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </Pressable>
  );
}

export function StockQuantityInput(
  props: React.ComponentProps<typeof TextInput>,
) {
  const { c } = useTheme();
  return (
    <TextInput
      keyboardType="numbers-and-punctuation"
      maxLength={11}
      {...props}
      style={{
        width: 72,
        height: 34,
        paddingHorizontal: 6,
        paddingVertical: 3,
        fontSize: 16,
        textAlign: "right",
        color: c.ink,
        backgroundColor: c.surface,
        borderWidth: 1,
        borderColor: c.border,
        borderRadius: 6,
      }}
    />
  );
}
