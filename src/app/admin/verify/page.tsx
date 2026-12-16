'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ExternalLink, Check, X, FileText, ShieldAlert, Sparkles } from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';

export default function AdminVerificationPage() {
  const supabase = createBrowserSupabase();
  const router = useRouter();

  const [pendingClinics, setPendingClinics] = useState<any[]>([]);
  const [verifiedClinics, setVerifiedClinics] = useState<any[]>([]);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: isAdmin } = await supabase.rpc('is_platform_admin');
    if (!isAdmin) {
      setAuthorized(false);
      return;
    }

    setAuthorized(true);
    const [{ data: pending, error }, { data: verified }] = await Promise.all([
      supabase
        .from('clinics')
        .select('*')
        .in('verification_status', ['pending', 'under_review'])
        .order('created_at', { ascending: true }),
      supabase
        .from('clinics')
        .select('*')
        .eq('verification_status', 'verified')
        .order('is_featured', { ascending: false }),
    ]);

    if (error) setErrorMsg(error.message);
    setPendingClinics(pending || []);
    setVerifiedClinics(verified || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const viewDocument = async (path: string) => {
    setErrorMsg('');
    const res = await fetch('/api/admin/document', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not load document.');
      return;
    }
    window.open(data.url, '_blank', 'noopener,noreferrer');
  };

  const handleDecision = async (clinicId: string, action: 'approve' | 'reject') => {
    setErrorMsg('');
    const rejectionReason =
      action === 'reject' ? prompt('Enter reason for rejection (sent to clinic):') || '' : undefined;
    if (action === 'reject' && !rejectionReason) return;

    setBusyId(clinicId);
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clinicId, action, rejectionReason }),
    });

    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Failed to update status.');
    } else {
      await loadData();
    }
    setBusyId(null);
  };

  const toggleFeatured = async (clinicId: string, currentFeatured: boolean) => {
    setBusyId(clinicId);
    await fetch('/api/admin/feature', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clinicId, isFeatured: !currentFeatured }),
    });
    await loadData();
    setBusyId(null);
  };

  if (authorized === null) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="p-16 text-center text-sm text-slate-500">Checking admin access...</div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto mt-16 max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-500" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">Admin Access Required</h1>
          <p className="mt-1 text-sm text-slate-600">
            This portal is restricted to Rahisi Solutions Compliance Admins.
          </p>
          <Link
            href="/dashboard"
            className="mt-5 inline-block rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Back to Practice Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Compliance & Directory Admin</h1>
            <p className="text-sm text-slate-600">
              Verify licenses and manage Featured homepage placements.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <a href="https://kmpdc.go.ke" target="_blank" rel="noreferrer" className="rounded-lg border bg-white px-3 py-1.5 font-semibold hover:bg-slate-50">
              KMPDC Portal <ExternalLink className="inline h-3 w-3" />
            </a>
            <a href="https://cprb.ecitizen.go.ke" target="_blank" rel="noreferrer" className="rounded-lg border bg-white px-3 py-1.5 font-semibold hover:bg-slate-50">
              CPB Portal <ExternalLink className="inline h-3 w-3" />
            </a>
            <a href="https://khpoa.ecitizen.go.ke" target="_blank" rel="noreferrer" className="rounded-lg border bg-white px-3 py-1.5 font-semibold hover:bg-slate-50">
              KHPOA Portal <ExternalLink className="inline h-3 w-3" />
            </a>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {errorMsg}
          </div>
        )}

        {/* Pending Queue */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Pending License Reviews ({pendingClinics.length})</h2>
          {pendingClinics.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              All submitted practices have been reviewed!
            </div>
          ) : (
            pendingClinics.map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{c.name}</h3>
                    <p className="text-sm text-slate-600">{c.location} • {c.phone}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                        Regulator: {c.regulatory_body}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                        License No: {c.clinical_license_number}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                        Business Permit: {c.business_reg_number}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                        Expires: {c.license_expiry_date}
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => viewDocument(c.clinical_license_path)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                      >
                        <FileText className="h-3.5 w-3.5" /> View Clinical License
                      </button>
                      <button
                        type="button"
                        onClick={() => viewDocument(c.business_permit_path)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100"
                      >
                        <FileText className="h-3.5 w-3.5" /> View Business Permit
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={busyId === c.id}
                      onClick={() => handleDecision(c.id, 'approve')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" /> Approve
                    </button>
                    <button
                      disabled={busyId === c.id}
                      onClick={() => handleDecision(c.id, 'reject')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-5 py-2.5 text-sm font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                    >
                      <X className="h-4 w-4" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Verified Clinics / Featured Placements */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Verified Practices & Featured Placements ({verifiedClinics.length})
          </h2>
          <div className="grid gap-3">
            {verifiedClinics.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{c.name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-600">
                      {c.plan_tier || 'starter'}
                    </span>
                    {c.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                        <Sparkles className="h-3 w-3" /> Featured
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{c.location} • /book/{c.slug}</p>
                </div>

                <button
                  disabled={busyId === c.id}
                  onClick={() => toggleFeatured(c.id, c.is_featured)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
                    c.is_featured
                      ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {c.is_featured ? 'Remove Featured' : 'Mark Featured'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}