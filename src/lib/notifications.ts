function formatKenyanPhone(phone: string): string {
  const cleaned = phone.replace(/\s+/g, '').replace(/^\+/, '');
  if (cleaned.startsWith('0')) return `+254${cleaned.slice(1)}`;
  if (cleaned.startsWith('254')) return `+${cleaned}`;
  return `+${cleaned}`;
}

export async function sendSMS(to: string, message: string) {
  const formattedPhone = formatKenyanPhone(to);

  if (!process.env.AT_API_KEY) {
    console.log(`[SMS MOCK] To: ${formattedPhone} | Msg: ${message}`);
    return { mocked: true };
  }

  const endpoint =
    process.env.AT_USERNAME === 'sandbox'
      ? 'https://api.sandbox.africastalking.com/version1/messaging'
      : 'https://api.africastalking.com/version1/messaging';

  const body = new URLSearchParams({
    username: process.env.AT_USERNAME!,
    to: formattedPhone,
    message,
    ...(process.env.AT_SENDER_ID ? { from: process.env.AT_SENDER_ID } : {}),
  });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apiKey: process.env.AT_API_KEY!,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: body.toString(),
  });

  return res.json();
}