'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Stethoscope,
  Eye,
  Smile,
  Brain,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Search,
  MapPin,
  Clock,
  Link2,
} from 'lucide-react';
import { CATEGORY_LABELS, SpecialtyCategory } from '@/types/rahisi';
import { createBrowserSupabase } from '@/lib/supabase';
import { Navbar } from '@/components/Navbar';

export default function HomePage() {
  const supabase = createBrowserSupabase();
  const [clinics, setClinics] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  useEffect(() => {
    supabase
      .from('clinics')
      .select('id, name, slug, category, location, description, is_featured')
      .eq('verification_status', 'verified')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false })
      .then(({ data }) => setClinics(data || []));
  }, []);

  const specialties = [
    {
      id: 'physician',
      icon: Stethoscope,
      title: 'Private Physicians',
      desc: 'General consultations, follow-ups & home visits',
      color: 'bg-teal-50 text-teal-700 border-teal-200',
    },
    {
      id: 'dental',
      icon: Smile,
      title: 'Dental Clinics',
      desc: 'Checkups, scaling, root canals & orthodontics',
      color: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      id: 'optician',
      icon: Eye,
      title: 'Opticians & Eye Care',
      desc: 'Eye exams, prescriptions & lens fittings',
      color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
      id: 'mental_health',
      icon: Brain,
      title: 'Therapists & Psychiatrists',
      desc: 'Confidential in-person & video therapy sessions',
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
  ];

  const filteredClinics = clinics.filter((c) => {
    const matchesCat = selectedCategory === 'all' || c.category === selectedCategory;
    const matchesQuery =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-teal-950 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/10 px-3.5 py-1.5 text-xs font-semibold text-teal-300">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Kenyan Medical & Wellness Practices
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:leading-[1.12]">
              One Verified Link for Every{' '}
              <span className="text-teal-400">Patient Appointment.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Rahisi Solutions lets licensed doctors, dentists, opticians, and therapists set up
              online scheduling, accept M-Pesa & insurance, and share a sleek booking page in minutes.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link
                href="/onboarding"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-500/20 hover:bg-teal-400"
              >
                Register Your Practice <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#directory"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-6 py-3.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Find a Verified Clinic
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-400" /> KMPDC, CPB & KHPOA Verified
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-400" /> M-Pesa STK & SHA/Insurance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-400" /> Instant SMS Alerts
              </span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="rounded-2xl border border-slate-700/80 bg-white p-6 text-slate-900 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                    <ShieldCheck className="h-3.5 w-3.5" /> KMPDC Verified
                  </span>
                  <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                    Nairobi Smile Dental Studio
                  </h3>
                  <p className="text-xs text-slate-500">Kilimani, Nairobi • rahisi.co.ke/book/nairobi-smile</p>
                </div>
                <div className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-teal-400">
                  Live Link
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between rounded-xl border-2 border-teal-600 bg-teal-50/40 p-3.5">
                  <div>
                    <div className="text-sm font-bold text-slate-900">Dental Checkup & Scaling</div>
                    <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5" /> 45 mins • In-Person
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-teal-700">KES 4,000</span>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Available Today
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs font-semibold">
                    <span className="rounded-lg bg-slate-100 py-2 text-slate-400 line-through">09:00</span>
                    <span className="rounded-lg bg-teal-600 py-2 text-white shadow-sm">10:30</span>
                    <span className="rounded-lg border border-slate-200 py-2 text-slate-700">11:15</span>
                    <span className="rounded-lg border border-slate-200 py-2 text-slate-700">14:00</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Tailored for Every Medical Specialty
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Click a specialty below to filter verified practices accepting bookings today.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {specialties.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setSelectedCategory(s.id);
                document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-md"
            >
              <div className={`inline-flex rounded-xl border p-3 ${s.color}`}>
                <s.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-teal-700">
                {s.title}
              </h3>
              <p className="mt-1 text-sm text-slate-500">{s.desc}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-2xl font-extrabold text-slate-900">
            How Clinics Go Live on Rahisi
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                num: '01',
                title: 'Register & Upload Licenses',
                desc: 'Add your services, pricing, and working hours, then upload your KMPDC/CPB/KHPOA license & business permit.',
              },
              {
                num: '02',
                title: 'Fast Compliance Verification',
                desc: 'Our team verifies your operating permit to protect patients and unlock your public booking page.',
              },
              {
                num: '03',
                title: 'Share Link & Receive Bookings',
                desc: 'Share your custom link on WhatsApp or Instagram and manage every patient from your permanent dashboard.',
              },
            ].map((item) => (
              <div key={item.num} className="rounded-2xl border border-slate-100 bg-slate-50 p-6">
                <span className="text-xs font-black tracking-widest text-teal-600">
                  STEP {item.num}
                </span>
                <h3 className="mt-2 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="directory" className="mx-auto max-w-6xl px-4 py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Verified Practices Accepting Bookings
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Every clinic listed below has a verified clinical operating license.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search clinic or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-56 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-teal-500 focus:outline-none"
              />
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-teal-500 focus:outline-none"
            >
              <option value="all">All Specialties</option>
              {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredClinics.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No matching verified clinics found.{' '}
            <button
              onClick={() => {
                setSelectedCategory('all');
                setSearchQuery('');
              }}
              className="font-semibold text-teal-700 underline"
            >
              Show all clinics
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredClinics.map((clinic) => (
              <div
                key={clinic.id}
                className={`flex flex-col justify-between rounded-2xl border bg-white p-6 shadow-sm transition hover:shadow-md ${
                  clinic.is_featured
                    ? 'border-amber-300 ring-1 ring-amber-300/40'
                    : 'border-slate-200 hover:border-teal-300'
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                      {CATEGORY_LABELS[clinic.category as SpecialtyCategory]}
                    </span>
                    {clinic.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">
                        <Sparkles className="h-3 w-3" /> Featured
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{clinic.name}</h3>
                  {clinic.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{clinic.description}</p>
                  )}
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" /> {clinic.location}
                  </p>
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-teal-700">
                    <Link2 className="h-3.5 w-3.5" /> /book/{clinic.slug}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <Link
                    href={`/book/${clinic.slug}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
                  >
                    Book Appointment <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}