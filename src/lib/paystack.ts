export function formatPaystackPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) return `+254${digits.slice(1)}`;
  if (digits.startsWith('254')) return `+${digits}`;
  return `+254${digits}`;
}

export async function triggerPaystackMpesaStk({
  amountKes,
  phone,
  email,
  apiRef,
}: {
  amountKes: number;
  phone: string;
  email: string;
  apiRef: string;
}) {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;
  if (!secretKey || secretKey.includes('your_actual')) {
    throw new Error('PAYSTACK_SECRET_KEY is not configured in .env.local');
  }

  const reference = `RHS_${Date.now()}_${Math.floor(Math.random() * 10000)}`;

  const res = await fetch('https://api.paystack.co/charge', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secretKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: Math.ceil(amountKes * 100), // Paystack uses cents (KES 100 = 10000)
      email,
      currency: 'KES',
      reference,
      mobile_money: {
        phone: formatPaystackPhone(phone),
        provider: 'mpesa',
      },
      metadata: {
        api_ref: apiRef,
      },
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.status) {
    throw new Error(data?.message || 'Failed to initiate Paystack M-Pesa STK Push');
  }

  return {
    reference: data.data?.reference || reference,
    status: data.data?.status, // usually 'pay_offline'
    displayText: data.data?.display_text || 'Check your phone to enter your M-Pesa PIN.',
  };
}