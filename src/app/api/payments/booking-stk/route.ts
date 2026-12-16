import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase';
import { triggerPaystackMpesaStk } from '@/lib/paystack';
import { CONVENIENCE_FEE_KES } from '@/types/rahisi';

export async function POST(req: Request) {
  try {
    const { bookingId, phone } = await req.json();
    const supabase = createAdminSupabase();

    const { data: booking, error } = await supabase
      .from('bookings')
      .select('*, clinics(require_deposit, deposit_amount_kes)')
      .eq('id', bookingId)
      .single();

    if (error || !booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const baseAmount = booking.clinics?.require_deposit
      ? Number(booking.clinics.deposit_amount_kes || 500)
      : Number(booking.price_kes);

    const totalCharge = baseAmount + CONVENIENCE_FEE_KES;
    const patientEmail = `${booking.reference_code.toLowerCase()}@patients.rahisi.co.ke`;

    const stk = await triggerPaystackMpesaStk({
      amountKes: totalCharge,
      phone,
      email: patientEmail,
      apiRef: `BOOKING:${booking.id}`,
    });

    await supabase
      .from('bookings')
      .update({
        payment_status: 'pending',
        convenience_fee_kes: CONVENIENCE_FEE_KES,
        mpesa_checkout_request_id: stk.reference,
      })
      .eq('id', booking.id);

    return NextResponse.json({
      success: true,
      reference: stk.reference,
      displayText: stk.displayText,
      totalCharged: totalCharge,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'M-Pesa request failed' },
      { status: 400 }
    );
  }
}