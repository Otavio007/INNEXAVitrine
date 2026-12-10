import React, { useEffect, useState } from "react";
import { Image, View, type ImageStyle, type StyleProp } from "react-native";
import { Txt, useTheme } from "./theme";
export function ProductPhoto({
  uri,
  label,
  style,
}: {
  uri?: string;
  label: string;
  style: StyleProp<ImageStyle>;
}) {
  const [failed, setFailed] = useState(false);
  const { c } = useTheme();
  useEffect(() => setFailed(false), [uri]);
  if (!uri || failed)
    return (
      <View
        accessible
        accessibilityLabel={label}
        style={[
          style as any,
          {
            backgroundColor: c.light,
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          },
        ]}
      >
        <Txt size={32} muted>
          ▦
        </Txt>
      </View>
    );
  return (
    <Image
      source={{ uri }}
      accessibilityLabel={label}
      style={style}
      onError={() => setFailed(true)}
    />
  );
}
