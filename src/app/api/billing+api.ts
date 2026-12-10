import { authenticated, body, failure, sameOrigin } from "../../server/db";
import { mp } from "../../server/mercadopago";
import { planChange } from "../../domain/billing";
import type { PlanId } from "../../domain/commerce";
export function GET() {
  return Response.json(
    { enabled: process.env.BILLING_ENABLED === "true" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await authenticated(request);
    const input = await body(request);
    if (process.env.BILLING_ENABLED !== "true")
      return Response.json(
        {
          error:
            "Assinaturas aguardam configuração e homologação do Mercado Pago.",
        },
        { status: 503 },
      );
    const { data: org } = await db
      .from("organizations")
      .select("*")
      .eq("id", input.organizationId)
      .eq("owner_id", user.id)
      .single();
    if (!org) throw new Error("Somente o proprietário.");
    const { data: sub } = await db
      .from("subscriptions")
      .select("*")
      .eq("organization_id", org.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (input.action === "cancel") {
      if (sub?.provider_id && !sub.cancel_at_period_end)
        await mp(`/preapproval/${encodeURIComponent(sub.provider_id)}`, "PUT", {
          status: "cancelled",
        });
      if (sub) {
        const { error } = await db
          .from("subscriptions")
          .update({ cancel_at_period_end: true, status: "cancelled" })
          .eq("id", sub.id);
        if (error) throw error;
      }
      return Response.json({ ok: true });
    }
    const { data: plan } = await db
      .from("plans")
      .select("*")
      .eq("id", input.plan)
      .eq("active", true)
      .single();
    if (!plan || plan.id === "free") throw new Error("Plano inválido.");
    if (
      sub?.provider_id &&
      sub.status === "pending" &&
      !sub.cancel_at_period_end
    ) {
      if (sub.plan_id !== plan.id)
        throw new Error(
          "Cancele ou finalize a assinatura pendente antes de escolher outro plano.",
        );
      const pending = await mp(
        `/preapproval/${encodeURIComponent(sub.provider_id)}`,
      );
      return Response.json({ url: pending.init_point });
    }
    if (
      sub?.provider_id &&
      sub.status === "expired" &&
      !sub.cancel_at_period_end
    ) {
      const previous = await mp(
        `/preapproval/${encodeURIComponent(sub.provider_id)}`,
      );
      if (previous.status !== "cancelled")
        await mp(`/preapproval/${encodeURIComponent(sub.provider_id)}`, "PUT", {
          status: "cancelled",
        });
      const stopped = await db
        .from("subscriptions")
        .update({ cancel_at_period_end: true })
        .eq("id", sub.id);
      if (stopped.error) throw stopped.error;
    }
    if (
      sub?.provider_id &&
      sub.status !== "expired" &&
      !sub.cancel_at_period_end
    ) {
      const provider = await mp(
        `/preapproval/${encodeURIComponent(sub.provider_id)}`,
      );
      if (
        provider.status !== "authorized" ||
        !sub.paid_until ||
        new Date(sub.paid_until) <= new Date()
      )
        throw new Error(
          "Regularize a assinatura atual antes de mudar de plano.",
        );
      // Amount changes are enabled only after the specific provider behaviour has been homologated.
      if (process.env.BILLING_PLAN_CHANGES_ENABLED !== "true")
        throw new Error(
          "Mudanças de plano aguardam homologação. Entre em contato para ajustar sua assinatura.",
        );
      await mp(`/preapproval/${encodeURIComponent(sub.provider_id)}`, "PUT", {
        auto_recurring: {
          transaction_amount: plan.price_cents / 100,
          currency_id: "BRL",
        },
      });
      const immediate =
        planChange(org.plan_id as PlanId, plan.id as PlanId) ===
        "immediate_next_price";
      const { error } = await db.rpc("record_plan_change", {
        org: org.id,
        target: plan.id,
        immediate,
      });
      if (error) throw error;
      return Response.json({ ok: true });
    }
    const { data: pending, error: pendingError } = await db.rpc(
      "begin_subscription",
      { org: org.id, target: plan.id },
    );
    if (pendingError) throw pendingError;
    if (pending.provider_id) {
      const existing = await mp(
        `/preapproval/${encodeURIComponent(pending.provider_id)}`,
      );
      return Response.json({ url: existing.init_point });
    }
    const provider = await mp(
      "/preapproval",
      "POST",
      {
        reason: `INNEXA Vitrine ${plan.name}`,
        external_reference: pending.id,
        payer_email: user.email,
        back_url: `${process.env.APP_URL}/dashboard`,
        auto_recurring: {
          frequency: 1,
          frequency_type: "months",
          transaction_amount: plan.price_cents / 100,
          currency_id: "BRL",
        },
        status: "pending",
      },
      pending.id,
    );
    const { error } = await db
      .from("subscriptions")
      .update({ provider_id: provider.id })
      .eq("id", pending.id);
    if (error) throw error;
    return Response.json({ url: provider.init_point });
  } catch (e) {
    return failure(e);
  }
}
