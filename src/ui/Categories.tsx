import { usePanelCopy } from "../lib/panelCopy";
import React, { useEffect, useState } from "react";
import { db } from "../lib/supabase";
import { Card, Row, Txt, Button, Field, Notice } from "./theme";
type Category = {
  id: string;
  name: string;
  image_url: string | null;
  active: boolean;
  position: number;
};
export function Categories({
  organization,
  canEdit,
}: {
  organization: string;
  canEdit: boolean;
}) {
  const tr = usePanelCopy();
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [image, setImage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() {
    const { data, error } = await db()
      .from("categories")
      .select("id,name,image_url,active,position")
      .eq("organization_id", organization)
      .order("position")
      .order("id");
    if (error) throw error;
    setCategories(data ?? []);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [organization]);
  async function mutate(fn: () => PromiseLike<{ error: unknown }>) {
    setBusy(true);
    setError("");
    try {
      const { error } = await fn();
      if (error) throw error;
      await load();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (image && !/^https:\/\//i.test(image)) {
      setError(tr("Use uma URL HTTPS para a imagem."));
      return;
    }
    const payload = {
      organization_id: organization,
      name: name.trim(),
      image_url: image || null,
    };
    const ok = await mutate(() =>
      editing
        ? db().from("categories").update(payload).eq("id", editing)
        : db()
            .from("categories")
            .insert({ ...payload, position: categories.length }),
    );
    if (ok) {
      setName("");
      setImage("");
      setEditing(null);
    }
  }
  async function move(category: Category, direction: -1 | 1) {
    const index = categories.findIndex((c) => c.id === category.id);
    const next = [...categories];
    if (!next[index + direction]) return;
    [next[index], next[index + direction]] = [
      next[index + direction],
      next[index],
    ];
    setBusy(true);
    setError("");
    try {
      const result = await db().rpc("reorder_categories", {
        org: organization,
        ordered_ids: next.map((c) => c.id),
      });
      if (result.error) throw result.error;
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Notice message={error} error />
      {canEdit && (
        <Card>
          <Txt size={23} bold>
            {editing ? tr("Editar categoria") : tr("Nova categoria")}
          </Txt>
          <Field label={tr("Nome")} value={name} onChangeText={setName} />
          <Field
            label={tr("Imagem da categoria (URL HTTPS, opcional)")}
            value={image}
            onChangeText={setImage}
            autoCapitalize="none"
          />
          <Row>
            <Button disabled={busy || !name.trim()} onPress={save}>
              {tr("Salvar categoria")}
            </Button>
            {editing && (
              <Button
                secondary
                onPress={() => {
                  setEditing(null);
                  setName("");
                  setImage("");
                }}
              >
                {tr("Cancelar")}
              </Button>
            )}
          </Row>
        </Card>
      )}
      {categories.map((category, index) => (
        <Card key={category.id}>
          <Row style={{ justifyContent: "space-between" }}>
            <Txt bold>
              {category.name} {!category.active ? tr("· Oculta") : ""}
            </Txt>
            {canEdit && (
              <Row>
                <Button
                  secondary
                  disabled={busy || index === 0}
                  onPress={() => move(category, -1)}
                >
                  ↑
                </Button>
                <Button
                  secondary
                  disabled={busy || index === categories.length - 1}
                  onPress={() => move(category, 1)}
                >
                  ↓
                </Button>
                <Button
                  secondary
                  onPress={() => {
                    setEditing(category.id);
                    setName(category.name);
                    setImage(category.image_url ?? "");
                  }}
                >
                  {tr("Editar")}
                </Button>
                <Button
                  secondary
                  disabled={busy}
                  onPress={() =>
                    mutate(() =>
                      db()
                        .from("categories")
                        .update({ active: !category.active })
                        .eq("id", category.id),
                    )
                  }
                >
                  {category.active ? tr("Ocultar") : tr("Ativar")}
                </Button>
              </Row>
            )}
          </Row>
        </Card>
      ))}
      {!categories.length && (
        <Card>
          <Txt muted>{tr("Crie categorias para organizar sua vitrine.")}</Txt>
        </Card>
      )}
    </>
  );
}
