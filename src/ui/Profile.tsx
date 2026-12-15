import { usePanelCopy } from "../lib/panelCopy";
import React, { useEffect, useState } from "react";
import { db } from "../lib/supabase";
import { Card, Field, Button, Txt, Notice } from "./theme";
export function Profile({
  languagePicker,
}: {
  languagePicker: React.ReactNode;
}) {
  const tr = usePanelCopy();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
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
        .select("full_name")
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
      }
    })();
  }, []);
  async function save() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await db().auth.getUser();
      if (!data.user) throw new Error(tr("Sessão expirada."));
      const { error } = await db()
        .from("profiles")
        .upsert({ id: data.user.id, full_name: name.trim() });
      if (error) throw error;
      setNotice(tr("Perfil salvo."));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Txt size={23} bold>
        {tr("Meu perfil")}
      </Txt>
      <Field
        label={tr("Nome completo")}
        value={name}
        onChangeText={setName}
        maxLength={120}
      />
      <Field
        label={tr("Email")}
        value={email}
        editable={false}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <Txt muted size={12}>
        {tr(
          "O email é usado para entrar na conta e não pode ser alterado aqui.",
        )}
      </Txt>

      {registration.whatsapp && (
        <Txt muted>WhatsApp: +{registration.whatsapp}</Txt>
      )}
      {registration.city && (
        <Txt muted>
          {tr("Cidade:")} {registration.city}
        </Txt>
      )}
      {registration.cnpj && <Txt muted>CNPJ: {registration.cnpj}</Txt>}
      {languagePicker}
      <Notice message={error} error />
      <Notice message={notice} />
      <Button disabled={busy || !email.trim()} onPress={save}>
        {busy ? tr("Salvando…") : tr("Salvar perfil")}
      </Button>
    </Card>
  );
}
