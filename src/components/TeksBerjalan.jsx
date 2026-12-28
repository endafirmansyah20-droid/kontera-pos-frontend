import React from 'react';

// Teks berjalan di atas halaman kasir. Isinya diatur Owner di menu Fitur & Izin.
// teks: { enabled, speed (detik, makin besar makin pelan), messages }
export default function TeksBerjalan({ teks, className = '' }) {
  if (!teks || teks.enabled === false || !teks.messages?.length) return null;
  return (
    <div className={`relative overflow-hidden rounded-lg flex items-center ${className}`} style={{ height: 28, background: 'linear-gradient(135deg, #8b1a6b 0%, #c026d3 100%)' }}>
      <style>{`
        @keyframes teks-berjalan { 0% { left: 100%; transform: translateX(0) } 100% { left: 0; transform: translateX(-100%) } }
        .teks-berjalan { position: absolute; white-space: nowrap; animation: teks-berjalan linear infinite; }
        .teks-berjalan:hover { animation-play-state: paused; }
      `}</style>
      <div className="teks-berjalan text-white text-xs font-semibold" style={{ animationDuration: `${teks.speed || 28}s` }}>
        {teks.messages.map((m, i) => <span key={i} style={{ marginRight: 80 }}>✨ {m}</span>)}
      </div>
    </div>
  );
}
