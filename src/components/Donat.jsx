import React from 'react';

// putar: derajat putaran searah jarum jam.
// data: [kunci, nama, warna, nilai]. tengah: tulisan besar di tengah, bawaannya total.
export default function Donat({ data, total, satuan, tengah = total, ukuranTengah = 9, label, putar = 0, ukuranSatuan = 4, kelas = 'w-32 h-32', kotak = '0 0 42 42' }) {
  let mulai = 0;
  return (
    <svg viewBox={kotak} className={`${kelas} flex-shrink-0`} role="img" aria-label={label || data.map(d => `${d[3]} ${d[1]}`).join(', ')}>
      {total === 0 && <circle cx="21" cy="21" r="16" fill="none" stroke="#cbd5e1" strokeWidth="6" />}
      {data.filter(d => d[3]).map(([k, , warna, n]) => {
        const celah = n === total ? 0 : total * 0.012;
        const el = <circle key={k} cx="21" cy="21" r="16" fill="none" stroke={warna} strokeWidth="6" pathLength={total} strokeDasharray={`${n - celah} ${total - n + celah}`} strokeDashoffset={-mulai} transform={`rotate(${putar - 90} 21 21)`} />;
        mulai += n;
        return el;
      })}
      <text x="21" y="22" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100" style={{ fontSize: ukuranTengah, fontWeight: 800 }}>{tengah}</text>
      <text x="21" y="27" textAnchor="middle" className="fill-slate-600 dark:fill-slate-300" style={{ fontSize: ukuranSatuan, fontWeight: 600 }}>{satuan}</text>
    </svg>
  );
}
