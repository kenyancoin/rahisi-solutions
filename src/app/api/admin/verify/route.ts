import { NextResponse } from 'next/server';
import { createServerSupabase } from '@/lib/supabase-server';
import { createAdminSupabase } from '@/lib/supabase';
import { sendSMS } from '@/lib/notifications';

export async function POST(req: Request) {
  try {
    const serverSupabase = await createServerSupabase();
    const { data: { user } } = await serverSupabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Please sign in as Admin.' }, { status: 401 });
    }

    const supabase = createAdminSupabase();
    const { data: adminRow } = await supabase
      .from('platform_admins')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!adminRow) {
      return NextResponse.json({ error: 'Forbidden: Platform Admin access only.' }, { status: 403 });
    }

    const { clinicId, action, rejectionReason } = await req.json();

    const updateData =
      action === 'approve'
        ? {
            verification_status: 'verified',
            verified_at: new Date().toISOString(),
            rejection_reason: null,
          }
        : {
            verification_status: 'rejected',
            rejection_reason: rejectionReason || 'Invalid or expired license documents.',
          };

    const { data: clinic, error } = await supabase
      .from('clinics')
      .update(updateData)
      .eq('id', clinicId)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    try {
      if (action === 'approve') {
        await sendSMS(
          clinic.phone,
          `Congratulations! ${clinic.name} is now verified on Rahisi Solutions. Your live booking link is: https://rahisi.co.ke/book/${clinic.slug}`
        );
      } else {
        await sendSMS(
          clinic.phone,
          `Rahisi Solutions: Verification for ${clinic.name} requires attention. Reason: ${updateData.rejection_reason}`
        );
      }
    } catch (smsErr) {
      console.warn('SMS skipped:', smsErr);
    }

    return NextResponse.json({ success: true, clinic });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}