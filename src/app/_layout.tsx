import React from "react";
import { EssentialStorageNotice } from "../ui/EssentialStorageNotice";
import { Stack } from "expo-router";
import Head from "expo-router/head";
import { colors, ThemeProvider } from "../ui/theme";
import { LocaleProvider } from "../lib/i18n";
export { ErrorBoundary } from "expo-router";
export default function Layout() {
  return (
    <>
      <Head>
        <link
          rel="icon"
          type="image/x-icon"
          sizes="16x16 32x32 48x48"
          href="/innexa-vitrine-v2.ico"
        />
      </Head>
      <ThemeProvider>
        <LocaleProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
            }}
          />
          <EssentialStorageNotice />
        </LocaleProvider>
      </ThemeProvider>
    </>
  );
}
