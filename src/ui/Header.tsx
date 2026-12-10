import React from "react";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { Row, Txt, Button, useTheme, useCompact } from "./theme";
import { useLocale } from "../lib/i18n";
export function Header({ showSignup = true }: { showSignup?: boolean }) {
  const { t, lang, setLang } = useLocale();
  const { toggle, dark } = useTheme();
  const small = useCompact();
  return (
    <Row
      style={{ justifyContent: "space-between", paddingVertical: 6, gap: 10 }}
    >
      <Pressable accessibilityRole="link" onPress={() => router.push("/")}>
        <Txt size={small ? 19 : 21} bold>
          innexa
          <Txt size={small ? 19 : 21} style={{ color: "#1765f3" }}>
            {" "}
            vitrіne
          </Txt>
          <Txt size={11} muted>
            {" "}
            BETA
          </Txt>
        </Txt>
      </Pressable>
      <Row>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change language"
          onPress={() =>
            setLang(lang === "pt" ? "en" : lang === "en" ? "es" : "pt")
          }
        >
          <Txt bold size={12}>
            {lang.toUpperCase()} ↻
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Toggle theme"
          onPress={toggle}
        >
          <Txt>{dark ? "☀" : "◐"}</Txt>
        </Pressable>
        {!small && (
          <Button secondary onPress={() => router.push("/auth")}>
            {t.login}
          </Button>
        )}
        {showSignup && (
          <Button onPress={() => router.push("/signup")}>
            {small ? t.start.split(" ")[0] : t.start}
          </Button>
        )}
      </Row>
    </Row>
  );
}
