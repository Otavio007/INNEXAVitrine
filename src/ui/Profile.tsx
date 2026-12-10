import React, { useEffect, useState } from "react";
import { db } from "../lib/supabase";
import { Card, Field, Button, Txt, Notice, Row } from "./theme";
export function Profile() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [locale, setLocale] = useState("pt-BR");
  const [registration, setRegistration] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    void (async () => {
      const { data } = await db().auth.getUser();
      if (!data.user) return;
      setEmail(data.user.email ?? "");
      setRegistration(data.user.user_metadata ?? {});
      setName(data.user.user_metadata?.full_name ?? "");
      const profile = await db()
        .from("profiles")
        .select("full_name,locale")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profile.error) {
        setError(profile.error.message);
        return;
      }
      if (profile.data) {
        setName(
          profile.data.full_name || data.user.user_metadata?.full_name || "",
        );
        setLocale(profile.data.locale);
      }
    })();
  }, []);
  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await db().auth.getUser();
      if (!data.user) throw new Error("Sessão expirada.");
      const { error } = await db()
        .from("profiles")
        .upsert({ id: data.user.id, full_name: name.trim(), locale });
      if (error) throw error;
      if (email !== data.user.email) {
        const { error } = await db().auth.updateUser({ email });
        if (error) throw error;
        setNotice(
          "Perfil salvo. Confirme a alteração de email pelas instruções recebidas.",
        );
      } else setNotice("Perfil salvo.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Txt size={23} bold>
        Meu perfil
      </Txt>
      <Field
        label="Nome completo"
        value={name}
        onChangeText={setName}
        maxLength={120}
      />
      <Field
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Txt bold>Idioma preferido</Txt>
      {registration.whatsapp && (
        <Txt muted>WhatsApp: +{registration.whatsapp}</Txt>
      )}
      {registration.city && <Txt muted>Cidade: {registration.city}</Txt>}
      {registration.cnpj && <Txt muted>CNPJ: {registration.cnpj}</Txt>}
      <Row>
        {[
          ["pt-BR", "Português"],
          ["en", "English"],
          ["es", "Español"],
        ].map(([id, label]) => (
          <Button
            key={id}
            secondary={locale !== id}
            onPress={() => setLocale(id)}
          >
            {label}
          </Button>
        ))}
      </Row>
      <Notice message={error} error />
      <Notice message={notice} />
      <Button disabled={busy || !email.trim()} onPress={save}>
        {busy ? "Salvando…" : "Salvar perfil"}
      </Button>
    </Card>
  );
}
