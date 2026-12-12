import React from "react";
import { Linking } from "react-native";
import { router } from "expo-router";
import { Row, Button } from "./theme";
import { useLocale } from "../lib/i18n";
import { legalCopy, SUPPORT_PHONE } from "../domain/legal";
export function LegalLinks({ contact = false }: { contact?: boolean }) {
  const { lang } = useLocale();
  const c = legalCopy[lang];
  return (
    <Row style={{ width: "100%", maxWidth: "100%", flexShrink: 1 }}>
      {(["privacy", "terms", "cookies"] as const).map((key) => (
        <Button
          key={key}
          secondary
          onPress={() => router.push(`/legal/${key}`)}
        >
          {c[key]}
        </Button>
      ))}
      {contact && (
        <Button
          secondary
          onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_PHONE}`)}
        >
          (19) 99520-3113
        </Button>
      )}
    </Row>
  );
}
