import { usePanelCopy } from "../lib/panelCopy";
import React, { useRef, useState, useEffect } from "react";
import { View } from "react-native";
import { Field, Row, Button, Txt, Notice } from "./theme";
import type { StoreAddress } from "../domain/address";
import { CitySelect } from "./CitySelect";
import { resolveMunicipality } from "../domain/municipalities";
export function AddressFields({
  value,
  onChange,
}: {
  value: StoreAddress;
  onChange: (value: StoreAddress) => void;
}) {
  const tr = usePanelCopy();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const current = useRef(value);
  current.current = value;
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  function edit(key: keyof StoreAddress, text: string) {
    onChange({ ...value, [key]: text });
  }
  async function lookup() {
    const cep = value.cep.replace(/\D/g, "");
    if (cep.length !== 8) {
      setMessage(tr("Informe os 8 dígitos do CEP."));
      return;
    }
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage("");
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`, {
        signal: controller.signal,
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (data.erro) {
        setMessage(
          tr("CEP não encontrado. Confira o CEP ou preencha manualmente."),
        );
        return;
      }
      if (current.current.cep.replace(/\D/g, "") !== cep) return;
      const city = resolveMunicipality(
        data.localidade || "",
        data.uf,
        data.ibge,
      );
      onChange({
        ...current.current,
        street: data.logradouro || current.current.street,
        district: data.bairro || current.current.district,
        city: city?.name ?? "",
        city_id: city?.id ?? "",
        state: city?.state ?? "",
      });
      setMessage(
        tr("Endereço localizado. Confira os dados e informe o número."),
      );
    } catch {
      if (current.current.cep.replace(/\D/g, "") === cep)
        setMessage(
          tr(
            "Não foi possível buscar o CEP. Você pode preencher o endereço manualmente.",
          ),
        );
    } finally {
      clearTimeout(timer);
      if (request.current === controller) setBusy(false);
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <Txt bold>{tr("Endereço da loja")}</Txt>
      <Row style={{ alignItems: "flex-end" }}>
        <Field
          label="CEP"
          value={value.cep}
          onChangeText={(v) => edit("cep", v.replace(/[^\d-]/g, ""))}
          maxLength={9}
          placeholder="00000-000"
          keyboardType="number-pad"
        />
        <Button
          disabled={busy}
          secondary
          onPress={lookup}
          style={{ alignSelf: "flex-end" }}
        >
          {busy ? tr("Buscando…") : tr("Buscar CEP")}
        </Button>
      </Row>
      <Field
        label={tr("Rua / logradouro")}
        value={value.street}
        onChangeText={(v) => edit("street", v)}
        maxLength={160}
      />
      <Row>
        <Field
          label={tr("Número")}
          value={value.number}
          onChangeText={(v) => edit("number", v)}
          maxLength={20}
        />
        <Field
          label={tr("Complemento (opcional)")}
          value={value.complement}
          onChangeText={(v) => edit("complement", v)}
          maxLength={120}
        />
      </Row>
      <Field
        label={tr("Bairro")}
        value={value.district}
        onChangeText={(v) => edit("district", v)}
        maxLength={120}
      />
      <Row>
        <CitySelect
          label={tr("Cidade da loja")}
          value={value.city}
          state={value.state}
          cityId={value.city_id}
          onChange={(name, state, id) =>
            onChange({ ...value, city: name, state, city_id: id })
          }
        />
        <Field
          label={tr("Estado (UF)")}
          value={value.state}
          editable={false}
          maxLength={2}
          autoCapitalize="characters"
          placeholder="SP"
        />
      </Row>
      <Notice message={message} />
    </View>
  );
}
