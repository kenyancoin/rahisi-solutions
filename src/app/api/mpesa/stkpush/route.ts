import { NextResponse } from 'next/server';
import { createAdminSupabase } from '@/lib/supabase';

async function getMpesaAccessToken() {
  const baseUrl =
    process.env.MPESA_ENV === 'production'
      ? 'https://api.safaricom.co.ke'
      : 'https://sandbox.safaricom.co.ke';

  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString('base64');

  const res = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await res.json();
  return { accessToken: data.access_token, baseUrl };
}

export async function POST(req: Request) {
  try {
    const { bookingId, phone, amount } = await req.json();

    // Normalize phone to 2547XXXXXXXX
    const cleaned = phone.replace(/\s+/g, '').replace(/^\+/, '');
    const formattedPhone = cleaned.startsWith('0') ? `254${cleaned.slice(1)}` : cleaned;

    const { accessToken, baseUrl } = await getMpesaAccessToken();
    const timestamp = new Date()
      .toISOString()
      .replace(/[^0-9]/g, '')
      .slice(0, 14);

    const password = Buffer.from(
      `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
    ).toString('base64');

    const stkRes = await fetch(`${baseUrl}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.ceil(Number(amount)),
        PartyA: formattedPhone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: formattedPhone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: 'RahisiSolutions',
        TransactionDesc: 'Medical Booking Fee',
      }),
    });

    const stkData = await stkRes.json();

    if (stkData.ResponseCode === '0') {
      const supabase = createAdminSupabase();
      await supabase
        .from('bookings')
        .update({
          payment_status: 'pending',
          mpesa_checkout_request_id: stkData.CheckoutRequestID,
        })
        .eq('id', bookingId);

      return NextResponse.json({ success: true, checkoutRequestId: stkData.CheckoutRequestID });
    }

    return NextResponse.json({ success: false, error: stkData.errorMessage || 'STK Push failed' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ success: false, error: 'Server error initiating M-Pesa' }, { status: 500 });
  }
}