import { usePanelCopy } from "../lib/panelCopy";
import {
  planRequirementFromError,
  usePlanUpgrade,
  type PlanRequirement,
} from "./PlanAccess";
import React, { createContext, useContext, useState, useEffect } from "react";
import {
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  StyleSheet,
  type ViewStyle,
} from "react-native";
import {
  paletteFor,
  readableOn,
  type StorePalette,
} from "../domain/appearance";
const StoreColors = createContext<StorePalette | null>(null);
export function StoreTheme({
  palette,
  children,
}: React.PropsWithChildren<{ palette: StorePalette }>) {
  return (
    <StoreColors.Provider value={paletteFor(palette)}>
      {children}
    </StoreColors.Provider>
  );
}
export const brand = {
  deep: "#0F2942",
  blue: "#2563EB",
  pale: "#DBEAFE",
  white: "#FFFFFF",
  graphite: "#1E293B",
};
export const colors = {
  bg: "#F4F8FF",
  surface: brand.white,
  ink: brand.deep,
  muted: "#46586D",
  border: brand.pale,
  primary: brand.blue,
  accent: brand.blue,
  light: brand.pale,
  green: "#148266",
  danger: "#b91c1c",
};
const BrandArea = createContext<"landing" | "admin" | null>(null);
export const BrandAreaProvider = BrandArea.Provider;
const navy = "#14213D";
const cream = "#F4EDE0";
const coral = "#F25C54";

const ThemeContext = createContext({ dark: false, toggle: () => {} });
export function ThemeProvider({ children }: React.PropsWithChildren) {
  const [dark, setDark] = useState(false);
  return (
    <ThemeContext.Provider value={{ dark, toggle: () => setDark((v) => !v) }}>
      {children}
    </ThemeContext.Provider>
  );
}
export function useTheme(): React.ContextType<typeof ThemeContext> & {
  c: typeof colors;
  primaryText?: string;
} {
  const t = useContext(ThemeContext);
  const palette = useContext(StoreColors);
  const area = useContext(BrandArea);
  if (palette)
    return {
      ...t,
      c: {
        ...colors,
        bg: palette.background,
        surface: palette.cards,
        primary: palette.buttons,
        accent: palette.buttons,
        ink: palette.text,
        muted: palette.subtext,
        border: palette.subtext + "30",
        light: palette.buttons + "16",
      },
    };
  if (area) {
    const primary = area === "landing" ? coral : t.dark ? cream : navy;
    return {
      ...t,
      primaryText: primary === navy ? cream : navy,
      c: {
        ...colors,
        primary,
        bg: t.dark ? navy : cream,
        surface: t.dark ? "#202F4B" : cream,
        ink: t.dark ? cream : navy,
        muted: t.dark ? "#D3CFC7" : "#474E5C",
        accent: t.dark ? cream : navy,
        border: t.dark ? "#536078" : "#D2C9BA",
        light: t.dark ? "#33435F" : "#E6DCCE",
      },
    };
  }
  return {
    ...t,
    c: t.dark
      ? {
          ...colors,
          bg: brand.deep,
          surface: brand.graphite,
          ink: brand.white,
          accent: brand.pale,
          muted: "#BFCEE1",
          border: "#405877",
          light: "#25456A",
        }
      : colors,
  };
}
export function Txt({
  children,
  size = 14,
  bold = false,
  muted = false,
  style,
  ...props
}: React.ComponentProps<typeof Text> & {
  size?: number;
  bold?: boolean;
  muted?: boolean;
}) {
  const { c } = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          fontFamily: "system-ui",
          color: muted ? c.muted : c.ink,
          fontSize: size,
          lineHeight: size * 1.5,
          fontWeight: bold ? "700" : "400",
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Button({
  children,
  onPress,
  secondary = false,
  danger = false,
  disabled = false,
  style,
}: React.PropsWithChildren<{
  onPress: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}>) {
  const { c, primaryText } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          paddingHorizontal: 15,
          paddingVertical: 9,
          minHeight: 40,
          borderRadius: 8,
          alignSelf: "flex-start",
          maxWidth: "100%",
          backgroundColor: danger
            ? colors.danger
            : secondary
              ? c.light
              : c.primary,
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Txt
        size={13}
        bold
        style={{
          color: danger
            ? readableOn(colors.danger)
            : secondary
              ? c.accent
              : (primaryText ?? readableOn(c.primary)),
        }}
      >
        {children}
      </Txt>
    </Pressable>
  );
}
export function Field({
  label,
  onDarkBackground = false,
  ...props
}: React.ComponentProps<typeof TextInput> & {
  label: string;
  onDarkBackground?: boolean;
}) {
  const { c } = useTheme();
  return (
    <View
      style={{
        gap: 5,
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 140,
        maxWidth: "100%",
      }}
    >
      <Txt
        size={12}
        bold
        style={onDarkBackground ? { color: "#fff" } : undefined}
      >
        {label}
      </Txt>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c.muted}
        {...props}
        style={[
          {
            backgroundColor: c.surface,
            color: c.ink,
            borderColor: c.border,
            borderWidth: 1,
            borderRadius: 8,
            paddingHorizontal: 11,
            paddingVertical: 8,
            fontSize: 16,
            minHeight: 40,
            width: "100%",
          },
          onDarkBackground && {
            backgroundColor: "#f7f8fa",
            color: brand.graphite,
            borderColor: "#f7f8fa",
          },
          props.style,
        ]}
      />
    </View>
  );
}
export function Card({
  children,
  style,
}: React.PropsWithChildren<{ style?: ViewStyle }>) {
  const { c } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: c.surface,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: c.border,
          padding: 18,
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Row({
  children,
  style,
}: React.PropsWithChildren<{ style?: ViewStyle }>) {
  return (
    <View
      style={[
        {
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
export function Page({
  children,
  scrollRef,
}: React.PropsWithChildren<{
  scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>;
}>) {
  const { c } = useTheme();
  const compact = useCompact();
  return (
    <ScrollView
      ref={scrollRef}
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{
        padding: compact ? 16 : 28,
        paddingBottom: 60,
        alignItems: "center",
      }}
    >
      <View style={{ width: "100%", maxWidth: 1160, gap: compact ? 24 : 32 }}>
        {children}
      </View>
    </ScrollView>
  );
}
export function Badge({ children }: React.PropsWithChildren) {
  const { c } = useTheme();
  return (
    <View
      style={{
        backgroundColor: c.light,
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: 30,
        alignSelf: "flex-start",
      }}
    >
      <Txt size={12} bold style={{ color: c.accent }}>
        {children}
      </Txt>
    </View>
  );
}
export function Notice({
  message,
  error = false,
  requirement,
}: {
  message: string;
  error?: boolean;
  requirement?: PlanRequirement;
}) {
  const tr = usePanelCopy();
  const upgrade = usePlanUpgrade(
    requirement ?? (error ? planRequirementFromError(message) : undefined),
  );
  if (!message && !upgrade) return null;
  return (
    <View
      accessibilityRole="alert"
      style={{
        padding: 14,
        borderRadius: 10,
        backgroundColor: error ? "#fff0f0" : "#e8f7f0",
      }}
    >
      {!!message && (
        <Txt style={{ color: error ? "#a42236" : "#116448" }}>{message}</Txt>
      )}
      {upgrade && (
        <View style={{ gap: 8, marginTop: message ? 8 : 0 }}>
          <Txt style={{ color: error ? "#a42236" : "#116448" }}>
            {upgrade.message}
          </Txt>
          {upgrade.requestOwner && (
            <Txt style={{ color: "#a42236" }}>
              {tr("Peça ao proprietário para alterar o plano.")}
            </Txt>
          )}
          {upgrade.onChange && (
            <Row>
              <Button onPress={upgrade.onChange}>{tr("Mudar plano")}</Button>
            </Row>
          )}
        </View>
      )}
    </View>
  );
}
export function useCompact() {
  const { width } = useWindowDimensions();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return !mounted || width < 800;
}
