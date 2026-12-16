import React, { useEffect, useState } from "react";
import { LegalLinks } from "../ui/LegalLinks";
import { router, useLocalSearchParams } from "expo-router";
import LoginView from "../ui/LoginView";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  Pressable,
} from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import {
  brand,
  useTheme,
  Card,
  Txt,
  Field,
  Button,
  Notice,
  Row,
  useCompact,
} from "../ui/theme";
import { assessPassword, requireStrongPassword } from "../domain/password";
import { PasswordField } from "../ui/PasswordField";
import { Header } from "../ui/Header";
import { db, configured } from "../lib/supabase";
import { useLocale } from "../lib/i18n";
import { registrationData } from "../domain/registration";
import { CitySelect } from "../ui/CitySelect";
export default function Auth({ initialMode }: { initialMode?: string }) {
  const { mode: initial, plan } = useLocalSearchParams<{
    mode: string;
    plan?: string;
  }>();
  const requestedPlan =
    plan === "pro" || plan === "business" ? plan : undefined;
  const selectedPlanName = requestedPlan === "pro" ? "Pro" : "Business";
  const dashboardTarget = requestedPlan
    ? { pathname: "/dashboard" as const, params: { plan: requestedPlan } }
    : ("/dashboard" as const);
  const [mode, setMode] = useState(initialMode || initial || "login");
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [cnpj, setCnpj] = useState("");
  const [city, setCity] = useState("");
  const [cityId, setCityId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { t, lang } = useLocale();
  const compact = useCompact();
  const { c, dark } = useTheme();
  const login = mode === "login";
  const FormContainer = login ? View : Card;
  const signupLabel = requestedPlan
    ? lang === "pt"
      ? "Criar conta e continuar"
      : lang === "es"
        ? "Crear cuenta y continuar"
        : "Create account and continue"
    : t.signup;
  const copy =
    lang === "pt"
      ? {
          name: "Nome",
          phone: "WhatsApp",
          city: "Cidade",
          cnpj: "CNPJ da empresa (opcional)",
          intro: "Seu negócio, em uma vitrine simples de gerenciar.",
          hint: "Todos os campos são obrigatórios, exceto o CNPJ.",
          account: "Já tem uma conta?",
          privacy: "Seus dados serão usados para criar e gerenciar sua conta.",
        }
      : lang === "es"
        ? {
            name: "Nombre",
            phone: "WhatsApp",
            city: "Ciudad",
            cnpj: "CNPJ de la empresa (opcional)",
            intro: "Tu negocio, en un escaparate fácil de gestionar.",
            hint: "Todos los campos son obligatorios excepto el CNPJ.",
            account: "¿Ya tienes una cuenta?",
            privacy:
              "Tus datos se utilizarán para crear y gestionar tu cuenta.",
          }
        : {
            name: "Name",
            phone: "WhatsApp",
            city: "City",
            cnpj: "Company CNPJ (optional)",
            intro: "Your business, in a storefront that is easy to manage.",
            hint: "All fields are required except CNPJ.",
            account: "Already have an account?",
            privacy:
              "Your details will be used to create and manage your account.",
          };
  useEffect(() => {
    setMode(initialMode || initial || "login");
  }, [initial, initialMode]);
  useEffect(() => {
    if (configured)
      db()
        .auth.getSession()
        .then(({ data }) => {
          if (data.session && (mode === "login" || mode === "signup"))
            router.replace(dashboardTarget);
        });
  }, []);
  const newPassword = mode === "signup" || mode === "reset";
  async function submit() {
    setBusy(true);
    setError("");
    setMsg("");
    try {
      const client = db();
      const base = process.env.EXPO_PUBLIC_APP_URL || "http://localhost:8088";
      if (mode === "signup") {
        const registration = registrationData({
          name,
          email,
          whatsapp,
          cnpj,
          city,
          city_id: cityId,
          password,
        });
        const { data, error } = await client.auth.signUp({
          email: registration.email,
          password: registration.password,
          options: {
            emailRedirectTo: requestedPlan
              ? `${base}/auth?plan=${requestedPlan}`
              : `${base}/auth`,
            data: registration.metadata,
          },
        });
        if (error) throw error;
        if (data.session) router.replace(dashboardTarget);
        else setMsg(t.checkEmail);
      } else if (mode === "forgot") {
        const { error } = await client.auth.resetPasswordForEmail(email, {
          redirectTo: `${base}/auth?mode=reset`,
        });
        if (error) throw error;
        setMsg(t.resetEmailSent);
      } else if (mode === "reset") {
        requireStrongPassword(password);
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        setMsg(t.passwordUpdated);
        router.replace(dashboardTarget);
      } else {
        const { error } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        router.replace(dashboardTarget);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (login && Platform.OS === "web")
    return (
      <LoginView
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        busy={busy}
        error={error}
        message={msg}
        plan={requestedPlan}
        submit={submit}
        forgot={() => {
          setError("");
          setMsg("");
          setMode("forgot");
        }}
      />
    );
  return (
    <>
      <Svg
        style={StyleSheet.absoluteFill}
        width="100%"
        height="100%"
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id="authBlue" x1="0%" y1="0%" x2="100%" y2="80%">
            <Stop offset="0%" stopColor={brand.blue} />
            <Stop offset="46%" stopColor="#1849A2" />
            <Stop offset="78%" stopColor={brand.deep} />
            <Stop offset="100%" stopColor={brand.graphite} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#authBlue)" />
      </Svg>
      <ScrollView
        style={{
          flex: 1,
          backgroundColor: dark ? brand.deep + "44" : "transparent",
        }}
        contentContainerStyle={{ flexGrow: 1 }}
      >
        <View
          style={{
            backgroundColor: login ? "transparent" : c.bg,
            padding: compact ? 10 : 14,
          }}
        >
          <View style={{ width: "100%", maxWidth: 1160, alignSelf: "center" }}>
            <Header showSignup={false} showLogin={!login} showBrand={!login} />
          </View>
        </View>
        <View
          style={{
            flexGrow: 1,
            justifyContent: "center",
            width: "100%",
            maxWidth: mode === "signup" ? 532 : 432,
            alignSelf: "center",
            paddingHorizontal: 16,
            paddingVertical: compact ? 24 : 40,
          }}
        >
          <FormContainer
            style={{
              padding: compact ? 20 : 28,
              gap: 16,
            }}
          >
            {login ? (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push("/")}
                style={{ alignSelf: "center", marginBottom: 8 }}
              >
                <Txt
                  size={32}
                  bold
                  style={{ color: "#fff", letterSpacing: -1 }}
                >
                  Vitrine
                  <Txt size={32} style={{ color: brand.pale }}>
                    {" "}
                    Digital
                  </Txt>
                </Txt>
              </Pressable>
            ) : (
              <Txt size={26} bold style={{ letterSpacing: -0.6 }}>
                {mode === "signup"
                  ? t.signup
                  : mode === "forgot"
                    ? t.forgot
                    : t.newPassword}
              </Txt>
            )}
            {mode === "signup" && (
              <>
                {requestedPlan && (
                  <Txt bold size={13}>
                    {lang === "pt"
                      ? "Plano selecionado"
                      : lang === "es"
                        ? "Plan seleccionado"
                        : "Selected plan"}
                    : {selectedPlanName}
                  </Txt>
                )}
                <Txt muted size={13}>
                  {copy.intro}
                </Txt>
                <Txt muted size={12}>
                  {copy.hint}
                </Txt>
                <Field
                  label={copy.name}
                  value={name}
                  onChangeText={setName}
                  maxLength={120}
                  autoComplete="name"
                />
              </>
            )}
            {mode !== "reset" && (
              <Field
                label={t.email}
                onDarkBackground={login}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                maxLength={254}
              />
            )}
            {mode === "signup" && (
              <>
                <Row style={{ alignItems: "flex-start", gap: 12 }}>
                  <View style={{ width: compact ? "100%" : "48%" }}>
                    <Field
                      label={copy.phone}
                      value={whatsapp}
                      onChangeText={setWhatsapp}
                      keyboardType="phone-pad"
                      autoComplete="tel"
                      placeholder="(19) 99999-9999"
                      maxLength={24}
                    />
                  </View>
                  <View style={{ width: compact ? "100%" : "48%" }}>
                    <CitySelect
                      label={copy.city}
                      value={city}
                      cityId={cityId}
                      onChange={(name, _state, id) => {
                        setCity(name);
                        setCityId(id);
                      }}
                    />
                  </View>
                </Row>
                <Field
                  label={copy.cnpj}
                  value={cnpj}
                  onChangeText={setCnpj}
                  autoCapitalize="characters"
                  maxLength={18}
                  placeholder="00.000.000/0000-00"
                />
              </>
            )}
            {mode !== "forgot" && (
              <PasswordField
                onDarkBackground={login}
                key={mode}
                label={t.password}
                value={password}
                onChangeText={setPassword}
                newPassword={newPassword}
              />
            )}
            <Notice message={error} error />
            <Notice message={msg} />
            <Button
              style={
                login
                  ? {
                      width: "100%",
                      backgroundColor: brand.blue,
                      opacity: busy ? 0.7 : 1,
                    }
                  : undefined
              }
              disabled={
                busy ||
                (!email && mode !== "reset") ||
                (newPassword && !assessPassword(password).valid) ||
                (mode === "login" && !password) ||
                (mode === "signup" &&
                  (!name.trim() || !whatsapp.trim() || !city.trim()))
              }
              onPress={submit}
            >
              {busy
                ? t.loading
                : mode === "signup"
                  ? signupLabel
                  : mode === "forgot"
                    ? t.sendInstructions
                    : mode === "reset"
                      ? t.savePassword
                      : t.login}
            </Button>
            {mode === "signup" && (
              <Txt muted size={11}>
                {copy.privacy}
              </Txt>
            )}
            <Row
              style={login ? { justifyContent: "space-between" } : undefined}
            >
              {mode === "signup" && (
                <Txt muted size={12}>
                  {copy.account}
                </Txt>
              )}
              {mode !== "login" && (
                <Pressable
                  onPress={() => {
                    setMode("login");
                    router.replace(
                      requestedPlan
                        ? { pathname: "/auth", params: { plan: requestedPlan } }
                        : "/auth",
                    );
                    setError("");
                  }}
                >
                  <Txt>{t.login}</Txt>
                </Pressable>
              )}
              {mode === "login" && (
                <>
                  <Pressable
                    onPress={() =>
                      router.push(
                        requestedPlan
                          ? {
                              pathname: "/signup",
                              params: { plan: requestedPlan },
                            }
                          : "/signup",
                      )
                    }
                  >
                    <Txt style={{ color: "#fff" }}>{t.signup}</Txt>
                  </Pressable>
                  <Pressable onPress={() => setMode("forgot")}>
                    <Txt style={{ color: "#fff" }}>{t.forgot}</Txt>
                  </Pressable>
                </>
              )}
            </Row>
            {!configured && (
              <Notice message="Ambiente de desenvolvimento: configure o Supabase para habilitar cadastro e login." />
            )}
          </FormContainer>
        </View>
        <View style={{ backgroundColor: c.bg + "fa", padding: 16 }}>
          <LegalLinks credit />
        </View>
      </ScrollView>
    </>
  );
}
