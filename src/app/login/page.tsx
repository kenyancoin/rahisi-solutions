'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CalendarCheck, Lock, Mail } from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase';

export default function LoginPage() {
  const supabase = createBrowserSupabase();
  const router = useRouter();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const routeUserByRole = async (userId: string) => {
    const { data: isAdmin } = await supabase.rpc('is_platform_admin');
    if (isAdmin) {
      router.push('/admin/verify');
      return;
    }
    const { data: clinic } = await supabase
      .from('clinics')
      .select('id')
      .eq('owner_id', userId)
      .maybeSingle();

    router.push(clinic ? '/dashboard' : '/onboarding');
  };

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) routeUserByRole(data.user.id);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        setError(error.message);
      } else if (!data.session) {
        setError('Account created! Confirm your email before signing in.');
      } else {
        router.push('/onboarding');
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setError(error.message);
      } else if (data.user) {
        await routeUserByRole(data.user.id);
      }
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 px-4 py-12">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-2xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold text-teal-700">
          <CalendarCheck className="h-5 w-5" />
          Rahisi Solutions
        </Link>

        <h1 className="mt-5 text-2xl font-extrabold text-slate-900">
          {isSignUp ? 'Create Practice Account' : 'Sign In'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isSignUp
            ? 'Create your clinic account to upload licenses and get your booking link.'
            : 'Sign in to access your clinic dashboard or admin portal.'}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700">Email Address</label>
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                placeholder="doctor@clinic.co.ke"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700">Password</label>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-700 disabled:opacity-50"
          >
            {loading ? 'Please wait...' : isSignUp ? 'Continue to Clinic Setup' : 'Sign In'}
          </button>
        </form>

        <button
          type="button"
          onClick={() => setIsSignUp(!isSignUp)}
          className="mt-5 w-full text-center text-sm font-medium text-teal-700 hover:underline"
        >
          {isSignUp ? 'Already registered? Sign in here' : 'New practice? Create an account'}
        </button>
      </div>
    </div>
  );
}