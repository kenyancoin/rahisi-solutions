import { Booking, Clinic, SpecialtyCategory } from '@/types/rahisi';

const CLINICS_KEY = 'rahisi_clinics_v1';
const BOOKINGS_KEY = 'rahisi_bookings_v1';

const SEED_CLINICS: Clinic[] = [
  {
    id: 'seed-1',
    name: 'Nairobi Smile Dental Studio',
    slug: 'nairobi-smile-dental',
    category: 'dental',
    phone: '0712 345 678',
    location: 'Kilimani, Argwings Kodhek Rd, Nairobi',
    description: 'Modern family and cosmetic dentistry with gentle care.',
    workingHours: {
      daysOpen: [1, 2, 3, 4, 5, 6],
      startTime: '08:30',
      endTime: '17:00',
    },
    services: [
      {
        id: 'srv-1',
        name: 'Dental Consultation & Scaling',
        durationMinutes: 45,
        priceKes: 4500,
        consultationType: 'in_person',
      },
      {
        id: 'srv-2',
        name: 'Teeth Whitening Session',
        durationMinutes: 60,
        priceKes: 15000,
        consultationType: 'in_person',
      },
    ],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'seed-2',
    name: 'Dr. Wanjiku MindCare Psychiatry',
    slug: 'dr-wanjiku-mindcare',
    category: 'mental_health',
    phone: '0722 987 654',
    location: 'Westlands, Parklands Rd (In-person & Telehealth)',
    description: 'Confidential psychiatric consultations and psychotherapy.',
    workingHours: {
      daysOpen: [1, 2, 3, 4, 5],
      startTime: '09:00',
      endTime: '18:00',
    },
    services: [
      {
        id: 'srv-3',
        name: 'Psychiatric Evaluation',
        durationMinutes: 60,
        priceKes: 5000,
        consultationType: 'both',
      },
      {
        id: 'srv-4',
        name: 'Individual Therapy Session',
        durationMinutes: 45,
        priceKes: 3500,
        consultationType: 'both',
      },
    ],
    createdAt: new Date().toISOString(),
  },
];

export const DEFAULT_SERVICES_BY_CATEGORY: Record<
  SpecialtyCategory,
  { name: string; durationMinutes: number; priceKes: number; consultationType: 'in_person' | 'online' | 'both' }[]
> = {
  physician: [
    { name: 'General Doctor Consultation', durationMinutes: 30, priceKes: 2500, consultationType: 'both' },
    { name: 'Comprehensive Wellness Checkup', durationMinutes: 45, priceKes: 6000, consultationType: 'in_person' },
  ],
  dental: [
    { name: 'Dental Checkup & Cleaning', durationMinutes: 45, priceKes: 4000, consultationType: 'in_person' },
    { name: 'Tooth Extraction / Filling', durationMinutes: 45, priceKes: 5500, consultationType: 'in_person' },
  ],
  optician: [
    { name: 'Comprehensive Eye Exam', durationMinutes: 30, priceKes: 1500, consultationType: 'in_person' },
    { name: 'Contact Lens & Frame Fitting', durationMinutes: 30, priceKes: 1000, consultationType: 'in_person' },
  ],
  mental_health: [
    { name: 'Therapy / Counseling Session', durationMinutes: 50, priceKes: 3500, consultationType: 'both' },
    { name: 'Psychiatric Assessment', durationMinutes: 60, priceKes: 5000, consultationType: 'both' },
  ],
};

export function getClinics(): Clinic[] {
  if (typeof window === 'undefined') return SEED_CLINICS;
  const raw = localStorage.getItem(CLINICS_KEY);
  if (!raw) {
    localStorage.setItem(CLINICS_KEY, JSON.stringify(SEED_CLINICS));
    return SEED_CLINICS;
  }
  return JSON.parse(raw);
}

export function getClinicBySlug(slug: string): Clinic | undefined {
  return getClinics().find((c) => c.slug === slug);
}

export function saveClinic(clinic: Clinic): void {
  const clinics = getClinics().filter((c) => c.slug !== clinic.slug);
  clinics.unshift(clinic);
  localStorage.setItem(CLINICS_KEY, JSON.stringify(clinics));
}

export function getBookingsForClinicDate(clinicSlug: string, date: string): Booking[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(BOOKINGS_KEY);
  const all: Booking[] = raw ? JSON.parse(raw) : [];
  return all.filter((b) => b.clinicSlug === clinicSlug && b.date === date);
}

export function saveBooking(booking: Booking): void {
  const raw = localStorage.getItem(BOOKINGS_KEY);
  const all: Booking[] = raw ? JSON.parse(raw) : [];
  all.push(booking);
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(all));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function toMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function toTimeString(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

export function generateAvailableSlots(
  clinic: Clinic,
  dateStr: string,
  durationMinutes: number
): { time: string; isBooked: boolean }[] {
  const dateObj = new Date(`${dateStr}T00:00:00`);
  const dayOfWeek = dateObj.getDay();

  if (!clinic.workingHours.daysOpen.includes(dayOfWeek)) {
    return [];
  }

  const start = toMinutes(clinic.workingHours.startTime);
  const end = toMinutes(clinic.workingHours.endTime);
  const existingBookings = getBookingsForClinicDate(clinic.slug, dateStr);
  const bookedTimes = new Set(existingBookings.map((b) => b.timeSlot));

  const slots: { time: string; isBooked: boolean }[] = [];
  for (let t = start; t + durationMinutes <= end; t += durationMinutes) {
    const time = toTimeString(t);
    slots.push({ time, isBooked: bookedTimes.has(time) });
  }
  return slots;
}