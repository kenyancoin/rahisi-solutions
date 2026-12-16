'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { QRCodeCanvas } from 'qrcode.react';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  Copy,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Share2,
  Calendar,
  Banknote,
  Users,
  Plus,
  Trash2,
  QrCode,
  Download,
  Printer,
  Settings,
  PauseCircle,
  PlayCircle,
  Save,
  UserCheck,
  CreditCard,
  Sparkles,
  MessageSquare,
} from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';
import {
  CATEGORY_LABELS,
  ConsultationType,
  PlanTier,
  PRICING_PLANS,
  SpecialtyCategory,
} from '@/types/rahisi';

const DAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
];

export default function ClinicDashboardPage() {
  const supabase = createBrowserSupabase();
  const router = useRouter();

  const [clinic, setClinic] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [practitioners, setPractitioners] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [monthlyCount, setMonthlyCount] = useState<number>(0);

  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const [activeTab, setActiveTab] = useState<
    'appointments' | 'services' | 'doctors' | 'settings' | 'billing'
  >('appointments');
  const [filterStatus, setFilterStatus] = useState<'all' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [statusBanner, setStatusBanner] = useState('');

  // New Service Form
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvDuration, setNewSrvDuration] = useState(30);
  const [newSrvPrice, setNewSrvPrice] = useState(2500);
  const [newSrvMode, setNewSrvMode] = useState<ConsultationType>('in_person');

  // New Doctor / Practitioner Form
  const [newDocName, setNewDocName] = useState('');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocBio, setNewDocBio] = useState('');

  // Clinic Hours & Deposit Settings Form
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [daysOpen, setDaysOpen] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('17:00');
  const [requireDeposit, setRequireDeposit] = useState(false);
  const [depositAmount, setDepositAmount] = useState(500);
  const [savingSettings, setSavingSettings] = useState(false);

  // Billing Upgrade State
  const [upgradePhone, setUpgradePhone] = useState('');
  const [upgradingTier, setUpgradingTier] = useState<PlanTier | null>(null);
  const [pendingSubRef, setPendingSubRef] = useState('');
  const [billingMsg, setBillingMsg] = useState('');

  const loadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push('/login');
      return;
    }

    const { data: clinicData } = await supabase
      .from('clinics')
      .select('*')
      .eq('owner_id', user.id)
      .maybeSingle();

    if (!clinicData) {
      router.push('/onboarding');
      return;
    }

    setClinic(clinicData);
    setPhone(clinicData.phone || '');
    setUpgradePhone(clinicData.phone || '');
    setLocation(clinicData.location || '');
    setDescription(clinicData.description || '');
    setDaysOpen(clinicData.working_hours?.daysOpen || [1, 2, 3, 4, 5]);
    setStartTime(clinicData.working_hours?.startTime || '08:30');
    setEndTime(clinicData.working_hours?.endTime || '17:00');
    setRequireDeposit(!!clinicData.require_deposit);
    setDepositAmount(Number(clinicData.deposit_amount_kes || 500));

    const [{ data: bookingData }, { data: serviceData }, { data: docData }, { data: monthCnt }] =
      await Promise.all([
        supabase
          .from('bookings')
          .select('*')
          .eq('clinic_id', clinicData.id)
          .order('appointment_date', { ascending: true }),
        supabase
          .from('services')
          .select('*')
          .eq('clinic_id', clinicData.id)
          .order('name', { ascending: true }),
        supabase
          .from('practitioners')
          .select('*')
          .eq('clinic_id', clinicData.id)
          .order('created_at', { ascending: true }),
        supabase.rpc('get_clinic_monthly_bookings', { p_clinic_id: clinicData.id }),
      ]);

    setBookings(bookingData || []);
    setServices(serviceData || []);
    setPractitioners(docData || []);
    setMonthlyCount(Number(monthCnt || 0));
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const flashBanner = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(''), 3500);
  };

  const updateBookingStatus = async (id: string, status: 'completed' | 'cancelled') => {
    await supabase.from('bookings').update({ status }).eq('id', id);
    loadData();
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrvName.trim() || !clinic) return;

    const { error } = await supabase.from('services').insert({
      clinic_id: clinic.id,
      name: newSrvName.trim(),
      duration_minutes: newSrvDuration,
      price_kes: newSrvPrice,
      consultation_type: newSrvMode,
      is_active: true,
    });

    if (error) {
      alert(error.message);
      return;
    }

    setNewSrvName('');
    flashBanner('New service added to your booking page!');
    loadData();
  };

  const toggleServiceActive = async (srvId: string, currentActive: boolean) => {
    await supabase.from('services').update({ is_active: !currentActive }).eq('id', srvId);
    flashBanner(!currentActive ? 'Service activated.' : 'Service paused (hidden from new bookings).');
    loadData();
  };

  const deleteService = async (srvId: string) => {
    const { error } = await supabase.from('services').delete().eq('id', srvId);
    if (error) {
      alert('This service already has patient bookings, so it cannot be deleted. Click "Pause" instead.');
      return;
    }
    flashBanner('Service removed.');
    loadData();
  };

  const currentPlanKey = (clinic?.plan_tier as PlanTier) || 'starter';
  const currentPlan = PRICING_PLANS[currentPlanKey] || PRICING_PLANS.starter;

  const handleAddPractitioner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim() || !newDocTitle.trim() || !clinic) return;

    if (practitioners.length >= currentPlan.maxPractitioners) {
      alert(
        `Your ${currentPlan.name} plan allows up to ${currentPlan.maxPractitioners} practitioner(s). Upgrade in the Plan & Billing tab to add more specialists!`
      );
      setActiveTab('billing');
      return;
    }

    const { error } = await supabase.from('practitioners').insert({
      clinic_id: clinic.id,
      full_name: newDocName.trim(),
      title: newDocTitle.trim(),
      bio: newDocBio.trim(),
      is_active: true,
    });

    if (error) {
      alert(error.message);
      return;
    }

    setNewDocName('');
    setNewDocTitle('');
    setNewDocBio('');
    flashBanner('Practitioner added!');
    loadData();
  };

  const togglePractitionerActive = async (docId: string, currentActive: boolean) => {
    await supabase.from('practitioners').update({ is_active: !currentActive }).eq('id', docId);
    loadData();
  };

  const deletePractitioner = async (docId: string) => {
    await supabase.from('practitioners').delete().eq('id', docId);
    flashBanner('Practitioner removed.');
    loadData();
  };

  const toggleDay = (dayId: number) => {
    setDaysOpen((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);

    const canDeposit = currentPlan.allowMpesaDeposits;
    const { error } = await supabase
      .from('clinics')
      .update({
        phone: phone.trim(),
        location: location.trim(),
        description: description.trim(),
        working_hours: { daysOpen, startTime, endTime },
        require_deposit: canDeposit ? requireDeposit : false,
        deposit_amount_kes: depositAmount,
      })
      .eq('id', clinic.id);

    setSavingSettings(false);
    if (error) {
      alert(error.message);
      return;
    }
    flashBanner('Clinic hours & settings saved!');
    loadData();
  };

  const handleSubscribe = async (planTier: PlanTier) => {
    if (!upgradePhone.trim()) {
      alert('Enter your M-Pesa phone number first.');
      return;
    }
    setUpgradingTier(planTier);
    setBillingMsg('');
    setPendingSubRef('');

    const res = await fetch('/api/payments/subscribe-stk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ planTier, phone: upgradePhone.trim() }),
    });

    const data = await res.json();
    setUpgradingTier(null);

    if (!res.ok) {
      setBillingMsg(`Error: ${data.error}`);
      return;
    }

    setPendingSubRef(data.reference);
    setBillingMsg(
      data.displayText ||
        `M-Pesa prompt sent to ${upgradePhone}! Enter your PIN, then click "Verify Payment".`
    );
  };

  const checkUpgradePayment = async () => {
    if (!pendingSubRef) return;
    const res = await fetch('/api/payments/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: pendingSubRef }),
    });
    const data = await res.json();
    if (data.status === 'success') {
      setPendingSubRef('');
      setBillingMsg('');
      flashBanner('Payment confirmed! Your practice plan has been upgraded.');
      loadData();
    } else {
      setBillingMsg(
        `Current payment status: ${data.status}. Complete the M-Pesa prompt on your phone and click Verify again.`
      );
    }
  };

  const downloadQRCode = () => {
    const canvas = document.getElementById('clinic-qr-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${clinic.slug}-rahisi-qr.png`;
    link.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="p-16 text-center text-sm text-slate-500">Loading your permanent dashboard...</div>
      </div>
    );
  }

  const bookingUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/book/${clinic.slug}` : '';

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const totalRevenue = bookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + Number(b.price_kes || 0), 0);

  const visibleBookings =
    filterStatus === 'all' ? bookings : bookings.filter((b) => b.status === filterStatus);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="print:hidden">
        <Navbar />
      </div>

      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        {/* Top Clinic Header */}
        <div className="print:hidden flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 to-teal-950 p-6 text-white shadow-md sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded-full bg-teal-500/20 px-3 py-0.5 text-xs font-semibold text-teal-300">
                {CATEGORY_LABELS[clinic.category as SpecialtyCategory]}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                <Sparkles className="h-3 w-3" /> {currentPlan.name} Plan
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold">{clinic.name}</h1>
            <p className="mt-0.5 text-sm text-slate-300">
              {clinic.location} • {clinic.phone}
            </p>
          </div>

          {clinic.verification_status === 'verified' && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(bookingUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-teal-400"
              >
                <Copy className="h-4 w-4" />
                {copied ? 'Link Copied!' : 'Copy Booking Link'}
              </button>
              <Link
                href={`/book/${clinic.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
              >
                Preview <ExternalLink className="h-4 w-4" />
              </Link>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Book your appointment at ${clinic.name} online: ${bookingUrl}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
              >
                <Share2 className="h-4 w-4 text-teal-400" /> WhatsApp
              </a>
            </div>
          )}
        </div>

        {/* Verification Status Alert */}
        <div className="print:hidden">
          {clinic.verification_status === 'verified' ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200 bg-teal-50 px-5 py-3.5 text-sm text-teal-900">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600" />
                <span>
                  <strong>Verified Practice ({clinic.regulatory_body}: {clinic.clinical_license_number})</strong> — Link:{' '}
                  <span className="font-mono font-semibold underline">/book/{clinic.slug}</span>
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5 text-teal-700" /> SMS Credits: {clinic.sms_credits ?? 10}
                </span>
                {currentPlan.maxBookingsPerMonth && (
                  <span>
                    This Month: {monthlyCount} / {currentPlan.maxBookingsPerMonth} bookings
                  </span>
                )}
              </div>
            </div>
          ) : clinic.verification_status === 'rejected' ? (
            <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5">
              <AlertTriangle className="h-6 w-6 shrink-0 text-red-600" />
              <div>
                <h2 className="font-bold text-red-950">Verification Rejected</h2>
                <p className="text-sm text-red-800">Reason: {clinic.rejection_reason}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <Clock className="h-6 w-6 shrink-0 text-amber-600" />
              <div>
                <h2 className="font-bold text-amber-950">License Verification In Progress</h2>
                <p className="text-sm text-amber-800">
                  We are verifying your {clinic.regulatory_body} license ({clinic.clinical_license_number}) and business permit. Your booking link activates automatically once approved.
                </p>
              </div>
            </div>
          )}
        </div>

        {statusBanner && (
          <div className="print:hidden rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            {statusBanner}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="print:hidden flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          {[
            { id: 'appointments', label: `Appointments (${bookings.length})`, icon: Calendar },
            { id: 'services', label: `Services (${services.length})`, icon: Settings },
            { id: 'doctors', label: `Doctors / Staff (${practitioners.length})`, icon: UserCheck },
            { id: 'settings', label: 'Hours, Deposits & QR', icon: QrCode },
            { id: 'billing', label: 'Plan & Billing', icon: CreditCard },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <tab.icon className="h-4 w-4" /> {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: APPOINTMENTS */}
        {activeTab === 'appointments' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  Total Bookings <Users className="h-4 w-4 text-teal-600" />
                </div>
                <div className="mt-2 text-3xl font-extrabold text-slate-900">{bookings.length}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  Upcoming <Calendar className="h-4 w-4 text-sky-600" />
                </div>
                <div className="mt-2 text-3xl font-extrabold text-slate-900">{confirmedCount}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  Completed <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="mt-2 text-3xl font-extrabold text-slate-900">{completedCount}</div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  Est. Value <Banknote className="h-4 w-4 text-teal-600" />
                </div>
                <div className="mt-2 text-3xl font-extrabold text-teal-700">
                  KES {totalRevenue.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <h3 className="text-lg font-bold text-slate-900">Patient Appointments</h3>
                <div className="flex gap-1.5">
                  {(['all', 'confirmed', 'completed', 'cancelled'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setFilterStatus(tab)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                        filterStatus === tab
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {visibleBookings.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No appointments found under &ldquo;{filterStatus}&rdquo;.
                </p>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b text-xs uppercase text-slate-500">
                      <tr>
                        <th className="py-3">Ref</th>
                        <th>Patient</th>
                        <th>Service / Doctor</th>
                        <th>Date & Time</th>
                        <th>Payment</th>
                        <th>Status</th>
                        <th className="text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleBookings.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50/80">
                          <td className="py-3.5 font-mono text-xs font-semibold text-slate-700">
                            {b.reference_code}
                          </td>
                          <td>
                            <div className="font-semibold text-slate-900">{b.patient_name}</div>
                            <div className="text-xs text-slate-500">{b.patient_phone}</div>
                          </td>
                          <td>
                            <div className="font-medium text-slate-800">{b.service_name}</div>
                            <div className="text-xs text-slate-500">
                              KES {Number(b.price_kes).toLocaleString()}
                              {b.practitioner_name ? ` • ${b.practitioner_name}` : ''}
                            </div>
                          </td>
                          <td>
                            <div className="font-medium">{b.appointment_date}</div>
                            <div className="text-xs font-semibold text-teal-700">{b.time_slot}</div>
                          </td>
                          <td>
                            <span className="capitalize text-slate-700">
                              {b.payment_method.replace(/_/g, ' ')}
                            </span>
                            <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                              {b.payment_status}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                b.status === 'completed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : b.status === 'cancelled'
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-sky-100 text-sky-800'
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                          <td className="space-x-2 text-right">
                            {b.status === 'confirmed' && (
                              <>
                                <button
                                  onClick={() => updateBookingStatus(b.id, 'completed')}
                                  title="Mark Completed"
                                  className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                                >
                                  <CheckCircle2 className="inline h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => updateBookingStatus(b.id, 'cancelled')}
                                  title="Cancel"
                                  className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                                >
                                  <XCircle className="inline h-4 w-4" />
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: SERVICES & PRICING */}
        {activeTab === 'services' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleAddService}
              className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <Plus className="h-5 w-5 text-teal-600" /> Add New Service
              </h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Service Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Follow-up Consultation"
                  value={newSrvName}
                  onChange={(e) => setNewSrvName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Duration (min)</label>
                  <input
                    type="number"
                    min={10}
                    step={5}
                    value={newSrvDuration}
                    onChange={(e) => setNewSrvDuration(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Fee (KES)</label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={newSrvPrice}
                    onChange={(e) => setNewSrvPrice(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Consultation Mode</label>
                <select
                  value={newSrvMode}
                  onChange={(e) => setNewSrvMode(e.target.value as ConsultationType)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="in_person">In-Person Only</option>
                  <option value="online">Online / Video Only</option>
                  <option value="both">Both In-Person & Online</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                Add Service
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h3 className="text-lg font-bold text-slate-900">Your Active & Paused Services</h3>
              <p className="text-xs text-slate-500">
                Changes reflect immediately on your public booking page.
              </p>

              <div className="mt-4 space-y-3">
                {services.map((srv) => (
                  <div
                    key={srv.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                      srv.is_active ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-75'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{srv.name}</span>
                        {!srv.is_active && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            Paused
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {srv.duration_minutes} mins • KES {Number(srv.price_kes).toLocaleString()} •{' '}
                        <span className="capitalize">{srv.consultation_type.replace('_', '-')}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleServiceActive(srv.id, srv.is_active)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {srv.is_active ? (
                          <>
                            <PauseCircle className="h-3.5 w-3.5 text-amber-600" /> Pause
                          </>
                        ) : (
                          <>
                            <PlayCircle className="h-3.5 w-3.5 text-emerald-600" /> Activate
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => deleteService(srv.id)}
                        title="Delete Service"
                        className="rounded-lg border border-red-100 p-1.5 text-red-500 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DOCTORS / PRACTITIONERS */}
        {activeTab === 'doctors' && (
          <div className="grid gap-6 lg:grid-cols-3">
            <form
              onSubmit={handleAddPractitioner}
              className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <Plus className="h-5 w-5 text-teal-600" /> Add Doctor / Specialist
                </h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                  {practitioners.length}/{currentPlan.maxPractitioners}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Brian Otieno"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Title / Role</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dental Surgeon / Optometrist"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Short Bio (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="10+ years experience..."
                  value={newDocBio}
                  onChange={(e) => setNewDocBio(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
              >
                Add Practitioner
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <h3 className="text-lg font-bold text-slate-900">Your Practice Specialists</h3>
              <p className="text-xs text-slate-500">
                When you add doctors here, patients can pick which specialist they want when booking.
              </p>

              {practitioners.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500">
                  No practitioners added yet. Add yourself or your clinic doctors on the left!
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {practitioners.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{doc.full_name}</span>
                          {!doc.is_active && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              Away
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-medium text-teal-700">{doc.title}</p>
                        {doc.bio && <p className="mt-1 text-xs text-slate-500">{doc.bio}</p>}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => togglePractitionerActive(doc.id, doc.is_active)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {doc.is_active ? 'Set Away' : 'Set Available'}
                        </button>
                        <button
                          onClick={() => deletePractitioner(doc.id)}
                          className="rounded-lg border border-red-100 p-1.5 text-red-500 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: HOURS, DEPOSITS & PRINTABLE QR CODE */}
        {activeTab === 'settings' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveSettings}
              className="print:hidden space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="text-lg font-bold text-slate-900">Edit Practice Hours & Deposits</h3>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Location / Building</label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Short Bio</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Days Open</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DAYS.map((day) => {
                    const active = daysOpen.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => toggleDay(day.id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                          active
                            ? 'bg-teal-600 text-white'
                            : 'border border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Opening Time</label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Closing Time</label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* M-Pesa No-Show Deposit Option */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">Require M-Pesa Booking Deposit</h4>
                    <p className="text-xs text-slate-500">
                      Collect a deposit when patients choose M-Pesa to stop no-shows.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!currentPlan.allowMpesaDeposits}
                    checked={requireDeposit}
                    onChange={(e) => setRequireDeposit(e.target.checked)}
                    className="h-5 w-5 accent-teal-600"
                  />
                </div>

                {!currentPlan.allowMpesaDeposits ? (
                  <p className="mt-2 text-xs font-semibold text-amber-700">
                    Available on Pro Practice & Polyclinic plans.{' '}
                    <button
                      type="button"
                      onClick={() => setActiveTab('billing')}
                      className="underline"
                    >
                      Upgrade now
                    </button>
                  </p>
                ) : (
                  requireDeposit && (
                    <div className="mt-3">
                      <label className="block text-xs font-semibold text-slate-700">
                        Deposit Amount (KES)
                      </label>
                      <input
                        type="number"
                        min={100}
                        step={50}
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(Number(e.target.value))}
                        className="mt-1 w-40 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>
                  )
                )}
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {savingSettings ? 'Saving Changes...' : 'Save Hours & Details'}
              </button>
            </form>

            {/* Printable Desk QR Code Poster */}
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm print:border-2 print:border-slate-900">
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800">
                Scan to Book Online
              </span>
              <h3 className="mt-3 text-xl font-extrabold text-slate-900">{clinic.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{clinic.location}</p>

              <div className="mt-5 rounded-2xl border-2 border-slate-100 bg-white p-4 shadow-sm">
                <QRCodeCanvas
                  id="clinic-qr-canvas"
                  value={bookingUrl}
                  size={210}
                  marginSize={3}
                  bgColor="#ffffff"
                  fgColor="#0f172a"
                  level="M"
                />
              </div>

              <p className="mt-3 break-all font-mono text-xs font-semibold text-teal-700">
                {bookingUrl}
              </p>

              <div className="print:hidden mt-6 flex w-full flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={downloadQRCode}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-teal-700"
                >
                  <Download className="h-4 w-4" /> Download PNG
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" /> Print Desk Poster
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: PLAN & BILLING */}
        {activeTab === 'billing' && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Current Plan: <span className="text-teal-700">{currentPlan.name}</span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    SMS Credits Remaining: <strong>{clinic.sms_credits ?? 10}</strong>
                    {clinic.plan_expires_at &&
                      ` • Renews: ${new Date(clinic.plan_expires_at).toLocaleDateString()}`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-slate-600">M-Pesa Billing Phone:</label>
                  <input
                    type="tel"
                    placeholder="0712 345 678"
                    value={upgradePhone}
                    onChange={(e) => setUpgradePhone(e.target.value)}
                    className="w-44 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {billingMsg && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
                  <span>{billingMsg}</span>
                  {pendingSubRef && (
                    <button
                      onClick={checkUpgradePayment}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      I&apos;ve Paid — Verify Now
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {(['starter', 'pro', 'polyclinic'] as PlanTier[]).map((tierKey) => {
                const plan = PRICING_PLANS[tierKey];
                const isCurrent = currentPlanKey === tierKey;
                return (
                  <div
                    key={tierKey}
                    className={`flex flex-col justify-between rounded-2xl border p-6 shadow-sm ${
                      tierKey === 'pro'
                        ? 'border-teal-500 bg-white ring-2 ring-teal-500/20'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h4 className="text-lg font-extrabold text-slate-900">{plan.name}</h4>
                        {tierKey === 'pro' && (
                          <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[11px] font-bold text-teal-800">
                            Most Popular
                          </span>
                        )}
                      </div>
                      <div className="mt-3 text-3xl font-black text-slate-900">
                        {plan.priceKes === 0 ? 'Free' : `KES ${plan.priceKes.toLocaleString()}`}
                        {plan.priceKes > 0 && (
                          <span className="text-sm font-medium text-slate-500"> / month</span>
                        )}
                      </div>

                      <ul className="mt-5 space-y-2.5 text-sm text-slate-600">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-4">
                      {isCurrent ? (
                        <div className="w-full rounded-xl bg-slate-100 py-2.5 text-center text-sm font-bold text-slate-600">
                          Current Plan
                        </div>
                      ) : plan.priceKes === 0 ? (
                        <div className="w-full py-2.5 text-center text-xs text-slate-400">
                          Base Free Tier
                        </div>
                      ) : (
                        <button
                          disabled={upgradingTier === tierKey}
                          onClick={() => handleSubscribe(tierKey)}
                          className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50"
                        >
                          {upgradingTier === tierKey
                            ? 'Sending M-Pesa Prompt...'
                            : `Upgrade via M-Pesa (KES ${plan.priceKes.toLocaleString()})`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}