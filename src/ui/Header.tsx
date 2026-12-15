import { SignupButton } from "../components/ui/button-5";
import { FlowButton } from "../components/ui/flow-button";
import React from "react";
import { router } from "expo-router";
import { Pressable, View } from "react-native";
import { Row, Txt, Button, useTheme, useCompact } from "./theme";
import { useLocale } from "../lib/i18n";
export function Header({
  showSignup = true,
  showLogin = true,
  showBrand = true,
}: {
  showSignup?: boolean;
  showLogin?: boolean;
  showBrand?: boolean;
}) {
  const { t, lang, setLang } = useLocale();
  const { toggle, dark, c } = useTheme();
  const small = useCompact();
  const Action = showSignup ? FlowButton : Button;
  return (
    <Row
      style={{ justifyContent: "space-between", paddingVertical: 6, gap: 10 }}
    >
      {showBrand ? (
        <Pressable accessibilityRole="link" onPress={() => router.push("/")}>
          <Txt size={small ? 19 : 21} bold>
            innexa
            <Txt size={small ? 19 : 21} style={{ color: c.accent }}>
              {" "}
              vitrine
            </Txt>
          </Txt>
        </Pressable>
      ) : (
        <View />
      )}
      <Row>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change language"
          onPress={() =>
            setLang(lang === "pt" ? "en" : lang === "en" ? "es" : "pt")
          }
        >
          <Txt bold size={12} style={showBrand ? undefined : { color: "#fff" }}>
            {lang.toUpperCase()} ↻
          </Txt>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Toggle theme"
          onPress={toggle}
        >
          <Txt style={showBrand ? undefined : { color: "#fff" }}>
            {dark ? "☀" : "◐"}
          </Txt>
        </Pressable>
        {!small && showLogin && (
          <Action secondary onPress={() => router.push("/auth")}>
            {t.login}
          </Action>
        )}
        {showSignup && (
          <SignupButton onPress={() => router.push("/signup")}>
            {small ? t.start.split(" ")[0] : t.start}
          </SignupButton>
        )}
      </Row>
    </Row>
  );
}
