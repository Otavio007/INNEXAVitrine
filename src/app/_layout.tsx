import React from "react";
import { Stack } from "expo-router";
import { ThemeProvider } from "../ui/theme";
import { LocaleProvider } from "../lib/i18n";
export { ErrorBoundary } from "expo-router";
export default function Layout() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: "#f5f7fb" },
          }}
        />
      </LocaleProvider>
    </ThemeProvider>
  );
}
