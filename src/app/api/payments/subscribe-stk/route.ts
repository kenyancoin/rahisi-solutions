import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase-server';
import { createAdminSupabase } from '@/lib/supabase';
import { triggerPaystackMpesaStk } from '@/lib/paystack';
import { PlanTier, PRICING_PLANS } from '@/types/rahisi';

export async function POST(req: Request) {
  try {
    const serverSupabase = await createServerSupabase();
    const { data: { user } } = await serverSupabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Please sign in first' }, { status: 401 });
    }

    const { planTier, phone } = (await req.json()) as { planTier: PlanTier; phone: string };
    const plan = PRICING_PLANS[planTier];
    if (!plan || plan.priceKes <= 0) {
      return NextResponse.json({ error: 'Invalid paid plan selected' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: clinic } = await admin
      .from('clinics')
      .select('id, name')
      .eq('owner_id', user.id)
      .single();

    if (!clinic) {
      return NextResponse.json({ error: 'Clinic not found' }, { status: 404 });
    }

    const paymentRef = `SUB-${Date.now()}`;
    const { data: subRow, error: subErr } = await admin
      .from('subscription_payments')
      .insert({
        clinic_id: clinic.id,
        plan_tier: planTier,
        amount_kes: plan.priceKes,
        payment_reference: paymentRef,
        status: 'pending',
      })
      .select()
      .single();

    if (subErr) throw new Error(subErr.message);

    const stk = await triggerPaystackMpesaStk({
      amountKes: plan.priceKes,
      phone,
      email: user.email || 'billing@rahisi.co.ke',
      apiRef: `SUB:${subRow.id}`,
    });

    await admin
      .from('subscription_payments')
      .update({ payment_reference: stk.reference })
      .eq('id', subRow.id);

    return NextResponse.json({
      success: true,
      subPaymentId: subRow.id,
      reference: stk.reference,
      displayText: stk.displayText,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Subscription payment failed' },
      { status: 400 }
    );
  }
}