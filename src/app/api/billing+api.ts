import {
  authenticated,
  body,
  failure,
  sameOrigin,
  userDb,
} from "../../server/db";
import { mp } from "../../server/mercadopago";
import {
  sourcePlanId,
  assertCataloguePlan,
  billingCreationEnabled,
  billingConfigurationIssues,
  billingLiveMode,
} from "../../server/billing-config";
import {
  hostedCheckoutPayload,
  checkoutUrl,
} from "../../server/billing-checkout";
import {
  billingStore,
  cancelProviderContract,
  checkContract,
  syncProviderState,
  syncSubscription,
} from "../../server/billing-sync";
import {
  validateBillingAcknowledgement,
  BILLING_NOTICE_VERSION,
} from "../../domain/legal";
import { planChange } from "../../domain/billing";
import type { PlanId } from "../../domain/commerce";
export async function GET(request: Request) {
  const result: Record<string, unknown> = { enabled: billingCreationEnabled() };
  if (request.headers.has("authorization")) {
    try {
      await authenticated(request);
      result.syncEnabled = process.env.BILLING_WEBHOOKS_ENABLED === "true";
      const admin = await userDb(request).rpc("is_platform_admin");
      if (!admin.error && admin.data === true)
        result.configurationIssues = billingConfigurationIssues();
    } catch {
      /* Public availability only. */
    }
  }
  return Response.json(result, { headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const { db, user } = await authenticated(request),
      input = await body(request);
    if (!["change", "cancel", "sync"].includes(input.action))
      throw new Error("Operação de assinatura inválida.");
    const orgResult = await db
      .from("organizations")
      .select("*")
      .eq("id", input.organizationId)
      .eq("owner_id", user.id)
      .is("deactivated_at", null)
      .single();
    if (orgResult.error || !orgResult.data)
      throw new Error(
        "Somente o proprietário ativo pode gerenciar a assinatura.",
      );
    const org = orgResult.data;
    const access = await userDb(request).rpc("can_access", {
      org: org.id,
      permission: "settings",
      shop: null,
    });
    if (access.error || !access.data) throw new Error("Sem acesso à empresa.");
    const subResult = await db
      .from("subscriptions")
      .select("*")
      .eq("organization_id", org.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (subResult.error) throw subResult.error;
    let sub = subResult.data;
    const store = billingStore(db);
    if (input.action === "cancel") {
      if (sub?.provider_id) {
        await cancelProviderContract(sub.provider_id, store);
      } else if (sub) {
        if (sub.checkout_started_at)
          throw new Error(
            "A contratação está em verificação. Confirme seu estado no Mercado Pago antes de cancelar.",
          );
        const result = await db
          .from("subscriptions")
          .update({ cancel_at_period_end: true, status: "cancelled" })
          .eq("id", sub.id);
        if (result.error) throw result.error;
      }
      return Response.json({ ok: true });
    }
    if (input.action === "sync") {
      if (process.env.BILLING_WEBHOOKS_ENABLED !== "true")
        return Response.json(
          { error: "Sincronização financeira aguardando homologação." },
          { status: 503 },
        );
      if (!sub?.provider_id) return Response.json({ ok: true, pending: true });
      const result = await syncSubscription(
        sub.provider_id,
        store,
        mp,
        billingLiveMode(),
      );
      if (result.complete) {
        const settled = await db.rpc("reconcile_billing_entitlement", {
          subscription_ref: sub.id,
        });
        if (settled.error) throw settled.error;
      }
      return Response.json({ ok: true, ...result });
    }
    if (!billingCreationEnabled())
      return Response.json(
        {
          error:
            "Assinaturas aguardam configuração e homologação do Mercado Pago.",
        },
        { status: 503 },
      );
    if (org.blocked) throw new Error("Empresa indisponível para contratação.");
    if (!["pro", "business"].includes(input.plan))
      throw new Error("Plano inválido.");
    const planResult = await db
      .from("plans")
      .select("*")
      .eq("id", input.plan)
      .eq("active", true)
      .single();
    if (planResult.error || !planResult.data)
      throw new Error("Plano indisponível.");
    const plan = planResult.data;
    if (
      sub?.provider_id &&
      sub.status === "pending" &&
      !sub.cancel_at_period_end &&
      (sub.next_price_cents ?? sub.billing_amount_cents) !== plan.price_cents
    )
      throw new Error(
        "A contratação pendente tem um preço anterior. Cancele essa contratação antes de confirmar o plano com o valor atual.",
      );
    validateBillingAcknowledgement(input.acknowledgement, plan.price_cents);
    const recorded = await db.from("billing_acknowledgements").insert({
      organization_id: org.id,
      user_id: user.id,
      plan_id: plan.id,
      price_cents: plan.price_cents,
      notice_version: BILLING_NOTICE_VERSION,
    });
    if (recorded.error)
      throw new Error(
        "Não foi possível registrar sua confirmação. Tente novamente após atualizar a página.",
      );
    if (
      sub?.provider_id &&
      sub.status === "pending" &&
      !sub.cancel_at_period_end
    ) {
      if (sub.plan_id !== plan.id)
        throw new Error(
          "Finalize ou cancele a contratação pendente antes de escolher outro plano.",
        );
      const current = await syncProviderState(sub.provider_id, store);
      if (["pending", "authorized"].includes(current.provider.status))
        return Response.json({ url: checkoutUrl(current.provider) });
      throw new Error(
        "A assinatura mudou. Atualize o painel antes de contratar.",
      );
    }
    if (
      sub?.provider_id &&
      sub.status !== "expired" &&
      !sub.cancel_at_period_end
    ) {
      const provider = await mp(
        "/preapproval/" + encodeURIComponent(sub.provider_id),
      );
      await checkContract(provider, store);
      if (
        provider.status !== "authorized" ||
        !sub.paid_until ||
        new Date(sub.paid_until) <= new Date()
      )
        throw new Error(
          "Regularize a assinatura atual antes de mudar de plano.",
        );
      if (process.env.BILLING_PLAN_CHANGES_ENABLED !== "true")
        throw new Error("Mudanças de plano aguardam homologação.");
      await mp("/preapproval/" + encodeURIComponent(sub.provider_id), "PUT", {
        auto_recurring: {
          transaction_amount: plan.price_cents / 100,
          currency_id: "BRL",
        },
      });
      const result = await db.rpc("record_plan_change", {
        org: org.id,
        target: plan.id,
        immediate:
          planChange(org.plan_id as PlanId, plan.id as PlanId) ===
          "immediate_next_price",
      });
      if (result.error) throw result.error;
      return Response.json({ ok: true });
    }
    if (
      sub?.provider_id &&
      sub.status === "expired" &&
      !sub.cancel_at_period_end
    )
      throw new Error(
        "Cancele a recorrência anterior antes de contratar novamente.",
      );
    const sourceId = sourcePlanId(plan.id),
      catalogue = await mp("/preapproval_plan/" + encodeURIComponent(sourceId)),
      merchant = await mp("/users/me");
    assertCataloguePlan(
      catalogue,
      sourceId,
      plan.price_cents,
      String(merchant.id),
    );
    if (!merchant.id || !user.email)
      throw new Error("Dados da contratação incompletos.");
    const pendingResult = await db.rpc("begin_subscription", {
      org: org.id,
      target: plan.id,
    });
    if (pendingResult.error) throw pendingResult.error;
    const pending = pendingResult.data;
    if (pending.provider_id) {
      const current = await syncProviderState(pending.provider_id, store);
      return Response.json({ url: checkoutUrl(current.provider) });
    }
    const payload = hostedCheckoutPayload({
      id: pending.id,
      email: user.email,
      name: plan.name,
      price: plan.price_cents,
      sourcePlan: catalogue,
      sourceId,
      merchant: String(merchant.id),
      appUrl: process.env.APP_URL || "",
    });
    const prepared = await db.rpc("prepare_billing_contract", {
      subscription_ref: pending.id,
      source_plan: sourceId,
      expected_amount: plan.price_cents,
      merchant: String(merchant.id),
    });
    if (prepared.error) throw prepared.error;
    const claimed = await db.rpc("claim_billing_checkout", {
      subscription_ref: pending.id,
    });
    if (claimed.error) throw claimed.error;
    const created = await mp("/preapproval", "POST", payload, pending.id);
    if (!created.id)
      throw new Error(
        "Contratação em verificação: resposta incompleta do provedor.",
      );
    const context = await syncProviderState(String(created.id), store);
    return Response.json({ url: checkoutUrl(context.provider) });
  } catch (e) {
    return failure(e);
  }
}
