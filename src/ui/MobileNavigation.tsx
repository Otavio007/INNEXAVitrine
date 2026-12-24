import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { useLocale } from "../lib/i18n";
import { useTheme } from "./theme";

const labels = {
  pt: ["Abrir menu", "Fechar menu"],
  en: ["Open menu", "Close menu"],
  es: ["Abrir menú", "Cerrar menú"],
};

export function MobileNavigation({
  open,
  setOpen,
  logo,
  plan,
  children,
}: React.PropsWithChildren<{
  open: boolean;
  setOpen: (open: boolean) => void;
  logo: React.ReactNode;
  plan: React.ReactNode;
}>) {
  const { c } = useTheme();
  const { lang } = useLocale();
  const [show, hide] = labels[lang];
  const slide = useRef(new Animated.Value(-340)).current;
  useEffect(() => {
    if (!open) {
      slide.setValue(-340);
      return;
    }
    if (
      Platform.OS === "web" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      slide.setValue(0);
      return;
    }
    const motion = Animated.timing(slide, {
      toValue: 0,
      duration: 210,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
    });
    motion.start();
    return () => motion.stop();
  }, [open, slide]);
  const close = () => setOpen(false);
  const icon = (dismiss: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={dismiss ? hide : show}
      accessibilityState={dismiss ? undefined : { expanded: open }}
      onPress={dismiss ? close : () => setOpen(true)}
      style={({ pressed }) => [
        styles.icon,
        { backgroundColor: pressed || !dismiss ? c.light : "transparent" },
      ]}
    >
      <Svg width={22} height={22} viewBox="0 0 24 24" accessible={false}>
        <Path
          d={dismiss ? "M6 6L18 18M18 6L6 18" : "M3 5h18M3 12h14M3 19h18"}
          stroke={c.accent}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    </Pressable>
  );
  return (
    <>
      <View
        style={[
          styles.bar,
          { backgroundColor: c.surface, borderBottomColor: c.border },
        ]}
      >
        {icon(false)}
        <View style={{ flex: 1 }}>{logo}</View>
        {plan}
      </View>
      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={close}
      >
        <View style={{ flex: 1, backgroundColor: "rgba(8,17,35,0.46)" }}>
          <Pressable
            accessible={false}
            focusable={false}
            style={StyleSheet.absoluteFill}
            onPress={close}
          />
          <Animated.View
            style={[
              styles.drawer,
              {
                backgroundColor: c.surface,
                transform: [{ translateX: slide }],
              },
            ]}
          >
            <View
              style={[
                styles.bar,
                {
                  borderBottomColor: c.border,
                  justifyContent: "space-between",
                },
              ]}
            >
              {logo}
              {icon(true)}
            </View>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.content}
            >
              {children}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    gap: 12,
    minHeight: 60,
    borderBottomWidth: 1,
  },
  icon: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
  },
  drawer: {
    width: "86%",
    maxWidth: 336,
    height: "100%",
    borderTopRightRadius: 22,
    borderBottomRightRadius: 22,
    overflow: "hidden",
  },
  content: { padding: 12, paddingBottom: 42, gap: 3 },
});
