import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { router } from "expo-router";
import { Button, Card, Row, Txt } from "./theme";
import { useLocale } from "../lib/i18n";
import { LEGAL_VERSION, legalCopy } from "../domain/legal";
const key = "innexa-essential-notice";
export function EssentialStorageNotice() {
  const [visible, setVisible] = useState(false);
  const { lang } = useLocale();
  const c = legalCopy[lang];
  useEffect(() => {
    try {
      setVisible(
        typeof localStorage !== "undefined" &&
          localStorage.getItem(key) !== LEGAL_VERSION,
      );
    } catch {
      setVisible(true);
    }
  }, []);
  if (!visible) return null;
  // In normal layout, never an overlay that traps focus or blocks the page.
  return (
    <View
      style={{ padding: 12, maxHeight: 230 }}
      testID="essential-storage-notice"
    >
      <Card>
        <Txt size={12}>{c.notice}</Txt>
        <Row>
          <Button
            secondary
            onPress={() => {
              try {
                localStorage.setItem(key, LEGAL_VERSION);
              } catch {}
              setVisible(false);
            }}
          >
            {c.close}
          </Button>
          <Button secondary onPress={() => router.push("/legal/cookies")}>
            {c.cookies}
          </Button>
        </Row>
      </Card>
    </View>
  );
}
