'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarCheck, LayoutDashboard, LogOut, ShieldCheck, ClipboardCheck } from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase';

export function Navbar() {
  const supabase = createBrowserSupabase();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasClinic, setHasClinic] = useState(false);

  useEffect(() => {
    async function loadSession() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || 'Account');
        const { data: adminCheck } = await supabase.rpc('is_platform_admin');
        if (adminCheck) {
          setIsAdmin(true);
          return;
        }
        const { data: clinic } = await supabase
          .from('clinics')
          .select('id')
          .eq('owner_id', user.id)
          .maybeSingle();
        setHasClinic(!!clinic);
      }
    }
    loadSession();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUserEmail(null);
    setIsAdmin(false);
    setHasClinic(false);
    router.push('/');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-600 text-white shadow-sm">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              Rahisi<span className="text-teal-600">Solutions</span>
            </span>
            <span className="hidden items-center gap-1 text-[11px] font-medium text-slate-500 sm:flex">
              <ShieldCheck className="h-3 w-3 text-teal-600" /> Verified Healthcare Booking
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-2.5">
          {userEmail ? (
            <>
              {isAdmin ? (
                <Link
                  href="/admin/verify"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Verification Queue
                </Link>
              ) : (
                <Link
                  href={hasClinic ? '/dashboard' : '/onboarding'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  <LayoutDashboard className="h-4 w-4 text-teal-400" />
                  {hasClinic ? 'My Dashboard' : 'Finish Setup'}
                </Link>
              )}
              <button
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sign In
              </Link>
              <Link
                href="/onboarding"
                className="rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700"
              >
                Register Practice
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}