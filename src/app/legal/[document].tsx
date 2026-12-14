import React from "react";
import { useLocalSearchParams, router } from "expo-router";
import { Page, Card, Txt, Button, Row } from "../../ui/theme";
import { useLocale } from "../../lib/i18n";
import { LEGAL_VERSION, legalCopy } from "../../domain/legal";
import { legalDocuments } from "../../content/legal";
import { LegalLinks } from "../../ui/LegalLinks";
export default function Legal() {
  const { document } = useLocalSearchParams<{ document: string }>();
  const { lang, setLang } = useLocale();
  const key =
    document === "privacy" || document === "terms" || document === "cookies"
      ? document
      : null;
  return (
    <Page>
      <Button secondary onPress={() => router.push("/")}>
        INNEXA Vitrine
      </Button>
      <Row>
        {(["pt", "en", "es"] as const).map((l) => (
          <Button key={l} secondary={lang !== l} onPress={() => setLang(l)}>
            {l.toUpperCase()}
          </Button>
        ))}
      </Row>
      <Card>
        <Txt size={30} bold>
          {key ? legalCopy[lang][key] : "404"}
        </Txt>
        <Txt muted size={12}>
          {LEGAL_VERSION}
        </Txt>
        {key &&
          legalDocuments[lang][key].map(([title, text]) => (
            <React.Fragment key={title}>
              <Txt size={19} bold>
                {title}
              </Txt>
              <Txt>{text}</Txt>
            </React.Fragment>
          ))}
      </Card>
      <LegalLinks contact credit />
    </Page>
  );
}
