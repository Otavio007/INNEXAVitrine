import { usePanelCopy } from "../lib/panelCopy";
import React, { useEffect, useState } from "react";
import { db } from "../lib/supabase";
import { Card, Field, Button, Txt, Notice } from "./theme";
export function OrganizationSettings({
  organization,
  onSaved,
}: {
  organization: { id: string; name: string };
  onSaved: (name: string) => void;
}) {
  const tr = usePanelCopy();
  const [name, setName] = useState(organization.name);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    setName(organization.name);
  }, [organization.id, organization.name]);
  async function save() {
    setError("");
    setNotice("");
    if (!name.trim() || name.trim().length > 120) {
      setError(tr("Informe um nome de empresa entre 1 e 120 caracteres."));
      return;
    }
    setBusy(true);
    try {
      const { data } = await db().auth.getSession();
      if (!data.session)
        throw new Error(tr("Sessão expirada. Entre novamente."));
      const response = await fetch("/api/organization", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + data.session.access_token,
        },
        body: JSON.stringify({
          organizationId: organization.id,
          name: name.trim(),
        }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error || tr("Não foi possível salvar o nome da empresa."),
        );
      onSaved(result.organization.name);
      setNotice(tr("Nome da empresa atualizado."));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card>
      <Txt size={23} bold>
        {tr("Dados da empresa")}
      </Txt>
      <Txt muted size={12}>
        {tr(
          "Este nome identifica sua empresa no painel. Cada loja mantém seu próprio nome.",
        )}
      </Txt>
      <Field
        label={tr("Nome da empresa")}
        value={name}
        onChangeText={(value) => {
          setName(value);
          setError("");
          setNotice("");
        }}
        maxLength={120}
        editable={!busy}
      />
      <Notice message={error} error />
      <Notice message={notice} />
      <Button
        disabled={busy || name.trim() === organization.name}
        onPress={save}
      >
        {busy ? tr("Salvando…") : tr("Salvar nome da empresa")}
      </Button>
    </Card>
  );
}
