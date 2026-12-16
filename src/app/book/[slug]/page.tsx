'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  Phone,
  Clock,
  CheckCircle2,
  Calendar,
  Video,
  Building2,
  ShieldAlert,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  CONVENIENCE_FEE_KES,
  PaymentMethod,
  PlanTier,
  PRICING_PLANS,
  SpecialtyCategory,
} from '@/types/rahisi';
import { createBrowserSupabase } from '@/lib/supabase';

const INSURANCE_PROVIDERS = [
  'SHA (Social Health Authority)',
  'Jubilee Health',
  'AAR Insurance',
  'Britam',
  'Madison Insurance',
  'CIC Group',
];

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function toTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

function BookingPageContent() {
  const params = useParams<{ slug: string }>();
  const supabase = createBrowserSupabase();

  const [clinic, setClinic] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [practitioners, setPractitioners] = useState<any[]>([]);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [limitReached, setLimitReached] = useState(false);
  const [loading, setLoading] = useState(true);

  const [selectedService, setSelectedService] = useState<any>(null);
  const [selectedPractitioner, setSelectedPractitioner] = useState<any>(null);
  const [todayStr, setTodayStr] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<string>('');
  const [consultationMode, setConsultationMode] = useState<'in_person' | 'online'>('in_person');

  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pay_at_clinic');
  const [insuranceProvider, setInsuranceProvider] = useState(INSURANCE_PROVIDERS[0]);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [mpesaRef, setMpesaRef] = useState('');
  const [mpesaStatusMsg, setMpesaStatusMsg] = useState('');
  const [mpesaPaid, setMpesaPaid] = useState(false);

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setTodayStr(today);
    setSelectedDate(today);
  }, []);

  useEffect(() => {
    async function loadClinic() {
      if (!params?.slug) return;
      const { data: clinicData } = await supabase
        .from('clinics')
        .select('*, services(*), practitioners(*)')
        .eq('slug', params.slug)
        .single();

      if (clinicData) {
        setClinic(clinicData);

        const activeServices = (clinicData.services || []).filter((s: any) => s.is_active);
        setServices(activeServices);
        if (activeServices.length > 0) {
          setSelectedService(activeServices[0]);
          setConsultationMode(
            activeServices[0].consultation_type === 'online' ? 'online' : 'in_person'
          );
        }

        const activeDocs = (clinicData.practitioners || []).filter((p: any) => p.is_active);
        setPractitioners(activeDocs);

        // Enforce Starter monthly limit (20 bookings/month)
        const plan = PRICING_PLANS[(clinicData.plan_tier as PlanTier) || 'starter'];
        if (plan?.maxBookingsPerMonth) {
          const { data: cnt } = await supabase.rpc('get_clinic_monthly_bookings', {
            p_clinic_id: clinicData.id,
          });
          if (Number(cnt || 0) >= plan.maxBookingsPerMonth) {
            setLimitReached(true);
          }
        }
      }
      setLoading(false);
    }
    loadClinic();
  }, [params?.slug]);

  useEffect(() => {
    async function loadBookedSlots() {
      if (!clinic?.id || !selectedDate) return;
      const { data } = await supabase.rpc('get_booked_slots', {
        p_clinic_id: clinic.id,
        p_date: selectedDate,
      });
      setBookedSlots((data || []).map((row: any) => row.time_slot));
    }
    loadBookedSlots();
  }, [clinic?.id, selectedDate]);

  if (loading) {
    return <div className="p-10 text-center text-slate-500">Loading booking page...</div>;
  }

  if (!clinic) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Booking Page Unavailable</h1>
        <p className="mt-2 text-sm text-slate-600">
          This practice either does not exist or is still awaiting license verification.
        </p>
        <Link href="/" className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm text-white">
          Go to Rahisi Home
        </Link>
      </div>
    );
  }

  if (clinic.verification_status !== 'verified') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 text-center">
        <ShieldAlert className="h-12 w-12 text-amber-500" />
        <h1 className="mt-3 text-2xl font-bold text-slate-900">{clinic.name}</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          This practice is currently undergoing clinical & business license verification with Rahisi
          Solutions and cannot accept public bookings yet.
        </p>
        <Link href="/dashboard" className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">
          Go to Practice Dashboard
        </Link>
      </div>
    );
  }

  if (limitReached) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-4 text-center">
        <ShieldAlert className="h-12 w-12 text-amber-500" />
        <h1 className="mt-3 text-2xl font-bold text-slate-900">{clinic.name}</h1>
        <p className="mt-2 max-w-md text-sm text-slate-600">
          This clinic has reached its monthly online booking limit. Please contact them directly at{' '}
          <strong>{clinic.phone}</strong> (Practice owners can upgrade to Pro in their dashboard for
          unlimited bookings).
        </p>
        <Link href="/" className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white">
          Browse Other Clinics
        </Link>
      </div>
    );
  }

  const slots: { time: string; isBooked: boolean }[] = [];
  if (selectedDate && selectedService) {
    const dateObj = new Date(`${selectedDate}T00:00:00`);
    const dayOfWeek = dateObj.getDay();
    const isOpen = clinic.working_hours?.daysOpen?.includes(dayOfWeek);

    if (isOpen) {
      const start = toMinutes(clinic.working_hours.startTime);
      const end = toMinutes(clinic.working_hours.endTime);
      const bookedSet = new Set(bookedSlots);

      for (
        let t = start;
        t + selectedService.duration_minutes <= end;
        t += selectedService.duration_minutes
      ) {
        const time = toTimeString(t);
        slots.push({ time, isBooked: bookedSet.has(time) });
      }
    }
  }

  const baseMpesaAmount = clinic.require_deposit
    ? Number(clinic.deposit_amount_kes || 500)
    : Number(selectedService?.price_kes || 0);
  const totalMpesaPay = baseMpesaAmount + CONVENIENCE_FEE_KES;

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !selectedSlot) return;

    setSubmitting(true);
    setErrorMsg('');

    const referenceCode = `RHS-${Math.floor(100000 + Math.random() * 900000)}`;
    const booking = {
      id: crypto.randomUUID(),
      reference_code: referenceCode,
      clinic_id: clinic.id,
      service_id: selectedService.id,
      service_name: selectedService.name,
      practitioner_id: selectedPractitioner?.id || null,
      practitioner_name: selectedPractitioner?.full_name || null,
      price_kes: selectedService.price_kes,
      appointment_date: selectedDate,
      time_slot: selectedSlot,
      consultation_mode: consultationMode,
      patient_name: patientName.trim(),
      patient_phone: patientPhone.trim(),
      payment_method: paymentMethod,
      insurance_provider: paymentMethod === 'insurance' ? insuranceProvider : null,
      convenience_fee_kes: paymentMethod === 'mpesa' ? CONVENIENCE_FEE_KES : 0,
      notes: notes.trim(),
    };

    const { error } = await supabase.from('bookings').insert(booking);

    if (error) {
      setErrorMsg(`Could not complete booking: ${error.message}`);
      setSubmitting(false);
      return;
    }

    if (paymentMethod === 'mpesa') {
      try {
        const res = await fetch('/api/payments/booking-stk', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingId: booking.id,
            phone: patientPhone.trim(),
          }),
        });
        const stkData = await res.json();
        if (res.ok && stkData.reference) {
          setMpesaRef(stkData.reference);
          setMpesaStatusMsg(
            stkData.displayText ||
              `M-Pesa prompt for KES ${totalMpesaPay.toLocaleString()} sent to ${patientPhone}.`
          );
        } else {
          setMpesaStatusMsg(stkData.error || 'Could not trigger M-Pesa prompt—pay at clinic.');
        }
      } catch {
        setMpesaStatusMsg('Could not reach M-Pesa right now—your slot is still reserved.');
      }
    }

    setBookedSlots((prev) => [...prev, selectedSlot]);
    setConfirmedBooking(booking);
    setSubmitting(false);
  };

  const verifyMpesaPayment = async () => {
    if (!mpesaRef) return;
    const res = await fetch('/api/payments/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reference: mpesaRef }),
    });
    const data = await res.json();
    if (data.status === 'success') {
      setMpesaPaid(true);
      setMpesaStatusMsg('M-Pesa payment confirmed! Thank you.');
    } else {
      setMpesaStatusMsg(`Payment status: ${data.status}. Complete the PIN prompt and click verify again.`);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12">
        <div className="mx-auto max-w-lg rounded-2xl border bg-white p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-14 w-14 text-teal-600" />
          <h1 className="mt-4 text-2xl font-bold text-slate-900">Appointment Booked!</h1>
          <p className="mt-1 text-sm text-slate-500">
            Reference:{' '}
            <span className="font-mono font-semibold text-slate-800">
              {confirmedBooking.reference_code}
            </span>
          </p>

          {paymentMethod === 'mpesa' && (
            <div
              className={`mt-4 rounded-xl p-4 text-sm ${
                mpesaPaid ? 'bg-emerald-50 text-emerald-900' : 'bg-teal-50 text-teal-900'
              }`}
            >
              <p className="font-medium">{mpesaStatusMsg}</p>
              {mpesaRef && !mpesaPaid && (
                <button
                  onClick={verifyMpesaPayment}
                  className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  I&apos;ve Entered My PIN — Verify Payment
                </button>
              )}
            </div>
          )}

          <div className="mt-6 space-y-2 rounded-xl bg-slate-50 p-4 text-left text-sm">
            <p><span className="text-slate-500">Practice:</span> <strong>{clinic.name}</strong></p>
            <p><span className="text-slate-500">Service:</span> <strong>{confirmedBooking.service_name}</strong></p>
            {confirmedBooking.practitioner_name && (
              <p><span className="text-slate-500">Specialist:</span> <strong>{confirmedBooking.practitioner_name}</strong></p>
            )}
            <p>
              <span className="text-slate-500">Date & Time:</span>{' '}
              <strong>{confirmedBooking.appointment_date} at {confirmedBooking.time_slot}</strong>
            </p>
            <p>
              <span className="text-slate-500">Service Fee:</span>{' '}
              <strong>KES {Number(confirmedBooking.price_kes).toLocaleString()}</strong>
            </p>
          </div>

          <button
            onClick={() => {
              setConfirmedBooking(null);
              setSelectedSlot('');
              setMpesaRef('');
              setMpesaPaid(false);
            }}
            className="mt-6 w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Book Another Appointment
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <div className="border-b bg-white">
        <div className="mx-auto max-w-3xl px-4 py-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800">
              {CATEGORY_LABELS[clinic.category as SpecialtyCategory]} • Verified Practice
            </span>
            {clinic.is_featured && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                <Sparkles className="h-3 w-3" /> Featured
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{clinic.name}</h1>
          {clinic.description && <p className="mt-1 text-sm text-slate-600">{clinic.description}</p>}
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-teal-600" /> {clinic.location}
            </span>
            <span className="inline-flex items-center gap-1">
              <Phone className="h-3.5 w-3.5 text-teal-600" /> {clinic.phone}
            </span>
          </div>
        </div>
      </div>

      <form onSubmit={handleConfirmBooking} className="mx-auto mt-6 max-w-3xl space-y-6 px-4">
        {errorMsg && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMsg}</div>
        )}

        {/* 1. Select Service */}
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">1. Select Service</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {services.map((srv) => {
              const active = selectedService?.id === srv.id;
              return (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => {
                    setSelectedService(srv);
                    setSelectedSlot('');
                    setConsultationMode(
                      srv.consultation_type === 'online' ? 'online' : 'in_person'
                    );
                  }}
                  className={`rounded-xl border p-4 text-left ${
                    active
                      ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="font-semibold text-slate-900">{srv.name}</div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {srv.duration_minutes} mins
                    </span>
                    <span className="font-bold text-teal-700">
                      KES {Number(srv.price_kes).toLocaleString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Specialist Selector */}
        {practitioners.length > 0 && (
          <section className="rounded-2xl border bg-white p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-bold text-slate-900">
              <UserCheck className="h-4 w-4 text-teal-600" /> Choose Specialist (Optional)
            </h2>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setSelectedPractitioner(null)}
                className={`rounded-xl border p-3 text-left text-sm ${
                  selectedPractitioner === null
                    ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                    : 'hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-slate-900">Any Available Specialist</div>
                <div className="text-xs text-slate-500">Fastest available doctor</div>
              </button>
              {practitioners.map((doc) => {
                const active = selectedPractitioner?.id === doc.id;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => setSelectedPractitioner(doc)}
                    className={`rounded-xl border p-3 text-left text-sm ${
                      active
                        ? 'border-teal-600 bg-teal-50/50 ring-1 ring-teal-600'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-semibold text-slate-900">{doc.full_name}</div>
                    <div className="text-xs text-teal-700">{doc.title}</div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 2. Date & Time */}
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">2. Select Date & Time</h2>
          <div className="mt-3">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Calendar className="h-3.5 w-3.5" /> Appointment Date
            </label>
            <input
              type="date"
              min={todayStr}
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setSelectedSlot('');
              }}
              className="mt-1 block w-full rounded-lg border px-3 py-2 text-sm sm:w-64"
            />
          </div>

          <div className="mt-4">
            <span className="text-xs font-medium text-slate-600">Available Time Slots</span>
            {slots.length === 0 ? (
              <p className="mt-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                The clinic is closed on this day. Please pick another date.
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {slots.map(({ time, isBooked }) => (
                  <button
                    key={time}
                    type="button"
                    disabled={isBooked}
                    onClick={() => setSelectedSlot(time)}
                    className={`rounded-lg border py-2 text-sm font-medium ${
                      isBooked
                        ? 'cursor-not-allowed bg-slate-100 text-slate-400 line-through'
                        : selectedSlot === time
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'hover:border-teal-600 hover:text-teal-700'
                    }`}
                  >
                    {time}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 3. Details & Payment */}
        <section className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="font-bold text-slate-900">3. Your Details & Payment</h2>

          {selectedService?.consultation_type === 'both' && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConsultationMode('in_person')}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium ${
                  consultationMode === 'in_person'
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : ''
                }`}
              >
                <Building2 className="h-4 w-4" /> In-Person Visit
              </button>
              <button
                type="button"
                onClick={() => setConsultationMode('online')}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium ${
                  consultationMode === 'online'
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : ''
                }`}
              >
                <Video className="h-4 w-4" /> Online Video Call
              </button>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Full Name</label>
              <input
                type="text"
                required
                placeholder="Jane Doe"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Phone Number (M-Pesa / SMS)
              </label>
              <input
                type="tel"
                required
                placeholder="0712 345 678"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Payment Option</label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {[
                { id: 'pay_at_clinic', label: 'Pay at Clinic' },
                { id: 'mpesa', label: 'M-Pesa STK Push' },
                { id: 'insurance', label: 'Medical Insurance' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPaymentMethod(opt.id as PaymentMethod)}
                  className={`rounded-lg border py-2.5 text-sm font-medium ${
                    paymentMethod === opt.id
                      ? 'border-teal-600 bg-teal-50 text-teal-800'
                      : 'text-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'mpesa' && (
              <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3 text-xs text-teal-900">
                {clinic.require_deposit ? (
                  <>
                    <strong>Booking Deposit:</strong> KES {baseMpesaAmount.toLocaleString()} + KES{' '}
                    {CONVENIENCE_FEE_KES} service fee ={' '}
                    <strong>KES {totalMpesaPay.toLocaleString()}</strong> due now via M-Pesa.
                  </>
                ) : (
                  <>
                    <strong>Total Due via M-Pesa:</strong> KES {baseMpesaAmount.toLocaleString()} + KES{' '}
                    {CONVENIENCE_FEE_KES} platform fee ={' '}
                    <strong>KES {totalMpesaPay.toLocaleString()}</strong>.
                  </>
                )}
              </div>
            )}

            {paymentMethod === 'insurance' && (
              <select
                value={insuranceProvider}
                onChange={(e) => setInsuranceProvider(e.target.value)}
                className="mt-3 w-full rounded-lg border bg-white px-3 py-2 text-sm"
              >
                {INSURANCE_PROVIDERS.map((ins) => (
                  <option key={ins} value={ins}>{ins}</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Notes (Optional)</label>
            <textarea
              rows={2}
              placeholder="Briefly describe symptoms or reason for visit..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !selectedSlot || !patientName.trim() || !patientPhone.trim()}
            className="w-full rounded-xl bg-teal-600 py-3.5 text-base font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting
              ? 'Booking Appointment...'
              : paymentMethod === 'mpesa'
              ? `Confirm & Pay KES ${totalMpesaPay.toLocaleString()} via M-Pesa`
              : 'Confirm Appointment'}
          </button>
        </section>
      </form>
    </div>
  );
}

export default function PublicBookingPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading booking page...</div>}>
      <BookingPageContent />
    </Suspense>
  );
}