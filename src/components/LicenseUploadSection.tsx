'use client';

import { ShieldCheck, Upload } from 'lucide-react';
import { SpecialtyCategory } from '@/types/rahisi';

interface LicenseFormState {
  regulatoryBody: string;
  clinicalLicenseNumber: string;
  businessRegNumber: string;
  licenseExpiryDate: string;
  clinicalLicenseFile: File | null;
  businessPermitFile: File | null;
}

const REGULATORY_OPTIONS: Record<SpecialtyCategory, { code: string; label: string }[]> = {
  physician: [{ code: 'KMPDC', label: 'KMPDC (Kenya Medical Practitioners & Dentists Council)' }],
  dental: [{ code: 'KMPDC', label: 'KMPDC (Dental Facility & Practitioner License)' }],
  optician: [
    { code: 'KMPDC', label: 'KMPDC (Eye Clinic Facility License)' },
    { code: 'KHPOA', label: 'KHPOA (Kenya Health Professions Oversight Authority)' },
  ],
  mental_health: [
    { code: 'CPB', label: 'CPB (Counsellors & Psychologists Board)' },
    { code: 'KMPDC', label: 'KMPDC (Consultant Psychiatrist License)' },
  ],
};

export function LicenseUploadSection({
  category,
  value,
  onChange,
}: {
  category: SpecialtyCategory;
  value: LicenseFormState;
  onChange: (updated: LicenseFormState) => void;
}) {
  const options = REGULATORY_OPTIONS[category];

  return (
    <div className="space-y-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Clinical & Business License Verification
          </h3>
          <p className="text-xs text-slate-600">
            Your booking link will remain inactive until our compliance team verifies your valid
            operating license and business permit.
          </p>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-slate-700">Regulatory Body</label>
        <select
          value={value.regulatoryBody}
          onChange={(e) => onChange({ ...value, regulatoryBody: e.target.value })}
          className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"
        >
          {options.map((opt) => (
            <option key={opt.code} value={opt.code}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-slate-700">
            Clinical License / Reg No.
          </label>
          <input
            type="text"
            required
            placeholder="e.g. KMPDC/FAC/12345"
            value={value.clinicalLicenseNumber}
            onChange={(e) => onChange({ ...value, clinicalLicenseNumber: e.target.value })}
            className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">
            Business Reg / Permit No.
          </label>
          <input
            type="text"
            required
            placeholder="e.g. BN-XXXXXX / SBP-992"
            value={value.businessRegNumber}
            onChange={(e) => onChange({ ...value, businessRegNumber: e.target.value })}
            className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700">License Expiry Date</label>
          <input
            type="date"
            required
            min={new Date().toISOString().split('T')[0]}
            value={value.licenseExpiryDate}
            onChange={(e) => onChange({ ...value, licenseExpiryDate: e.target.value })}
            className="mt-1 w-full rounded-lg border bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-slate-300 bg-white p-3 text-center hover:border-emerald-500">
          <Upload className="h-5 w-5 text-slate-500" />
          <span className="mt-1 text-xs font-medium text-slate-700">
            {value.clinicalLicenseFile
              ? value.clinicalLicenseFile.name
              : 'Upload Clinical Operating License (PDF/JPG)'}
          </span>
          <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) =>
              onChange({ ...value, clinicalLicenseFile: e.target.files?.[0] || null })
            }
          />
        </label>

        <label className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed border-slate-300 bg-white p-3 text-center hover:border-emerald-500">
          <Upload className="h-5 w-5 text-slate-500" />
          <span className="mt-1 text-xs font-medium text-slate-700">
            {value.businessPermitFile
              ? value.businessPermitFile.name
              : 'Upload Business Permit / Cert of Inc (PDF/JPG)'}
          </span>
          <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) =>
              onChange({ ...value, businessPermitFile: e.target.files?.[0] || null })
            }
          />
        </label>
      </div>
    </div>
  );
}