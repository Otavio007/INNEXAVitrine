import React, { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import { assessPassword } from "../domain/password";
import { useLocale } from "../lib/i18n";
import { Field, Row, Txt, useTheme } from "./theme";

const copy = {
  pt: {
    show: "Mostrar senha",
    hide: "Ocultar senha",
    strength: "Força da senha",
    levels: ["Fraca", "Moderada", "Forte", "Muito forte"],
    length: "Pelo menos 8 caracteres",
    uppercase: "Uma letra maiúscula",
    lowercase: "Uma letra minúscula",
    number: "Um número",
    symbol: "Um símbolo (ex.: !, @, #)",
  },
  en: {
    show: "Show password",
    hide: "Hide password",
    strength: "Password strength",
    levels: ["Weak", "Fair", "Strong", "Very strong"],
    length: "At least 8 characters",
    uppercase: "An uppercase letter",
    lowercase: "A lowercase letter",
    number: "A number",
    symbol: "A symbol (e.g. !, @, #)",
  },
  es: {
    show: "Mostrar contraseña",
    hide: "Ocultar contraseña",
    strength: "Seguridad de la contraseña",
    levels: ["Débil", "Moderada", "Fuerte", "Muy fuerte"],
    length: "Al menos 8 caracteres",
    uppercase: "Una letra mayúscula",
    lowercase: "Una letra minúscula",
    number: "Un número",
    symbol: "Un símbolo (p. ej. !, @, #)",
  },
};

export function PasswordField({
  label,
  value,
  onChangeText,
  newPassword,
  onDarkBackground = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  newPassword: boolean;
  onDarkBackground?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  const { lang } = useLocale();
  const { c } = useTheme();
  const labels = copy[lang];
  const { requirements, level, progress } = assessPassword(value);
  const percent = Math.round(progress * 100);
  return (
    <View style={{ gap: 8 }}>
      <View>
        <Field
          onDarkBackground={onDarkBackground}
          style={{ paddingRight: 44 }}
          label={label}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!visible}
          autoComplete={newPassword ? "new-password" : "current-password"}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? labels.hide : labels.show}
          onPress={() => setVisible((current) => !current)}
          style={{
            position: "absolute",
            right: 2,
            bottom: 0,
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Svg
            width={18}
            height={18}
            viewBox="0 0 24 24"
            fill="none"
            stroke={
              visible ? c.primary : onDarkBackground ? "#53647c" : c.muted
            }
            strokeWidth={1.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
            <Circle cx={12} cy={12} r={3} />
            {visible && <Path d="M3 3l18 18" />}
          </Svg>
        </Pressable>
      </View>
      {newPassword && (
        <View style={{ gap: 5 }}>
          <Row style={{ justifyContent: "space-between" }}>
            <Txt size={12} bold>
              {labels.strength}
            </Txt>
            {!!value && (
              <Txt size={12} muted>
                {labels.levels[level]}
              </Txt>
            )}
          </Row>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel={labels.strength}
            accessibilityValue={{ min: 0, max: 100, now: percent }}
            style={{
              height: 5,
              backgroundColor: c.border,
              borderRadius: 3,
              flexDirection: "row",
            }}
          >
            <View
              style={{
                flex: percent,
                borderRadius: 3,
                backgroundColor: level === 0 ? c.danger : c.primary,
              }}
            />
            <View style={{ flex: 100 - percent }} />
          </View>
          {requirements.map(({ key, met }) => (
            <Txt key={key} size={12} muted={!met}>
              {met ? "✓" : "○"} {labels[key]}
            </Txt>
          ))}
        </View>
      )}
    </View>
  );
}
