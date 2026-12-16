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
} from 'lucide-react';
import { createBrowserSupabase } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';
import { CATEGORY_LABELS, ConsultationType, SpecialtyCategory } from '@/types/rahisi';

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
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  const [activeTab, setActiveTab] = useState<'appointments' | 'services' | 'settings'>('appointments');
  const [filterStatus, setFilterStatus] = useState<'all' | 'confirmed' | 'completed' | 'cancelled'>('all');
  const [statusBanner, setStatusBanner] = useState('');

  // New Service Form
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvDuration, setNewSrvDuration] = useState(30);
  const [newSrvPrice, setNewSrvPrice] = useState(2500);
  const [newSrvMode, setNewSrvMode] = useState<ConsultationType>('in_person');

  // Clinic Hours & Details Form
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [daysOpen, setDaysOpen] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('17:00');
  const [savingSettings, setSavingSettings] = useState(false);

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
    setLocation(clinicData.location || '');
    setDescription(clinicData.description || '');
    setDaysOpen(clinicData.working_hours?.daysOpen || [1, 2, 3, 4, 5]);
    setStartTime(clinicData.working_hours?.startTime || '08:30');
    setEndTime(clinicData.working_hours?.endTime || '17:00');

    const [{ data: bookingData }, { data: serviceData }] = await Promise.all([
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
    ]);

    setBookings(bookingData || []);
    setServices(serviceData || []);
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
      alert('This service already has patient bookings, so it cannot be deleted. Click "Pause" instead to hide it from new patients.');
      return;
    }
    flashBanner('Service removed.');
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
    const { error } = await supabase
      .from('clinics')
      .update({
        phone: phone.trim(),
        location: location.trim(),
        description: description.trim(),
        working_hours: { daysOpen, startTime, endTime },
      })
      .eq('id', clinic.id);

    setSavingSettings(false);
    if (error) {
      alert(error.message);
      return;
    }
    flashBanner('Clinic hours & contact details saved!');
    loadData();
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
            <span className="inline-block rounded-full bg-teal-500/20 px-3 py-0.5 text-xs font-semibold text-teal-300">
              {CATEGORY_LABELS[clinic.category as SpecialtyCategory]}
            </span>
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
            <div className="flex items-center gap-3 rounded-2xl border border-teal-200 bg-teal-50 px-5 py-3.5 text-sm text-teal-900">
              <ShieldCheck className="h-5 w-5 shrink-0 text-teal-600" />
              <span>
                <strong>Verified Practice ({clinic.regulatory_body}: {clinic.clinical_license_number})</strong> — Your booking link{' '}
                <span className="font-mono font-semibold underline">/book/{clinic.slug}</span> is live.
              </span>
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
          <button
            onClick={() => setActiveTab('appointments')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
              activeTab === 'appointments'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Calendar className="h-4 w-4" /> Appointments ({bookings.length})
          </button>
          <button
            onClick={() => setActiveTab('services')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
              activeTab === 'services'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Settings className="h-4 w-4" /> Services & Pricing ({services.length})
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold ${
              activeTab === 'settings'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            <QrCode className="h-4 w-4" /> Hours & QR Code
          </button>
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
                        <th>Service</th>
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
            {/* Add New Service */}
            <form
              onSubmit={handleAddService}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 h-fit"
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

            {/* Existing Services List */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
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

        {/* TAB 3: CLINIC HOURS & PRINTABLE QR CODE */}
        {activeTab === 'settings' && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Edit Working Hours & Details */}
            <form
              onSubmit={handleSaveSettings}
              className="print:hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
            >
              <h3 className="text-lg font-bold text-slate-900">Edit Practice Hours & Contact</h3>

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

              <p className="mt-3 font-mono text-xs font-semibold text-teal-700 break-all">
                {bookingUrl}
              </p>

              {clinic.verification_status !== 'verified' && (
                <p className="mt-2 text-xs text-amber-700">
                  (Your QR code is ready to print and will accept bookings as soon as verification is approved.)
                </p>
              )}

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
      </div>
    </div>
  );
}