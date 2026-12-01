import React from 'react';

interface StatusBadgeProps {
  status: string;
}

const POSITIVE_STATES = new Set([
  'Beroperasi',
  'Aktif',
  'Bertugas',
  'Tiba',
  'Berlayar',
  'Selesai',
  'Naik Kapal',
  'Turun',
]);

const WARNING_STATES = new Set([
  'Sandar',
  'Terbatas',
  'Siap Layar',
  'Terjadwal',
  'Muat Barang',
  'Menunggu Muat',
  'Dimuat',
  'Dalam Pelayaran',
  'Bongkar',
  'Terdaftar',
  'Check-In',
]);

const NEGATIVE_STATES = new Set([
  'Perawatan',
  'Tutup',
  'Cuti',
  'Dibatalkan',
  'Batal',
]);

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  let colorClass = 'text-slate-700 bg-slate-100 border-slate-200';
  if (POSITIVE_STATES.has(status)) {
    colorClass = 'text-emerald-800 bg-emerald-50 border-emerald-200';
  } else if (WARNING_STATES.has(status)) {
    colorClass = 'text-amber-800 bg-amber-50 border-amber-200';
  } else if (NEGATIVE_STATES.has(status)) {
    colorClass = 'text-red-800 bg-red-50 border-red-200';
  }

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${colorClass}`}
    >
      {status}
    </span>
  );
};
