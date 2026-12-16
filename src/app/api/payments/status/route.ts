import { NextResponse } from 'next/server';
import { fulfillPayment } from '@/lib/payment-fulfillment';

export async function POST(req: Request) {
  try {
    const { reference } = await req.json();
    const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      },
    });

    const json = await res.json();
    const tx = json?.data;

    if (tx?.status === 'success' && tx?.metadata?.api_ref) {
      const amountKes = Number(tx.amount || 0) / 100;
      const receipt = tx.receipt_number || tx.reference;
      await fulfillPayment(tx.metadata.api_ref, amountKes, receipt);
    }

    return NextResponse.json({
      status: tx?.status || 'pending',
      gatewayResponse: tx?.gateway_response || '',
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Status check failed' },
      { status: 400 }
    );
  }
}