import { usePanelCopy } from "../lib/panelCopy";
import React, { useEffect, useState } from "react";
import { Image, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { db } from "../lib/supabase";
import { Row, Txt, Button, Notice, useTheme } from "./theme";
export function StoreLogoEditor({
  store,
  onSaved,
}: {
  store: Record<string, any>;
  onSaved: () => void;
}) {
  const tr = usePanelCopy();
  const { c } = useTheme();
  const [url, setUrl] = useState("");
  const [hasLogo, setHasLogo] = useState(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState(false);
  async function load() {
    const result = await db()
      .from("stores")
      .select("logo_url")
      .eq("id", store.id)
      .single();
    if (result.error) throw result.error;
    const path = result.data.logo_url;
    setHasLogo(!!path);
    if (!path) {
      setUrl("");
      return;
    }
    if (/^https?:\/\//i.test(path)) {
      setUrl(path);
      return;
    }
    const signed = await db()
      .storage.from("catalogue")
      .createSignedUrl(path, 600);
    if (signed.error) throw signed.error;
    setUrl(signed.data.signedUrl);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [store.id, store.logo_url]);
  async function api(method: string, form?: FormData) {
    const { data } = await db().auth.getSession();
    const response = await fetch("/api/logo", {
      method,
      headers: {
        Authorization: `Bearer ${data.session?.access_token}`,
        ...(!form ? { "Content-Type": "application/json" } : {}),
      },
      body: form || JSON.stringify({ storeId: store.id }),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    return result;
  }
  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
      await load();
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ gap: 12 }}>
      <Txt bold>{tr("Logo da empresa")}</Txt>
      <Txt muted size={12}>
        {tr(
          "PNG, JPEG ou WebP, até 2 MB. Prefira PNG com fundo transparente. A proporção original será preservada.",
        )}
      </Txt>
      <Row>
        {url && (
          <Image
            accessibilityLabel={tr("Logo atual da loja")}
            source={{ uri: url }}
            resizeMode="contain"
            style={{
              width: 64,
              height: 64,
              borderRadius: 10,
              borderWidth: 1,
              borderColor: c.border,
              backgroundColor: c.bg,
            }}
          />
        )}
        <Button
          secondary
          disabled={busy}
          onPress={() =>
            act(async () => {
              const chosen = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                quality: 1,
              });
              if (chosen.canceled) return;
              const image = chosen.assets[0];
              const blob = await (await fetch(image.uri)).blob();
              if (blob.size > 2 * 1024 * 1024)
                throw new Error(tr("Escolha uma logo de até 2 MB."));
              const form = new FormData();
              form.append("storeId", store.id);
              form.append("image", blob, image.fileName || "logo.png");
              const result = await api("POST", form);
              setMessage(
                result.warning || tr("Logo salva e atualizada na vitrine."),
              );
            })
          }
        >
          {busy
            ? tr("Aguarde…")
            : hasLogo
              ? tr("Trocar logo")
              : tr("Enviar logo")}
        </Button>
        {hasLogo && (
          <Button secondary disabled={busy} onPress={() => setConfirm(true)}>
            {tr("Remover logo")}
          </Button>
        )}
      </Row>
      {confirm && (
        <Row>
          <Txt muted size={12}>
            {tr("Remover a logo desta loja?")}
          </Txt>
          <Button
            disabled={busy}
            onPress={() =>
              act(async () => {
                const result = await api("DELETE");
                setConfirm(false);
                setMessage(result.warning || tr("Logo removida."));
              })
            }
          >
            {tr("Confirmar remoção")}
          </Button>
          <Button secondary onPress={() => setConfirm(false)}>
            {tr("Manter logo")}
          </Button>
        </Row>
      )}
      <Notice message={error} error />
      <Notice message={message} />
    </View>
  );
}
