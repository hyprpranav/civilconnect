import React from 'react';

interface CivilEngineerSceneProps {
  className?: string;
}

/**
 * Watermark-free custom vector animation inspired by the uploaded Civil Engineer & Tower Crane video:
 * - Civil engineer wearing yellow hard hat, light-blue shirt, orange overalls, and sneakers
 * - Animated waving right hand & gentle idle breathing
 * - Tower crane with blue-window cab, animated hoisting pulley/hook, and stacked bricks
 */
export const CivilEngineerScene: React.FC<CivilEngineerSceneProps> = ({
  className = 'w-60 h-52 sm:w-64 sm:h-56'
}) => {
  return (
    <svg
      viewBox="0 0 360 320"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Civil engineer and tower crane loading animation"
    >
      {/* Subtle ground baseline */}
      <rect x="18" y="284" width="324" height="5" rx="2.5" fill="#1E293B" />

      {/* ================= TOWER CRANE (RIGHT) ================= */}
      <g>
        {/* Vertical lattice mast */}
        <rect x="278" y="72" width="22" height="212" fill="none" stroke="#1E293B" strokeWidth="2" />
        {/* Lattice X-bracing */}
        <path
          d="M278 96 L300 118 M300 96 L278 118 M278 118 L300 140 M300 118 L278 140 M278 140 L300 162 M300 140 L278 162 M278 162 L300 184 M300 162 L278 184 M278 184 L300 206 M300 184 L278 206 M278 206 L300 228 M300 206 L278 228 M278 228 L300 250 M300 228 L278 250"
          stroke="#475569"
          strokeWidth="1.5"
        />

        {/* Crane Base Pedestal */}
        <rect x="270" y="246" width="26" height="38" rx="2" fill="#FBBF24" stroke="#111827" strokeWidth="2" />
        <rect x="296" y="252" width="12" height="32" rx="1.5" fill="#111827" />

        {/* Mast Amber Collar Band */}
        <rect x="277" y="142" width="24" height="10" fill="#F59E0B" stroke="#111827" strokeWidth="1.5" />

        {/* Horizontal Jib Boom & Counter-Jib */}
        <polygon points="196,62 326,62 326,72 196,72" fill="none" stroke="#1E293B" strokeWidth="2" />
        {/* Jib Truss Zigzag */}
        <path
          d="M204 72 L212 62 L220 72 L228 62 L236 72 L244 62 L252 72 L260 62 L268 72 L276 62 L288 72 L298 62 L310 72 L320 62"
          stroke="#334155"
          strokeWidth="1.5"
        />

        {/* Apex Peak & Steel Support Cables */}
        <polygon points="278,62 289,40 300,62" fill="none" stroke="#1E293B" strokeWidth="2" />
        <line x1="289" y1="40" x2="204" y2="62" stroke="#1E293B" strokeWidth="1.8" />
        <line x1="289" y1="40" x2="325" y2="62" stroke="#1E293B" strokeWidth="1.8" />
        <circle cx="289" cy="40" r="3" fill="#111827" />

        {/* Rear Counterweight */}
        <rect x="314" y="64" width="18" height="20" rx="2" fill="#111827" />

        {/* Operator Cab */}
        <rect x="260" y="72" width="32" height="32" rx="4" fill="#FBBF24" stroke="#111827" strokeWidth="2.2" />
        <rect x="266" y="78" width="20" height="19" rx="2" fill="#7DD3FC" stroke="#111827" strokeWidth="1.8" />
        <line x1="276" y1="78" x2="276" y2="97" stroke="#111827" strokeWidth="1.4" />
        <line x1="266" y1="88" x2="286" y2="88" stroke="#111827" strokeWidth="1.4" />

        {/* Hoisting Trolley + Animated Cable & Hook */}
        <g className="civil-crane-trolley">
          <rect x="206" y="69" width="14" height="6" rx="1.5" fill="#111827" />
          {/* Animated vertical hoist assembly */}
          <g className="civil-crane-hoist">
            {/* Double wire rope cables */}
            <line x1="210" y1="74" x2="210" y2="128" stroke="#1E293B" strokeWidth="1.6" />
            <line x1="216" y1="74" x2="216" y2="128" stroke="#1E293B" strokeWidth="1.6" />
            {/* Yellow Pulley Block */}
            <path
              d="M203 128 H223 L220 144 H206 Z"
              fill="#FBBF24"
              stroke="#111827"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="213" cy="135" r="2.2" fill="#111827" />
            {/* Heavy Black Steel Hook */}
            <path
              d="M213 144 V149 C213 151 217 152 217 156 C217 160 213 162 210 161 C207 160 206 157 208 155"
              stroke="#111827"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </g>

        {/* Stacked Yellow Construction Bricks at Base */}
        <g className="civil-bricks-stack">
          {/* Bottom layer */}
          <rect x="176" y="270" width="38" height="14" rx="3" fill="#FBBF24" stroke="#B45309" strokeWidth="1.3" />
          <rect x="217" y="270" width="38" height="14" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.3" />
          {/* Middle layer */}
          <rect x="184" y="255" width="36" height="14" rx="3" fill="#FCD34D" stroke="#B45309" strokeWidth="1.3" />
          <rect x="223" y="255" width="36" height="14" rx="3" fill="#FBBF24" stroke="#B45309" strokeWidth="1.3" />
          {/* Top brick */}
          <rect x="198" y="240" width="38" height="14" rx="3" fill="#FBBF24" stroke="#B45309" strokeWidth="1.3" />
        </g>
      </g>

      {/* ================= CIVIL ENGINEER (LEFT) ================= */}
      <g className="civil-engineer-body">
        {/* Left Raised Waving Arm (viewer's left) */}
        <g className="civil-arm-wave">
          {/* Light blue sleeve */}
          <path
            d="M84 118 C65 118 52 106 49 84 L65 82 C67 96 74 102 86 104 Z"
            fill="#E0F2FE"
            stroke="#93C5FD"
            strokeWidth="1.4"
          />
          {/* Hand waving */}
          <path
            d="M47 82 C44 74 44 65 48 63 C50 62 52 66 53 71 C53 64 55 59 58 59 C60 59 61 64 61 70 C62 64 64 60 66 61 C68 62 68 68 67 73 C70 70 73 70 74 73 C75 76 70 84 65 86 Z"
            fill="#FDBA9A"
            stroke="#C27858"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </g>

        {/* Right Gesturing Arm pointing toward Crane (viewer's right) */}
        <g className="civil-arm-point">
          <path
            d="M148 112 C164 114 176 116 188 116 L188 132 C174 134 159 131 146 127 Z"
            fill="#E0F2FE"
            stroke="#93C5FD"
            strokeWidth="1.4"
          />
          {/* Pointing hand */}
          <path
            d="M187 116 C192 111 196 108 198 110 C200 112 197 117 195 119 L207 118 C210 118 211 121 208 122 L197 123 L208 124 C210 124 210 127 207 128 L196 128 L204 130 C206 131 205 134 202 134 L187 132 Z"
            fill="#FDBA9A"
            stroke="#C27858"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </g>

        {/* Light Blue Work Shirt Torso */}
        <path
          d="M84 104 Q116 98 148 104 L152 142 L80 142 Z"
          fill="#E0F2FE"
          stroke="#93C5FD"
          strokeWidth="1.4"
        />

        {/* Sneakers / Safety Boots */}
        {/* Left Shoe */}
        <path d="M56 284 H98 C98 273 88 268 78 268 L62 273 C57 275 56 280 56 284 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.4" />
        <path d="M56 280 H98 V284 H56 Z" fill="#0284C7" />
        <path d="M57 276 Q65 274 70 280 H56 Z" fill="#F97316" />
        {/* Right Shoe */}
        <path d="M134 284 H176 C176 280 175 275 170 273 L154 268 C144 268 134 273 134 284 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.4" />
        <path d="M134 280 H176 V284 H134 Z" fill="#0284C7" />
        <path d="M175 276 Q167 274 162 280 H176 Z" fill="#F97316" />

        {/* Orange Safety Overalls (Dungarees) */}
        <path
          d="M91 103 H102 V128 H130 V103 H141 L147 182 L162 269 H127 L116 204 L105 269 H70 L85 182 Z"
          fill="#F97316"
          stroke="#C2410C"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Rolled Cuffs */}
        <rect x="69" y="264" width="37" height="7" rx="2" fill="#FFEDD5" stroke="#EA580C" strokeWidth="1.2" />
        <rect x="126" y="264" width="37" height="7" rx="2" fill="#FFEDD5" stroke="#EA580C" strokeWidth="1.2" />
        {/* Bib Front Pocket & Strap Buttons */}
        <rect x="103" y="135" width="26" height="16" rx="2.5" fill="#FFEDD5" stroke="#EA580C" strokeWidth="1.2" />
        <circle cx="96.5" cy="126" r="2.2" fill="#FEF3C7" stroke="#9A3412" strokeWidth="1" />
        <circle cx="135.5" cy="126" r="2.2" fill="#FEF3C7" stroke="#9A3412" strokeWidth="1" />

        {/* Neck */}
        <rect x="109" y="92" width="14" height="14" rx="5" fill="#FDBA9A" />

        {/* Head + Safety Helmet */}
        <g className="civil-engineer-head">
          {/* Ears */}
          <circle cx="98" cy="79" r="4.5" fill="#FDBA9A" stroke="#C27858" strokeWidth="1" />
          <circle cx="134" cy="79" r="4.5" fill="#FDBA9A" stroke="#C27858" strokeWidth="1" />
          {/* Hair at temples */}
          <path d="M98 70 Q100 62 116 62 Q132 62 134 70 V78 Q130 72 126 71 Q116 74 106 71 Q101 72 98 78 Z" fill="#1E293B" />
          {/* Face */}
          <path
            d="M100 71 C100 64 132 64 132 71 V83 C132 93 124 98 116 98 C108 98 100 93 100 83 Z"
            fill="#FDBA9A"
          />
          {/* Eyes & Smile */}
          <circle cx="110" cy="79" r="1.8" fill="#111827" />
          <circle cx="122" cy="79" r="1.8" fill="#111827" />
          <path d="M107 74.5 Q110 73 113 74.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M119 74.5 Q122 73 125 74.5" stroke="#111827" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M116 80 V84.5" stroke="#C27858" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M111 88 Q116 92 121 88" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" fill="none" />

          {/* Yellow Safety Helmet */}
          <path
            d="M96 68 C96 54 105 47 116 47 C127 47 136 54 136 68 Z"
            fill="#FBBF24"
            stroke="#111827"
            strokeWidth="1.8"
          />
          {/* Helmet Top Crown Ridge */}
          <rect x="112" y="45" width="8" height="14" rx="3" fill="#F59E0B" stroke="#111827" strokeWidth="1.4" />
          {/* Helmet Visor Brim */}
          <path d="M93 68 Q116 64 139 68 L137 71 Q116 68 95 71 Z" fill="#F59E0B" stroke="#111827" strokeWidth="1.5" />
        </g>
      </g>
    </svg>
  );
};

interface CivilMiniLoaderProps {
  className?: string;
  label?: string;
}

/**
 * Compact inline Civil Connect crane/helmet loader for small buttons, search bars, and card states.
 */
export const CivilMiniLoader: React.FC<CivilMiniLoaderProps> = ({
  className = 'w-4 h-4',
  label
}) => {
  return (
    <span className="inline-flex items-center gap-1.5" role="status" aria-live="polite">
      <svg
        viewBox="0 0 36 36"
        className={`${className} shrink-0`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Mini Crane Boom */}
        <path d="M6 10 H30" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M24 5 V31" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M24 5 L12 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
        {/* Animated Hoist Hook */}
        <g className="civil-mini-hoist">
          <line x1="12" y1="10" x2="12" y2="18" stroke="currentColor" strokeWidth="1.8" />
          <rect x="9" y="17" width="6" height="5" rx="1.2" fill="#F59E0B" stroke="currentColor" strokeWidth="1.2" />
          <path d="M12 22 V24 C12 25.5 14 26 14 27.5 C14 28.8 12.6 29.5 11.4 29.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      </svg>
      {label && <span>{label}</span>}
    </span>
  );
};

interface PortalLoaderProps {
  message?: string;
  subMessage?: string;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const PortalLoader: React.FC<PortalLoaderProps> = ({
  message = 'Connecting to Civil Connect Server...',
  subMessage = 'Synchronizing cloud workspace & live engineering database...',
  fullScreen = true,
  size = 'lg'
}) => {
  if (size === 'sm') {
    return (
      <div
        className="flex flex-col items-center justify-center py-6 px-4 text-center select-none font-sans"
        role="status"
        aria-live="polite"
      >
        <CivilEngineerScene className="w-28 h-24" />
        <p className="mt-2 text-xs font-extrabold tracking-wide text-slate-800">{message}</p>
        {subMessage && <p className="text-[11px] text-slate-500 mt-0.5 font-medium">{subMessage}</p>}
      </div>
    );
  }

  if (size === 'md' && !fullScreen) {
    return (
      <div
        className="flex flex-col items-center justify-center py-8 px-4 select-none font-sans"
        role="status"
        aria-live="polite"
      >
        <div className="p-4 sm:p-5 flex flex-col items-center max-w-sm w-full text-center">
          <CivilEngineerScene className="w-44 h-40 drop-shadow-xs" />
          <div className="mt-3 w-full space-y-2">
            <h2 className="text-xs sm:text-sm font-extrabold tracking-wide text-slate-900 uppercase">
              {message}
            </h2>
            {subMessage && (
              <p className="text-[11px] sm:text-xs text-slate-700 font-semibold">{subMessage}</p>
            )}
            <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
              <div className="h-full w-1/2 bg-gradient-to-r from-amber-500 via-orange-500 to-blue-600 rounded-full civil-server-bar" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`${
        fullScreen ? 'fixed inset-0 z-50 min-h-screen' : 'py-10 min-h-[260px]'
      } flex flex-col items-center justify-center select-none font-sans transition-all duration-300 relative overflow-hidden`}
      role="status"
      aria-live="polite"
    >
      {/* Responsive Website Background during Loading (PC view on desktop, Phone view on mobile) */}
      {fullScreen && (
        <>
          <div className="portal-loader-bg" aria-hidden="true" />
          <div className="fixed inset-0 bg-white/45 backdrop-blur-xs z-0 pointer-events-none" aria-hidden="true" />
        </>
      )}

      <div className="relative z-10 flex flex-col items-center p-4 sm:p-6 max-w-sm w-[calc(100%-2rem)] mx-4">
        <CivilEngineerScene className={size === 'md' ? 'w-44 h-40 sm:w-52 sm:h-44' : 'w-56 h-48 sm:w-64 sm:h-52'} />

        <div className="mt-3 w-full text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-50/90 border border-amber-300/80 text-amber-900 text-[10px] font-extrabold uppercase tracking-wider shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span>Civil Connect Live Server</span>
          </div>

          <h2 className="text-sm sm:text-base font-extrabold tracking-wide text-slate-950 drop-shadow-xs">
            {message}
          </h2>

          {subMessage && (
            <p className="text-xs text-slate-800 font-semibold leading-relaxed drop-shadow-xs">
              {subMessage}
            </p>
          )}

          <div className="pt-1 w-full max-w-[260px] mx-auto">
            <div className="w-full h-1.5 bg-white/80 border border-slate-200/80 rounded-full overflow-hidden shadow-2xs">
              <div className="h-full w-1/2 bg-gradient-to-r from-amber-500 via-orange-500 to-blue-600 rounded-full civil-server-bar" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
