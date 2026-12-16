import { createAdminSupabase } from '@/lib/supabase';
import { sendSMS } from '@/lib/notifications';
import { PlanTier, PRICING_PLANS } from '@/types/rahisi';

export async function fulfillPayment(apiRef: string, amountPaid: number, receipt: string) {
  const supabase = createAdminSupabase();

  if (apiRef.startsWith('BOOKING:')) {
    const bookingId = apiRef.replace('BOOKING:', '');
    const { data: booking } = await supabase
      .from('bookings')
      .update({
        payment_status: 'paid',
        amount_paid_kes: amountPaid,
        mpesa_receipt_number: receipt,
      })
      .eq('id', bookingId)
      .select('*, clinics(name, sms_credits, id)')
      .single();

    if (booking) {
      try {
        if ((booking.clinics?.sms_credits || 0) > 0) {
          await sendSMS(
            booking.patient_phone,
            `Confirmed! Ref: ${booking.reference_code}. KES ${amountPaid} (${receipt}) received for ${booking.service_name} at ${booking.clinics.name} on ${booking.appointment_date} at ${booking.time_slot}.`
          );
          await supabase
            .from('clinics')
            .update({ sms_credits: booking.clinics.sms_credits - 1 })
            .eq('id', booking.clinics.id);
        }
      } catch (e) {
        console.warn('SMS skipped:', e);
      }
    }
    return { type: 'booking', updated: !!booking };
  }

  if (apiRef.startsWith('SUB:')) {
    const subId = apiRef.replace('SUB:', '');
    const { data: subRow } = await supabase
      .from('subscription_payments')
      .update({ status: 'paid' })
      .eq('id', subId)
      .select()
      .single();

    if (subRow) {
      const plan = PRICING_PLANS[subRow.plan_tier as PlanTier];
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 30);

      await supabase
        .from('clinics')
        .update({
          plan_tier: subRow.plan_tier,
          plan_expires_at: expiresAt.toISOString(),
          sms_credits: plan?.smsIncluded || 150,
        })
        .eq('id', subRow.clinic_id);
    }
    return { type: 'subscription', updated: !!subRow };
  }

  return { type: 'unknown', updated: false };
}