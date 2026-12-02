/**
 * Kuwait / GCC Subscription Payment Adapters:
 * - Tap Payments (KNET + Apple Pay + Visa/Mastercard)
 * - MyFatoorah (KNET + Apple Pay + mada)
 */

export interface CheckoutSessionInput {
  tenantId: string;
  tenantName: string;
  planCode: string;
  billingCycle: "monthly" | "yearly";
  amountKwd: number;
  customerEmail: string;
  redirectUrl: string;
  webhookUrl: string;
  provider?: "tap_knet" | "myfatoorah_knet";
}

export interface CheckoutSessionResult {
  mode: "live_gateway" | "sandbox_simulator";
  provider: "tap_knet" | "myfatoorah_knet";
  chargeId: string;
  checkoutUrl: string;
  amountKwd: number;
  currency: "KWD";
}

export async function createSubscriptionCheckout(
  input: CheckoutSessionInput
): Promise<CheckoutSessionResult> {
  const provider =
    input.provider ||
    (process.env.PAYMENT_PROVIDER === "myfatoorah" ? "myfatoorah_knet" : "tap_knet");

  // 1) Tap Payments Live/Test API (KNET Source: src_kw.knet or src_all)
  const tapKey = process.env.TAP_SECRET_KEY || "";
  if (provider === "tap_knet" && tapKey.startsWith("sk_")) {
    const resp = await fetch("https://api.tap.company/v2/charges", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tapKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: input.amountKwd,
        currency: "KWD",
        threeDSecure: true,
        save_card: false,
        description: `BALDOUR SaaS Subscription (${input.planCode} - ${input.billingCycle})`,
        metadata: {
          tenantId: input.tenantId,
          planCode: input.planCode,
          billingCycle: input.billingCycle,
        },
        customer: {
          first_name: input.tenantName,
          email: input.customerEmail,
        },
        source: { id: "src_kw.knet" },
        post: { url: input.webhookUrl },
        redirect: { url: input.redirectUrl },
      }),
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Tap Payments error (${resp.status}): ${txt}`);
    }
    const data = (await resp.json()) as { id?: string; transaction?: { url?: string } };
    return {
      mode: "live_gateway",
      provider: "tap_knet",
      chargeId: data.id || `chg_tap_${Date.now()}`,
      checkoutUrl: data.transaction?.url || input.redirectUrl,
      amountKwd: input.amountKwd,
      currency: "KWD",
    };
  }

  // 2) MyFatoorah Live/Test API (KNET PaymentMethodId: 1)
  const mfKey = process.env.MYFATOORAH_API_KEY || "";
  const mfBase = process.env.MYFATOORAH_BASE_URL || "https://apitest.myfatoorah.com";
  if (provider === "myfatoorah_knet" && mfKey.length > 20) {
    const resp = await fetch(`${mfBase}/v2/ExecutePayment`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${mfKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        PaymentMethodId: 1, // KNET
        CustomerName: input.tenantName,
        CustomerEmail: input.customerEmail,
        InvoiceValue: input.amountKwd,
        DisplayCurrencyIso: "KWD",
        CallBackUrl: input.redirectUrl,
        ErrorUrl: input.redirectUrl,
        CustomerReference: `${input.tenantId}:${input.planCode}:${input.billingCycle}`,
      }),
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`MyFatoorah error (${resp.status}): ${txt}`);
    }
    const data = (await resp.json()) as {
      Data?: { InvoiceId?: number; PaymentURL?: string };
    };
    return {
      mode: "live_gateway",
      provider: "myfatoorah_knet",
      chargeId: `mf_${data.Data?.InvoiceId || Date.now()}`,
      checkoutUrl: data.Data?.PaymentURL || input.redirectUrl,
      amountKwd: input.amountKwd,
      currency: "KWD",
    };
  }

  // 3) Sandbox / Built-In KNET Simulator (zero blocking before merchant keys are added)
  const chargeId = `knet_sim_${Date.now()}`;
  return {
    mode: "sandbox_simulator",
    provider,
    chargeId,
    checkoutUrl: `${input.redirectUrl}?simulated_knet=1&charge_id=${chargeId}&plan=${encodeURIComponent(
      input.planCode
    )}&cycle=${input.billingCycle}`,
    amountKwd: input.amountKwd,
    currency: "KWD",
  };
}
