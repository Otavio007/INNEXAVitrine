import React from "react";
import { Pressable } from "react-native";
import { Link } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { SUPPORT_PHONE } from "../domain/legal";
import { useLocale } from "../lib/i18n";

export function FloatingWhatsApp() {
  const { lang } = useLocale();
  const label =
    lang === "pt"
      ? "Fale com a Innexa pelo WhatsApp"
      : lang === "es"
        ? "Habla con Innexa por WhatsApp"
        : "Chat with Innexa on WhatsApp";
  return (
    <Link
      href={`https://wa.me/${SUPPORT_PHONE}`}
      target="_blank"
      rel="noopener noreferrer"
      asChild
    >
      <Pressable
        {...{ hrefAttrs: { target: "_blank", rel: "noopener noreferrer" } }}
        testID="landing-whatsapp"
        accessibilityRole="link"
        accessibilityLabel={label}
        style={{
          position: "absolute",
          bottom: 20,
          right: 20,
          width: 52,
          height: 52,
          borderRadius: 26,
          backgroundColor: "#128c46",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 20,
          boxShadow: "0 3px 12px rgba(0, 0, 0, 0.16)",
        }}
      >
        <Svg width={28} height={28} viewBox="0 0 24 24" aria-hidden>
          <Path
            fill="#ffffff"
            d="M20.52 3.48A11.86 11.86 0 0 0 12.05 0C5.5 0 .17 5.33.17 11.88c0 2.1.55 4.15 1.59 5.95L.07 24l6.32-1.66a11.9 11.9 0 0 0 5.66 1.44h.01c6.55 0 11.88-5.33 11.88-11.88 0-3.18-1.24-6.17-3.42-8.42ZM12.06 21.8a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.75.98 1-3.66-.24-.38a9.85 9.85 0 0 1-1.51-5.27c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.13 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.46-4.44 9.9-9.9 9.9Zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.38-1.47-.88-.78-1.48-1.75-1.65-2.05-.18-.3-.02-.46.13-.61.13-.13.3-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.09 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z"
          />
        </Svg>
      </Pressable>
    </Link>
  );
}
