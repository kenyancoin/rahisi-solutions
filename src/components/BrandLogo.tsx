import { ShieldCheck } from 'lucide-react';

export function BrandLogo({ showTagline = true }: { showTagline?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 48 48"
        fill="none"
        className="h-10 w-10 shrink-0 drop-shadow-sm"
        aria-label="Rahisi Solutions Logo"
      >
        <defs>
          <linearGradient id="rahisiLogoGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
        </defs>
        <rect width="48" height="48" rx="12" fill="url(#rahisiLogoGrad)" />
        <rect x="19" y="9" width="10" height="30" rx="2.5" fill="#FFFFFF" />
        <rect x="9" y="19" width="30" height="10" rx="2.5" fill="#FFFFFF" />
        <path
          d="M18.5 24.3L22.3 27.4L29.5 21.2"
          stroke="#0F766E"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <div>
        <span className="text-lg font-extrabold tracking-tight text-slate-900">
          Rahisi<span className="text-teal-600">Solutions</span>
        </span>
        {showTagline && (
          <span className="hidden items-center gap-1 text-[11px] font-medium text-slate-500 sm:flex">
            <ShieldCheck className="h-3 w-3 text-teal-600" /> Verified Healthcare Booking
          </span>
        )}
      </div>
    </div>
  );
}