export type SpecialtyCategory =
  | 'physician'
  | 'dental'
  | 'optician'
  | 'mental_health';

export type ConsultationType = 'in_person' | 'online' | 'both';

export type PaymentMethod = 'pay_at_clinic' | 'mpesa' | 'insurance';

export interface ServiceItem {
  id: string;
  name: string;
  durationMinutes: number;
  priceKes: number;
  consultationType: ConsultationType;
}

export interface WorkingHours {
  daysOpen: number[]; // 0 = Sun, 1 = Mon ... 6 = Sat
  startTime: string;  // "08:30"
  endTime: string;    // "17:00"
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
  date: string; // YYYY-MM-DD
  timeSlot: string; // "09:00"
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