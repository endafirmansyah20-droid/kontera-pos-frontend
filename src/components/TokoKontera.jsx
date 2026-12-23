import React from 'react';

/* Hiasan bersama halaman depan, login, dan daftar. */

export function Kanopi() {
  return (
    <svg className="kanopi" aria-hidden="true">
      <defs>
        <pattern id="kanopi-kontera" width="96" height="62" patternUnits="userSpaceOnUse">
          <path d="M0 0h48v38a24 24 0 0 1-48 0z" fill="#0a3ea8" />
          <path d="M48 0h48v38a24 24 0 0 1-48 0z" fill="#ffb800" />
          <path d="M0 0h96v7H0z" fill="#06276e" />
        </pattern>
      </defs>
      <rect width="100%" height="62" fill="url(#kanopi-kontera)" />
    </svg>
  );
}

// Gambar etalase konter, hanya hiasan (disembunyikan di HP).
// Bila `papan` diisi, papan nama toko ikut digambar di atasnya.
export function Etalase({ papan }) {
  const voucher = ['#e0261b', '#1b5fd0', '#ffb800', '#14a06a', '#8b3fd1', '#0d9bb5'];
  return (
    <svg className="toko" viewBox={papan ? '0 -84 540 414' : '0 0 540 330'} aria-hidden="true">
      {papan && (
        <g>
          <path d="M70 -22v32M470 -22v32" stroke="#06276e" strokeWidth="3" />
          <rect x="24" y="-80" width="492" height="66" rx="14" fill="#ffb800" />
          <text x="270" y="-47" textAnchor="middle" dominantBaseline="central" fill="#2a1c00" fontWeight="800"
            fontSize={Math.min(38, 780 / papan.length)} fontFamily="'Bricolage Grotesque',sans-serif">{papan}</text>
        </g>
      )}
      <rect x="24" y="8" width="352" height="10" rx="5" fill="#06276e" />
      {voucher.map((w, i) => (
        <g key={w} transform={`translate(${36 + i * 57} 18)`}>
          <path d="M22 0v12" stroke="#06276e" strokeWidth="3" />
          <rect y="12" width="44" height="66" rx="7" fill={w} />
          <rect x="7" y="21" width="30" height="16" rx="3" fill="#fff" opacity=".92" />
          <rect x="7" y="46" width="30" height="5" rx="2.5" fill="#fff" opacity=".75" />
          <rect x="7" y="56" width="19" height="5" rx="2.5" fill="#fff" opacity=".75" />
        </g>
      ))}
      <g transform="rotate(-4 458 60)">
        <path d="M424 34l34-26 34 26" fill="none" stroke="#06276e" strokeWidth="3" />
        <rect x="402" y="34" width="112" height="52" rx="12" fill="#12935a" />
        <text x="458" y="69" textAnchor="middle" fill="#fff" fontSize="27" fontWeight="800" fontFamily="'Bricolage Grotesque',sans-serif">BUKA</text>
      </g>
      <rect x="352" y="116" width="118" height="78" rx="10" fill="#0c1e42" />
      <rect x="360" y="124" width="102" height="62" rx="5" fill="#fff" />
      <path d="M370 174v-14M384 174v-24M398 174v-18M412 174v-32M426 174v-27M440 174v-40" stroke="#0a3ea8" strokeWidth="8" strokeLinecap="round" />
      <path d="M396 194h30l5 14h-40z" fill="#0c1e42" />
      <rect x="296" y="156" width="42" height="52" rx="7" fill="#4a5b80" />
      <path d="M302 162v-30l5 4 5-4 5 4 5-4 5 4 5-4v30z" fill="#fffdf5" stroke="#c9d7f4" />
      <path d="M308 145h18M308 152h12" stroke="#4a5b80" strokeWidth="2.5" />
      <rect x="0" y="206" width="540" height="18" rx="7" fill="#06276e" />
      <path d="M12 224h516v92a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10z" fill="#0a3ea8" />
      <rect x="28" y="236" width="484" height="66" rx="8" fill="#dfeaff" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <g key={i} transform={`translate(${46 + i * 58} 243)`}>
          <rect width="32" height="55" rx="6" fill="#0c1e42" />
          <rect x="3" y="4" width="26" height="47" rx="3" fill={i % 3 === 0 ? '#ffb800' : i % 3 === 1 ? '#6fa0ff' : '#fff'} />
        </g>
      ))}
      <path d="M130 236h34l-44 66H86zM330 236h16l-44 66h-16z" fill="#fff" opacity=".4" />
    </svg>
  );
}
