import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase';
import { sendSMS } from '@/lib/notifications';

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const stkCallback = payload?.Body?.stkCallback;
    if (!stkCallback) return NextResponse.json({ ok: true });

    const checkoutId = stkCallback.CheckoutRequestID;
    const resultCode = stkCallback.ResultCode;
    const supabase = createAdminSupabase();

    if (resultCode === 0) {
      const items = stkCallback.CallbackMetadata?.Item || [];
      const receipt = items.find((i: { Name: string }) => i.Name === 'MpesaReceiptNumber')?.Value;

      const { data: booking } = await supabase
        .from('bookings')
        .update({
          payment_status: 'paid',
          mpesa_receipt_number: receipt,
        })
        .eq('mpesa_checkout_request_id', checkoutId)
        .select('*, clinics(name, location)')
        .single();

      if (booking) {
        await sendSMS(
          booking.patient_phone,
          `Confirmed! Ref: ${booking.reference_code}. Payment ${receipt} received for ${booking.service_name} at ${booking.clinics.name} on ${booking.appointment_date} at ${booking.time_slot}.`
        );
      }
    } else {
      await supabase
        .from('bookings')
        .update({ payment_status: 'failed' })
        .eq('mpesa_checkout_request_id', checkoutId);
    }

    return NextResponse.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  } catch {
    return NextResponse.json({ ResultCode: 1, ResultDesc: 'Failed' }, { status: 500 });
  }
}