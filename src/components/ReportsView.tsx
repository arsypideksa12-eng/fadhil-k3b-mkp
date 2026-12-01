import React, { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  CargoManifest,
  formatNumber,
  formatRupiah,
  PassengerManifest,
  Vessel,
  Voyage,
} from '../types/maritime';
import { StatusBadge } from './StatusBadge';

interface ReportsViewProps {
  vessels: Vessel[];
  voyages: Voyage[];
  cargoManifests: CargoManifest[];
  passengerManifests: PassengerManifest[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  vessels,
  voyages,
  cargoManifests,
  passengerManifests,
}) => {
  const [selectedVoyageId, setSelectedVoyageId] = useState<string>('ALL');
  const [reportScope, setReportScope] = useState<'all' | 'cargo' | 'passengers'>('all');

  const filteredCargo = useMemo(
    () =>
      selectedVoyageId === 'ALL'
        ? cargoManifests
        : cargoManifests.filter((c) => c.voyageId === selectedVoyageId),
    [cargoManifests, selectedVoyageId]
  );

  const filteredPassengers = useMemo(
    () =>
      selectedVoyageId === 'ALL'
        ? passengerManifests
        : passengerManifests.filter((p) => p.voyageId === selectedVoyageId),
    [passengerManifests, selectedVoyageId]
  );

  const summary = useMemo(() => {
    const totalTons = filteredCargo.reduce((acc, c) => acc + (c.weightTons || 0), 0);
    const totalCbm = filteredCargo.reduce((acc, c) => acc + (c.volumeCbm || 0), 0);
    const cargoRevenue = filteredCargo.reduce((acc, c) => acc + (c.freightCost || 0), 0);
    const passengerRevenue = filteredPassengers.reduce((acc, p) => acc + (p.ticketFare || 0), 0);
    const activePassengers = filteredPassengers.filter((p) => p.boardingStatus !== 'Batal').length;
    return {
      totalTons,
      totalCbm,
      cargoRevenue,
      passengerRevenue,
      totalRevenue: cargoRevenue + passengerRevenue,
      activePassengers,
    };
  }, [filteredCargo, filteredPassengers]);

  // Aggregate per Voyage
  const voyageBreakdown = useMemo(() => {
    const targetVoyages =
      selectedVoyageId === 'ALL'
        ? voyages
        : voyages.filter((v) => v.id === selectedVoyageId);

    return targetVoyages.map((v) => {
      const vessel = vessels.find((item) => item.id === v.vesselId);
      const cargos = cargoManifests.filter((c) => c.voyageId === v.id);
      const pax = passengerManifests.filter(
        (p) => p.voyageId === v.id && p.boardingStatus !== 'Batal'
      );

      const tons = cargos.reduce((s, c) => s + (c.weightTons || 0), 0);
      const cargoRev = cargos.reduce((s, c) => s + (c.freightCost || 0), 0);
      const paxRev = pax.reduce((s, p) => s + (p.ticketFare || 0), 0);
      const cargoLoadPct =
        vessel && vessel.maxCargoTons > 0
          ? Math.min(100, (tons / vessel.maxCargoTons) * 100)
          : 0;
      const paxLoadPct =
        vessel && vessel.maxPassengers > 0
          ? Math.min(100, (pax.length / vessel.maxPassengers) * 100)
          : 0;

      return {
        voyage: v,
        cargoCount: cargos.length,
        tons,
        paxCount: pax.length,
        cargoRev,
        paxRev,
        totalRev: cargoRev + paxRev,
        cargoLoadPct,
        paxLoadPct,
      };
    });
  }, [voyages, vessels, cargoManifests, passengerManifests, selectedVoyageId]);

  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push('LAPORAN OPERASIONAL MUATAN KAPAL & PENUMPANG - TOM CREWING');
    lines.push(`Tanggal Ekspor,${new Date().toLocaleString('id-ID')}`);
    lines.push('');

    if (reportScope === 'all' || reportScope === 'cargo') {
      lines.push('MANIFEST MUATAN KARGO');
      lines.push(
        'No Manifest,No Pelayaran,Kapal,Pengirim,Penerima,Deskripsi,Kategori,Berat (Ton),Volume (CBM),Ongkos Muat (IDR),Status'
      );
      for (const c of filteredCargo) {
        const row = [
          c.manifestNo,
          c.voyageNo,
          c.vesselName,
          c.shipperName,
          c.consigneeName,
          c.cargoDescription,
          c.category,
          c.weightTons,
          c.volumeCbm,
          c.freightCost,
          c.status,
        ].map((val) => `"${String(val).replace(/"/g, '""')}"`);
        lines.push(row.join(','));
      }
      lines.push('');
    }

    if (reportScope === 'all' || reportScope === 'passengers') {
      lines.push('MANIFEST PENUMPANG KAPAL');
      lines.push(
        'No Tiket,No Pelayaran,Kapal,Nama Penumpang,NIK/Paspor,Kelas,Kabin/Kursi,Tarif Tiket (IDR),Status Boarding'
      );
      for (const p of filteredPassengers) {
        const row = [
          p.ticketNo,
          p.voyageNo,
          p.vesselName,
          p.passengerName,
          p.identityNo,
          p.cabinClass,
          p.seatOrCabin,
          p.ticketFare,
          p.boardingStatus,
        ].map((val) => `"${String(val).replace(/"/g, '""')}"`);
        lines.push(row.join(','));
      }
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-tom-crewing-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Filter & Export Controls */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setReportScope('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                reportScope === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua Laporan
            </button>
            <button
              type="button"
              onClick={() => setReportScope('cargo')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                reportScope === 'cargo'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Khusus Muatan
            </button>
            <button
              type="button"
              onClick={() => setReportScope('passengers')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                reportScope === 'passengers'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Khusus Penumpang
            </button>
          </div>

          <select
            value={selectedVoyageId}
            onChange={(e) => setSelectedVoyageId(e.target.value)}
            aria-label="Filter pelayaran"
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          >
            <option value="ALL">Semua Jadwal Pelayaran</option>
            {voyages.map((v) => (
              <option key={v.id} value={v.id}>
                {v.voyageNo} · {v.vesselName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            Unduh CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            Cetak Laporan
          </button>
        </div>
      </div>

      {/* Print Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-5 border-b border-slate-200 mb-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Laporan Rekapitulasi Muatan Kapal &amp; Penumpang — TOM CREWING
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Dicetak / Disinkronkan:{' '}
              <span className="font-mono">{new Date().toLocaleString('id-ID')}</span>
            </p>
          </div>
          <div className="text-xs text-slate-600 font-mono">
            Filter:{' '}
            {selectedVoyageId === 'ALL'
              ? 'Seluruh Pelayaran'
              : voyages.find((v) => v.id === selectedVoyageId)?.voyageNo || selectedVoyageId}
          </div>
        </div>

        {/* Summary KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 mb-1">Total Tonase Muatan</p>
            <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
              {formatNumber(summary.totalTons, 1)} Ton
            </p>
            <p className="text-xs text-slate-500 mt-1 font-mono">
              {formatNumber(summary.totalCbm, 1)} CBM
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 mb-1">Penumpang Aktif</p>
            <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
              {summary.activePassengers} Orang
            </p>
            <p className="text-xs text-slate-500 mt-1">
              dari {filteredPassengers.length} tiket tercatat
            </p>
          </div>
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
            <p className="text-xs text-slate-500 mb-1">Pendapatan Muatan</p>
            <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
              {formatRupiah(summary.cargoRevenue)}
            </p>
            <p className="text-xs text-slate-500 mt-1">{filteredCargo.length} manifest kargo</p>
          </div>
          <div className="p-4 rounded-lg bg-sky-50 border border-sky-200">
            <p className="text-xs text-sky-800 mb-1 font-medium">Total Pendapatan Gabungan</p>
            <p className="font-mono text-xl font-bold text-sky-900 tabular-nums">
              {formatRupiah(summary.totalRevenue)}
            </p>
            <p className="text-xs text-sky-700 mt-1">
              Tiket: {formatRupiah(summary.passengerRevenue)}
            </p>
          </div>
        </div>

        {/* Rekap per Pelayaran */}
        <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
          Ringkasan Utilisasi &amp; Pendapatan per Pelayaran
        </h3>
        <div className="overflow-x-auto border border-slate-200 rounded-lg mb-8">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">Pelayaran</th>
                <th className="py-2.5 px-4">Kapal &amp; Rute</th>
                <th className="py-2.5 px-4 text-right">Muatan (Ton)</th>
                <th className="py-2.5 px-4 text-right">Util. Kargo</th>
                <th className="py-2.5 px-4 text-right">Penumpang</th>
                <th className="py-2.5 px-4 text-right">Util. Penumpang</th>
                <th className="py-2.5 px-4 text-right">Total Pendapatan</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {voyageBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Tidak ada data pelayaran untuk dilaporkan.
                  </td>
                </tr>
              ) : (
                voyageBreakdown.map((row) => (
                  <tr key={row.voyage.id}>
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                      {row.voyage.voyageNo}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900">{row.voyage.vesselName}</div>
                      <div className="text-slate-500">
                        {row.voyage.originPort} &rarr; {row.voyage.destinationPort}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right tabular-nums">
                      {formatNumber(row.tons, 1)} ({row.cargoCount})
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right tabular-nums text-slate-700">
                      {formatNumber(row.cargoLoadPct, 1)}%
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right tabular-nums">
                      {row.paxCount}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right tabular-nums text-slate-700">
                      {formatNumber(row.paxLoadPct, 1)}%
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                      {formatRupiah(row.totalRev)}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusBadge status={row.voyage.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Detailed Cargo Table */}
        {(reportScope === 'all' || reportScope === 'cargo') && (
          <div className="mb-8">
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
              Rincian Manifest Muatan Kargo ({filteredCargo.length})
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">No. Manifest</th>
                    <th className="py-2.5 px-4">Pelayaran</th>
                    <th className="py-2.5 px-4">Pengirim / Penerima</th>
                    <th className="py-2.5 px-4">Kategori &amp; Deskripsi</th>
                    <th className="py-2.5 px-4 text-right">Berat (Ton)</th>
                    <th className="py-2.5 px-4 text-right">Biaya (Rp)</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredCargo.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-500">
                        Tidak ada data muatan pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    filteredCargo.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 px-4 font-mono font-semibold text-slate-900">
                          {c.manifestNo}
                        </td>
                        <td className="py-2 px-4 font-mono text-slate-700">{c.voyageNo}</td>
                        <td className="py-2 px-4 text-slate-700">
                          {c.shipperName} &rarr; {c.consigneeName}
                        </td>
                        <td className="py-2 px-4 text-slate-700">
                          {c.category} · {c.cargoDescription}
                        </td>
                        <td className="py-2 px-4 font-mono text-right tabular-nums">
                          {formatNumber(c.weightTons, 1)}
                        </td>
                        <td className="py-2 px-4 font-mono text-right tabular-nums">
                          {formatRupiah(c.freightCost)}
                        </td>
                        <td className="py-2 px-4">
                          <StatusBadge status={c.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Detailed Passenger Table */}
        {(reportScope === 'all' || reportScope === 'passengers') && (
          <div>
            <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
              Rincian Manifest Penumpang ({filteredPassengers.length})
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-4">No. Tiket</th>
                    <th className="py-2.5 px-4">Pelayaran</th>
                    <th className="py-2.5 px-4">Nama Penumpang</th>
                    <th className="py-2.5 px-4">NIK / Paspor</th>
                    <th className="py-2.5 px-4">Kelas / Kabin</th>
                    <th className="py-2.5 px-4 text-right">Tarif (Rp)</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredPassengers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-500">
                        Tidak ada data penumpang pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    filteredPassengers.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2 px-4 font-mono font-semibold text-slate-900">
                          {p.ticketNo}
                        </td>
                        <td className="py-2 px-4 font-mono text-slate-700">{p.voyageNo}</td>
                        <td className="py-2 px-4 font-medium text-slate-900">{p.passengerName}</td>
                        <td className="py-2 px-4 font-mono text-slate-600">{p.identityNo}</td>
                        <td className="py-2 px-4 text-slate-700">
                          {p.cabinClass} ({p.seatOrCabin})
                        </td>
                        <td className="py-2 px-4 font-mono text-right tabular-nums">
                          {formatRupiah(p.ticketFare)}
                        </td>
                        <td className="py-2 px-4">
                          <StatusBadge status={p.boardingStatus} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
