import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { fulfillPayment } from '@/lib/payment-fulfillment';

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-paystack-signature') || '';
    const secret = process.env.PAYSTACK_SECRET_KEY || '';

    const expected = crypto
      .createHmac('sha512', secret)
      .update(rawBody)
      .digest('hex');

    const isValid =
      signature.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid Paystack signature' }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    if (event.event === 'charge.success') {
      const data = event.data;
      const apiRef = data?.metadata?.api_ref;
      const amountKes = Number(data?.amount || 0) / 100; // convert cents back to KES
      const receipt = data?.receipt_number || data?.reference || 'PAID';

      if (apiRef) {
        await fulfillPayment(apiRef, amountKes, receipt);
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Webhook error' },
      { status: 500 }
    );
  }
}