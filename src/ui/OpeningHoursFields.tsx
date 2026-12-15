import { usePanelCopy } from "../lib/panelCopy";
import React, { useState } from "react";
import { View, ScrollView } from "react-native";
import { Field, Txt } from "./theme";
const days = [
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
  "Domingo",
];
export function OpeningHoursFields({
  value,
  onChange,
}: {
  value: Record<string, string>;
  onChange: (value: Record<string, string>) => void;
}) {
  const tr = usePanelCopy();
  const [width, setWidth] = useState(0);
  const gap = 10;
  const columns = width >= 1040 ? 7 : 4;
  const contentWidth = Math.max(width, columns * 140 + (columns - 1) * gap);
  const cellWidth = (contentWidth - (columns - 1) * gap) / columns;
  return (
    <View
      style={{ gap: 8, width: "100%" }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Txt bold>{tr("Horário de funcionamento")}</Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={width > 0 && width < contentWidth}
        style={{ flexGrow: 0 }}
      >
        <View
          testID="opening-hours-grid"
          style={{
            width: contentWidth,
            flexDirection: "row",
            flexWrap: "wrap",
            gap,
          }}
        >
          {days.map((day) => (
            <View key={day} style={{ width: cellWidth }}>
              <Field
                label={tr(day)}
                placeholder="09:00–18:00"
                value={value[day] ?? ""}
                onChangeText={(text) => onChange({ ...value, [day]: text })}
                maxLength={100}
              />
            </View>
          ))}
        </View>
      </ScrollView>
      <Txt muted size={11}>
        {width > 0 && width < contentWidth
          ? tr("Deslize para ver todos os dias. ")
          : ""}
        {tr("Use o intervalo de atendimento ou “Fechado”.")}
      </Txt>
    </View>
  );
}
