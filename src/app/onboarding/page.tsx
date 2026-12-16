'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Clock, Plus, Trash2, ArrowRight } from 'lucide-react';
import {
  ConsultationType,
  ServiceItem,
  SpecialtyCategory,
  CATEGORY_LABELS,
} from '@/types/rahisi';
import { DEFAULT_SERVICES_BY_CATEGORY, slugify } from '@/lib/storage';
import { createBrowserSupabase } from '@/lib/supabase';
import { LicenseUploadSection } from '@/components/LicenseUploadSection';
import { Navbar } from '@/components/Navbar';

const DAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
];

export default function OnboardingPage() {
  const supabase = createBrowserSupabase();
  const router = useRouter();

  const [userId, setUserId] = useState<string | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Step 1: Practice Details
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<SpecialtyCategory>('physician');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  // Step 2A: Services & Working Hours
  const [services, setServices] = useState<ServiceItem[]>(
    DEFAULT_SERVICES_BY_CATEGORY.physician.map((s, idx) => ({ ...s, id: `s-${idx}` }))
  );
  const [daysOpen, setDaysOpen] = useState<number[]>([1, 2, 3, 4, 5]);
  const [startTime, setStartTime] = useState('08:30');
  const [endTime, setEndTime] = useState('17:00');

  // Step 2B: Clinical & Business License State
  const [licenseForm, setLicenseForm] = useState({
    regulatoryBody: 'KMPDC',
    clinicalLicenseNumber: '',
    businessRegNumber: '',
    licenseExpiryDate: '',
    clinicalLicenseFile: null as File | null,
    businessPermitFile: null as File | null,
  });

  useEffect(() => {
    async function checkSession() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data: isAdmin } = await supabase.rpc('is_platform_admin');
      if (isAdmin) {
        router.push('/admin/verify');
        return;
      }

      const { data: existingClinic } = await supabase
        .from('clinics')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();

      if (existingClinic) {
        router.push('/dashboard');
        return;
      }

      setUserId(user.id);
    }
    checkSession();
  }, []);

  const handleNameChange = (val: string) => {
    setName(val);
    setSlug(slugify(val));
  };

  const handleCategoryChange = (newCat: SpecialtyCategory) => {
    setCategory(newCat);
    setServices(
      DEFAULT_SERVICES_BY_CATEGORY[newCat].map((s, idx) => ({ ...s, id: `s-${Date.now()}-${idx}` }))
    );
    setLicenseForm((prev) => ({
      ...prev,
      regulatoryBody: newCat === 'mental_health' ? 'CPB' : 'KMPDC',
    }));
  };

  const toggleDay = (dayId: number) => {
    setDaysOpen((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    );
  };

  const addService = () => {
    setServices((prev) => [
      ...prev,
      { id: `s-${Date.now()}`, name: '', durationMinutes: 30, priceKes: 2000, consultationType: 'in_person' },
    ]);
  };

  const updateService = (id: string, field: keyof ServiceItem, value: string | number) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const removeService = (id: string) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!userId) return setErrorMsg('Please sign in first.');
    if (!licenseForm.clinicalLicenseFile || !licenseForm.businessPermitFile) {
      return setErrorMsg('Please upload both your clinical operating license and business permit.');
    }

    setSubmitting(true);

    try {
      const cleanClinicalName = licenseForm.clinicalLicenseFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const cleanPermitName = licenseForm.businessPermitFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');

      const clinicalPath = `${userId}/${Date.now()}-clinical-${cleanClinicalName}`;
      const permitPath = `${userId}/${Date.now()}-permit-${cleanPermitName}`;

      const { error: err1 } = await supabase.storage
        .from('clinic-licenses')
        .upload(clinicalPath, licenseForm.clinicalLicenseFile);
      if (err1) throw new Error(`Clinical license upload failed: ${err1.message}`);

      const { error: err2 } = await supabase.storage
        .from('clinic-licenses')
        .upload(permitPath, licenseForm.businessPermitFile);
      if (err2) throw new Error(`Business permit upload failed: ${err2.message}`);

      const { data: createdClinic, error: clinicErr } = await supabase
        .from('clinics')
        .insert({
          owner_id: userId,
          name: name.trim(),
          slug: slug.trim(),
          category,
          phone: phone.trim(),
          location: location.trim(),
          description: description.trim(),
          working_hours: { daysOpen, startTime, endTime },
          regulatory_body: licenseForm.regulatoryBody,
          clinical_license_number: licenseForm.clinicalLicenseNumber.trim(),
          business_reg_number: licenseForm.businessRegNumber.trim(),
          license_expiry_date: licenseForm.licenseExpiryDate,
          clinical_license_path: clinicalPath,
          business_permit_path: permitPath,
          verification_status: 'pending',
        })
        .select()
        .single();

      if (clinicErr) throw new Error(clinicErr.message);

      const validServices = services
        .filter((s) => s.name.trim().length > 0)
        .map((s) => ({
          clinic_id: createdClinic.id,
          name: s.name.trim(),
          duration_minutes: s.durationMinutes,
          price_kes: s.priceKes,
          consultation_type: s.consultationType,
        }));

      const { error: srvErr } = await supabase.from('services').insert(validServices);
      if (srvErr) throw new Error(srvErr.message);

      setStep(3);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong during submission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Practice Onboarding</h1>
              <p className="text-sm text-slate-500">Step {step} of 3</p>
            </div>
            <div className="flex gap-2">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className={`h-2.5 w-8 rounded-full ${step >= n ? 'bg-teal-600' : 'bg-slate-200'}`}
                />
              ))}
            </div>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {/* STEP 1 */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700">Practice / Clinic Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amani Dental & Implant Centre"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Your Booking Link</label>
                <div className="mt-1 flex items-center rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm">
                  <span className="text-slate-500">rahisi.co.ke/book/</span>
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    className="ml-1 w-full bg-transparent font-semibold text-teal-700 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Medical Specialty</label>
                <select
                  value={category}
                  onChange={(e) => handleCategoryChange(e.target.value as SpecialtyCategory)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                >
                  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Phone / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    placeholder="0712 345 678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700">Location / Building</label>
                  <input
                    type="text"
                    required
                    placeholder="Upper Hill, Nairobi"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700">Short Bio / Description</label>
                <textarea
                  rows={2}
                  placeholder="Tell patients about your practice..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="button"
                disabled={!name.trim() || !slug.trim() || !phone.trim() || !location.trim()}
                onClick={() => setStep(2)}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3 font-bold text-white hover:bg-teal-700 disabled:opacity-50"
              >
                Next: Services & Licenses <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <form onSubmit={handlePublish} className="space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Services Offered</h2>
                  <button
                    type="button"
                    onClick={addService}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-teal-600"
                  >
                    <Plus className="h-4 w-4" /> Add Service
                  </button>
                </div>

                <div className="mt-3 space-y-3">
                  {services.map((srv) => (
                    <div key={srv.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Service name"
                          value={srv.name}
                          onChange={(e) => updateService(srv.id, 'name', e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                        {services.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeService(srv.id)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        <div>
                          <label className="text-xs text-slate-500">Duration (min)</label>
                          <input
                            type="number"
                            min={10}
                            step={5}
                            value={srv.durationMinutes}
                            onChange={(e) => updateService(srv.id, 'durationMinutes', Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500">Price (KES)</label>
                          <input
                            type="number"
                            min={0}
                            step={100}
                            value={srv.priceKes}
                            onChange={(e) => updateService(srv.id, 'priceKes', Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
                          />
                        </div>
                        <div>
                          <label className="text-xs text-slate-500">Mode</label>
                          <select
                            value={srv.consultationType}
                            onChange={(e) =>
                              updateService(srv.id, 'consultationType', e.target.value as ConsultationType)
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
                          >
                            <option value="in_person">In-Person</option>
                            <option value="online">Online / Video</option>
                            <option value="both">Both</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Working Hours */}
              <div className="border-t border-slate-200 pt-4">
                <h2 className="font-bold text-slate-900">Working Days & Hours</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DAYS.map((day) => {
                    const active = daysOpen.includes(day.id);
                    return (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => toggleDay(day.id)}
                        className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                          active ? 'bg-teal-600 text-white' : 'border border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {day.label}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-500">Opening Time</label>
                    <input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500">Closing Time</label>
                    <input
                      type="time"
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* License Upload Section */}
              <LicenseUploadSection
                category={category}
                value={licenseForm}
                onChange={setLicenseForm}
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-1/3 rounded-xl border border-slate-300 py-3 text-sm font-semibold text-slate-700"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-2/3 rounded-xl bg-teal-600 py-3 text-sm font-bold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {submitting ? 'Uploading Licenses & Saving...' : 'Submit for Verification'}
                </button>
              </div>
            </form>
          )}

          {/* STEP 3: PENDING VERIFICATION */}
          {step === 3 && (
            <div className="py-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <Clock className="h-8 w-8" />
              </div>
              <h2 className="mt-4 text-2xl font-bold text-slate-900">
                Application Submitted for Verification
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Thank you for registering <strong>{name}</strong>. Our compliance team is verifying your{' '}
                <strong>{licenseForm.regulatoryBody}</strong> license and business permit. Once approved,
                your booking link <span className="font-mono text-teal-700">/book/{slug}</span> will go live.
              </p>

              <Link
                href="/dashboard"
                className="mt-6 inline-block rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Go to Permanent Dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}