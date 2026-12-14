import React from "react";
import { Link } from "expo-router";
import { Row, Txt, useTheme } from "./theme";
import { useLocale } from "../lib/i18n";
import { legalCopy, SUPPORT_PHONE } from "../domain/legal";

const developerUrl = "https://linktr.ee/otavioribeiro07";

export function LegalLinks({
  contact = false,
  credit = false,
  shopWhatsApp,
}: {
  contact?: boolean;
  credit?: boolean;
  shopWhatsApp?: `https://wa.me/${string}`;
}) {
  const { lang } = useLocale();
  const { c } = useTheme();
  const labels = legalCopy[lang];
  const textLink = {
    color: c.muted,
    fontSize: 12,
    textDecorationLine: "underline" as const,
  };

  return (
    <Row
      style={{
        justifyContent: "center",
        width: "100%",
        flexShrink: 1,
        gap: 12,
      }}
    >
      {(["privacy", "terms", "cookies"] as const).map((key) => (
        <Link key={key} href={`/legal/${key}`} style={textLink}>
          {labels[key]}
        </Link>
      ))}
      {(contact || shopWhatsApp) && (
        <Link
          href={shopWhatsApp ?? `https://wa.me/${SUPPORT_PHONE}`}
          target="_blank"
          rel="noopener noreferrer"
          style={textLink}
        >
          {shopWhatsApp ? "WhatsApp" : "(19) 99520-3113"}
        </Link>
      )}
      {credit && (
        <Txt muted size={12}>
          Development by{" "}
          <Link
            href={developerUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={textLink}
          >
            Otávio Ribeiro
          </Link>
        </Txt>
      )}
    </Row>
  );
}
