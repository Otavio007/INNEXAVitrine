import { usePanelCopy } from "../lib/panelCopy";
import { usePlanBlocked } from "./PlanAccess";
import React, { useEffect, useState } from "react";
import { View, Image, Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { db, rpc } from "../lib/supabase";
import { paletteFor, type StorePalette } from "../domain/appearance";
import { Card, Row, Txt, Field, Button, Notice } from "./theme";
import { StoreLogoEditor } from "./StoreLogoEditor";
export function StoreAppearance({
  store,
  onSaved,
}: {
  store: Record<string, any>;
  onSaved: () => void;
}) {
  const tr = usePanelCopy();
  const [palette, setPalette] = useState(
    paletteFor(store.store_settings?.palette, store.primary_color),
  );
  const [banners, setBanners] = useState<Record<string, any>[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [remove, setRemove] = useState("");
  async function load() {
    const result = await db()
      .from("store_banners")
      .select("*")
      .eq("store_id", store.id)
      .eq("kind", "banner")
      .order("position")
      .order("id");
    if (result.error) throw result.error;
    setBanners(result.data ?? []);
    if (result.data?.length) {
      const signed = await db()
        .storage.from("catalogue")
        .createSignedUrls(
          result.data.map((b) => b.path),
          600,
        );
      if (signed.error) throw signed.error;
      setUrls(
        Object.fromEntries(
          (signed.data ?? []).map((v) => [v.path!, v.signedUrl!]),
        ),
      );
    }
  }
  useEffect(() => {
    setPalette(paletteFor(store.store_settings?.palette, store.primary_color));
    load().catch((e) => setError(e.message));
  }, [store.id]);
  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function api(method: string, body: FormData | Record<string, unknown>) {
    const { data } = await db().auth.getSession();
    const multipart = body instanceof FormData;
    const response = await fetch("/api/banner", {
      method,
      headers: {
        Authorization: `Bearer ${data.session?.access_token}`,
        ...(!multipart ? { "Content-Type": "application/json" } : {}),
      },
      body: multipart ? body : JSON.stringify(body),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error);
    return result;
  }
  const customizationBlocked = usePlanBlocked("customization");
  const controls = (
    <>
      <Txt muted size={12}>
        {tr(
          "Defina as cinco cores. Personalização disponível nos planos compatíveis.",
        )}
      </Txt>
      {(
        Object.entries({
          background: tr("Fundo"),
          buttons: tr("Botões"),
          cards: tr("Cards"),
          text: tr("Texto principal"),
          subtext: tr("Texto secundário"),
        }) as [keyof StorePalette, string][]
      ).map(([key, label]) => (
        <Row key={key}>
          {Platform.OS === "web" ? (
            React.createElement("input", {
              type: "color",
              "aria-label": `${tr("Selecionar cor: ")}${label}`,
              value: /^#[0-9a-f]{6}$/i.test(palette[key])
                ? palette[key]
                : "#ffffff",
              onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                setPalette((p) => ({ ...p, [key]: event.target.value })),
              style: {
                width: 30,
                height: 30,
                padding: 0,
                border: 0,
                background: "transparent",
                cursor: "pointer",
              },
            })
          ) : (
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 7,
                borderWidth: 1,
                borderColor: "#cbd5e1",
                backgroundColor: /^#[0-9a-f]{6}$/i.test(palette[key])
                  ? palette[key]
                  : "#ffffff",
              }}
            />
          )}
          <Field
            label={label}
            value={palette[key]}
            onChangeText={(value) =>
              setPalette((p) => ({ ...p, [key]: value }))
            }
            autoCapitalize="none"
            maxLength={7}
          />
        </Row>
      ))}
      <Txt bold>{tr("Banners rotativos")}</Txt>
      <Txt muted size={12}>
        {tr(
          "Até 5 imagens, de até 2 MB cada. Prefira fotos horizontais. O nome e os horários ficam sobre o degradê na parte inferior.",
        )}
      </Txt>
      {banners.map((banner, index) => (
        <Card key={banner.id} style={{ padding: 10 }}>
          <Image
            source={{ uri: urls[banner.path] }}
            style={{ height: 100, width: "100%", borderRadius: 8 }}
            resizeMode="cover"
          />
          <Row>
            <Txt size={12}>
              {tr("Banner")} {index + 1}
            </Txt>
            {[-1, 1].map((direction) => (
              <Button
                key={direction}
                secondary
                disabled={
                  busy ||
                  index + direction < 0 ||
                  index + direction >= banners.length
                }
                onPress={() =>
                  setBanners((rows) => {
                    const next = [...rows];
                    [next[index], next[index + direction]] = [
                      next[index + direction],
                      next[index],
                    ];
                    return next;
                  })
                }
              >
                {direction < 0 ? "←" : "→"}
              </Button>
            ))}
            <Button
              secondary
              disabled={busy}
              onPress={() => setRemove(banner.id)}
            >
              {tr("Remover")}
            </Button>
          </Row>
          {remove === banner.id && (
            <Row>
              <Txt muted size={12}>
                {tr("Remover esta imagem?")}
              </Txt>
              <Button
                disabled={busy}
                onPress={() =>
                  act(async () => {
                    await api("DELETE", { id: banner.id });
                    await load();
                    setRemove("");
                    setNotice(tr("Banner removido."));
                    onSaved();
                  })
                }
              >
                {tr("Confirmar remoção")}
              </Button>
              <Button secondary onPress={() => setRemove("")}>
                {tr("Manter")}
              </Button>
            </Row>
          )}
        </Card>
      ))}
      <Button
        secondary
        disabled={busy || banners.length >= 5}
        onPress={() =>
          act(async () => {
            const chosen = await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ["images"],
              quality: 0.8,
            });
            if (chosen.canceled) return;
            const image = chosen.assets[0];
            const blob = await (await fetch(image.uri)).blob();
            if (blob.size > 2 * 1024 * 1024)
              throw new Error(tr("Escolha uma imagem de até 2 MB."));
            const form = new FormData();
            form.append("storeId", store.id);
            form.append("image", blob, image.fileName || "banner.jpg");
            await api("POST", form);
            await load();
            setNotice(
              tr("Imagem enviada. Salve a aparência após ajustar a ordem."),
            );
            onSaved();
          })
        }
      >
        {tr("Adicionar imagem")}
      </Button>
      <Notice message={error} error />
      <Notice message={notice} />
      <Button
        disabled={busy}
        onPress={() =>
          act(async () => {
            if (Object.values(palette).some((v) => !/^#[0-9a-f]{6}$/i.test(v)))
              throw new Error(tr("Use cores no formato #123456."));
            await rpc("save_store", {
              shop: store.id,
              data: {
                organization_id: store.organization_id,
                appearance_only: true,
                palette,
                primary_color: palette.buttons,
                banner_order: banners.map((v) => v.id),
              },
            });
            setNotice(tr("Aparência salva."));
            onSaved();
          })
        }
      >
        {busy ? tr("Salvando…") : tr("Salvar aparência")}
      </Button>
    </>
  );
  return (
    <Card>
      <Txt size={19} bold>
        {tr("Aparência da vitrine")}
      </Txt>
      <StoreLogoEditor store={store} onSaved={onSaved} />
      {customizationBlocked ? (
        <Notice message="" error requirement={{ feature: "customization" }} />
      ) : (
        controls
      )}
    </Card>
  );
}
