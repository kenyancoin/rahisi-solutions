export type SpecialtyCategory =
  | 'physician'
  | 'dental'
  | 'optician'
  | 'mental_health';

export type ConsultationType = 'in_person' | 'online' | 'both';

export type PaymentMethod = 'pay_at_clinic' | 'mpesa' | 'insurance';

export type PlanTier = 'starter' | 'pro' | 'polyclinic';

export interface ServiceItem {
  id: string;
  name: string;
  durationMinutes: number;
  priceKes: number;
  consultationType: ConsultationType;
}

export interface WorkingHours {
  daysOpen: number[];
  startTime: string;
  endTime: string;
}

export interface Clinic {
  id: string;
  name: string;
  slug: string;
  category: SpecialtyCategory;
  phone: string;
  location: string;
  description: string;
  services: ServiceItem[];
  workingHours: WorkingHours;
  createdAt: string;
}

export interface Booking {
  id: string;
  referenceCode: string;
  clinicSlug: string;
  serviceId: string;
  serviceName: string;
  priceKes: number;
  date: string;
  timeSlot: string;
  consultationMode: 'in_person' | 'online';
  patientName: string;
  patientPhone: string;
  paymentMethod: PaymentMethod;
  insuranceProvider?: string;
  notes?: string;
  createdAt: string;
}

export const CATEGORY_LABELS: Record<SpecialtyCategory, string> = {
  physician: 'Private Physician & General Practice',
  dental: 'Dental Services',
  optician: 'Optician & Eye Care',
  mental_health: 'Therapist & Psychiatric Care',
};

export const CONVENIENCE_FEE_KES = 50;

export const PRICING_PLANS: Record<
  PlanTier,
  {
    name: string;
    priceKes: number;
    maxBookingsPerMonth: number | null;
    maxPractitioners: number;
    smsIncluded: number;
    allowMpesaDeposits: boolean;
    features: string[];
  }
> = {
  starter: {
    name: 'Starter',
    priceKes: 0,
    maxBookingsPerMonth: 20,
    maxPractitioners: 1,
    smsIncluded: 10,
    allowMpesaDeposits: false,
    features: [
      'Verified badge & booking link',
      'Printable reception QR code',
      'Up to 20 bookings / month',
      '1 practitioner profile',
    ],
  },
  pro: {
    name: 'Pro Practice',
    priceKes: 2500,
    maxBookingsPerMonth: null,
    maxPractitioners: 3,
    smsIncluded: 150,
    allowMpesaDeposits: true,
    features: [
      'Unlimited online bookings',
      'M-Pesa booking deposits (cuts no-shows)',
      '150 SMS reminders / month included',
      'Up to 3 doctors / practitioners',
    ],
  },
  polyclinic: {
    name: 'Polyclinic',
    priceKes: 7500,
    maxBookingsPerMonth: null,
    maxPractitioners: 15,
    smsIncluded: 500,
    allowMpesaDeposits: true,
    features: [
      'Everything in Pro Practice',
      'Up to 15 doctors / specialists',
      '500 SMS reminders / month included',
      'Priority directory placement',
    ],
  },
};