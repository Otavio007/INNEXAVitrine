import React from "react";
import { Pressable } from "react-native";
import { type Language, useLocale } from "../lib/i18n";
import { usePanelCopy } from "../lib/panelCopy";
import { Row, Txt, useTheme } from "./theme";

const options = [
  ["pt", "Português"],
  ["en", "English"],
  ["es", "Español"],
] as const;

export function PanelLanguage({
  busy,
  change,
}: {
  busy: boolean;
  change: (language: Language) => void;
}) {
  const { lang } = useLocale();
  const { c } = useTheme();
  const tr = usePanelCopy();
  return (
    <Row style={{ gap: 4 }}>
      <Txt size={12} bold>
        {tr("Idioma do painel")}
      </Txt>
      <Row style={{ gap: 2 }}>
        {options.map(([code, label]) => (
          <Pressable
            key={code}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: lang === code }}
            disabled={busy}
            onPress={() => change(code)}
            style={{
              paddingHorizontal: 7,
              paddingVertical: 7,
              borderRadius: 7,
              backgroundColor: lang === code ? c.light : "transparent",
            }}
          >
            <Txt
              size={12}
              bold
              style={{ color: lang === code ? c.accent : c.muted }}
            >
              {code.toUpperCase()}
            </Txt>
          </Pressable>
        ))}
      </Row>
    </Row>
  );
}
