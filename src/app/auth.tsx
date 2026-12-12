import React, { useEffect, useState } from "react";
import { LegalLinks } from "../ui/LegalLinks";
import { router, useLocalSearchParams } from "expo-router";
import { View, Pressable } from "react-native";
import {
  Page,
  Card,
  Txt,
  Field,
  Button,
  Notice,
  Row,
  useCompact,
} from "../ui/theme";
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
          password: "Pelo menos 8 caracteres",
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
            password: "Al menos 8 caracteres",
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
            password: "At least 8 characters",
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
  return (
    <Page>
      <Header showSignup={false} />
      <LegalLinks />
      <View
        style={{
          width: "100%",
          maxWidth: mode === "signup" ? 500 : 400,
          alignSelf: "center",
          paddingVertical: compact ? 12 : 28,
        }}
      >
        <Card style={{ padding: compact ? 20 : 28, gap: 16 }}>
          <Txt muted size={12}>
            INNEXA VITRINE
          </Txt>
          <Txt size={26} bold style={{ letterSpacing: -0.6 }}>
            {mode === "signup"
              ? t.signup
              : mode === "forgot"
                ? t.forgot
                : mode === "reset"
                  ? t.newPassword
                  : t.login}
          </Txt>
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
            <Field
              label={t.password}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={
                mode === "signup" || mode === "reset"
                  ? "new-password"
                  : "current-password"
              }
              placeholder={mode === "signup" ? copy.password : undefined}
            />
          )}
          <Notice message={error} error />
          <Notice message={msg} />
          <Button
            disabled={
              busy ||
              (!email && mode !== "reset") ||
              ((mode === "signup" || mode === "reset") &&
                password.length < 8) ||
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
          <Row>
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
                  <Txt>{t.signup}</Txt>
                </Pressable>
                <Pressable onPress={() => setMode("forgot")}>
                  <Txt muted>{t.forgot}</Txt>
                </Pressable>
              </>
            )}
          </Row>
          {!configured && (
            <Notice message="Ambiente de desenvolvimento: configure o Supabase para habilitar cadastro e login." />
          )}
        </Card>
      </View>
    </Page>
  );
}
