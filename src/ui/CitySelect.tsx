import { usePanelCopy } from "../lib/panelCopy";
import React, { useEffect, useState } from "react";
import { View, Pressable, ScrollView } from "react-native";
import { Field, Txt, useTheme } from "./theme";
import {
  resolveMunicipality,
  searchMunicipalities,
  type Municipality,
} from "../domain/municipalities";
export function CitySelect({
  label,
  value,
  state,
  cityId,
  onChange,
}: {
  label: string;
  value: string;
  state?: string;
  cityId?: string;
  onChange: (name: string, state: string, id: string) => void;
}) {
  const tr = usePanelCopy();
  const { c } = useTheme();
  const selected = resolveMunicipality(value, state, cityId);
  const [query, setQuery] = useState(value),
    [open, setOpen] = useState(false);
  useEffect(() => {
    if (value || cityId) {
      setQuery(value);
      setOpen(false);
    }
  }, [value, cityId]);
  const options = searchMunicipalities(query);
  function pick(city: Municipality) {
    setQuery(city.name);
    setOpen(false);
    onChange(city.name, city.state, city.id);
  }
  return (
    <View
      style={{
        gap: 5,
        minWidth: 140,
        maxWidth: "100%",
        flexGrow: 1,
        flexShrink: 1,
      }}
    >
      <Field
        label={label}
        value={
          open
            ? query
            : selected
              ? `${selected.name} — ${selected.state}`
              : value
        }
        placeholder={tr("Pesquise e selecione a cidade")}
        onFocus={() => {
          setQuery(value);
          setOpen(true);
        }}
        onChangeText={(text) => {
          setQuery(text);
          setOpen(true);
          if (value) onChange("", "", "");
        }}
        maxLength={120}
        autoComplete="off"
      />
      {open && (
        <View
          style={{
            borderWidth: 1,
            borderColor: c.border,
            borderRadius: 8,
            backgroundColor: c.surface,
            overflow: "hidden",
          }}
        >
          <ScrollView
            style={{ maxHeight: 180 }}
            keyboardShouldPersistTaps="handled"
          >
            {options.map((city) => (
              <Pressable
                key={city.id}
                accessibilityRole="button"
                accessibilityLabel={`${tr("Selecionar ")}${city.name} — ${city.state}`}
                onPress={() => pick(city)}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: c.border,
                }}
              >
                <Txt size={13}>
                  {city.name} — {city.state}
                </Txt>
              </Pressable>
            ))}
          </ScrollView>
          {!options.length && (
            <Txt muted size={12} style={{ padding: 10 }}>
              {query.trim().length < 2
                ? tr("Digite pelo menos 2 letras.")
                : tr("Nenhuma cidade encontrada. Confira a escrita.")}
            </Txt>
          )}
        </View>
      )}
    </View>
  );
}
