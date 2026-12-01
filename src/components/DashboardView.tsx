import React, { useState } from 'react';
import { ArrowRight, Database, Package, Ship, Users } from 'lucide-react';
import {
  ActivePage,
  CargoManifest,
  CrewMember,
  formatNumber,
  formatRupiah,
  PassengerManifest,
  Port,
  Vessel,
  Voyage,
} from '../types/maritime';
import { StatusBadge } from './StatusBadge';

interface DashboardViewProps {
  vessels: Vessel[];
  ports: Port[];
  crew: CrewMember[];
  voyages: Voyage[];
  cargoManifests: CargoManifest[];
  passengerManifests: PassengerManifest[];
  loading: boolean;
  onNavigate: (page: ActivePage) => void;
  onSeedSampleData: () => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  vessels,
  ports,
  crew,
  voyages,
  cargoManifests,
  passengerManifests,
  loading,
  onNavigate,
  onSeedSampleData,
}) => {
  const [seeding, setSeeding] = useState(false);
  const [seedError, setSeedError] = useState<string | null>(null);

  const totalCargoTons = cargoManifests.reduce((sum, item) => sum + (item.weightTons || 0), 0);
  const totalCargoRevenue = cargoManifests.reduce((sum, item) => sum + (item.freightCost || 0), 0);
  const totalPassengerRevenue = passengerManifests.reduce(
    (sum, item) => sum + (item.ticketFare || 0),
    0
  );
  const totalRevenue = totalCargoRevenue + totalPassengerRevenue;
  const activeVessels = vessels.filter((v) => v.status === 'Beroperasi').length;
  const activeVoyages = voyages.filter(
    (v) => v.status === 'Berlayar' || v.status === 'Muat Barang' || v.status === 'Terjadwal'
  ).length;

  const isDatabaseEmpty =
    !loading &&
    vessels.length === 0 &&
    ports.length === 0 &&
    voyages.length === 0 &&
    cargoManifests.length === 0 &&
    passengerManifests.length === 0;

  const handleSeed = async () => {
    setSeeding(true);
    setSeedError(null);
    try {
      await onSeedSampleData();
    } catch (err) {
      setSeedError(err instanceof Error ? err.message : 'Gagal memuat data contoh.');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Empty Database Onboarding Banner */}
      {isDatabaseEmpty && (
        <div className="bg-white border border-sky-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
              Database Real-Time Siap Digunakan
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              Koleksi Firestore Anda masih kosong. Anda dapat langsung mengisi data master dan
              transaksi secara manual atau memuat paket data contoh operasional maritim Indonesia.
            </p>
            {seedError && <p className="text-xs text-red-700 mt-2">{seedError}</p>}
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Memuat Data...' : 'Muat Data Contoh Maritim'}
          </button>
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Armada Kapal</span>
            <Ship className="w-4 h-4 text-sky-700" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {vessels.length}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {activeVessels} beroperasi · {ports.length} pelabuhan · {crew.length} awak
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Jadwal Pelayaran</span>
            <ArrowRight className="w-4 h-4 text-sky-700" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {voyages.length}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {activeVoyages} pelayaran aktif atau terjadwal
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Total Muatan Kargo</span>
            <Package className="w-4 h-4 text-sky-700" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatNumber(totalCargoTons, 1)} <span className="text-sm font-normal">Ton</span>
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {cargoManifests.length} dokumen manifest muatan
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium mb-2">
            <span>Penumpang &amp; Pendapatan</span>
            <Users className="w-4 h-4 text-sky-700" />
          </div>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatRupiah(totalRevenue)}
          </p>
          <p className="text-xs text-slate-500 mt-1.5">
            {passengerManifests.length} penumpang terdaftar
          </p>
        </div>
      </div>

      {/* 2-Column Operational Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Voyages */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Jadwal Pelayaran Terbaru
              </h2>
              <p className="text-xs text-slate-500">Pembaruan rute dan status keberangkatan</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('voyages')}
              className="text-xs font-semibold text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0"
            >
              Kelola Pelayaran &rarr;
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4">No. Pelayaran</th>
                  <th className="py-2.5 px-4">Kapal &amp; Rute</th>
                  <th className="py-2.5 px-4">Berangkat</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      Menyinkronkan data dari cloud...
                    </td>
                  </tr>
                ) : voyages.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      Belum ada jadwal pelayaran tercatat.
                    </td>
                  </tr>
                ) : (
                  voyages.slice(0, 5).map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {v.voyageNo}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 text-xs">{v.vesselName}</div>
                        <div className="text-xs text-slate-500">
                          {v.originPort} &rarr; {v.destinationPort}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {v.departureDate}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <StatusBadge status={v.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent Cargo Manifests */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Manifest Muatan Terbaru
              </h2>
              <p className="text-xs text-slate-500">Ringkasan kargo dan biaya angkutan</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('cargo')}
              className="text-xs font-semibold text-sky-700 hover:text-sky-800 whitespace-nowrap shrink-0"
            >
              Kelola Muatan &rarr;
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-2.5 px-4">Manifest</th>
                  <th className="py-2.5 px-4">Deskripsi &amp; Pengirim</th>
                  <th className="py-2.5 px-4 text-right">Berat (Ton)</th>
                  <th className="py-2.5 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      Menyinkronkan data dari cloud...
                    </td>
                  </tr>
                ) : cargoManifests.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-xs text-slate-500">
                      Belum ada manifest muatan tercatat.
                    </td>
                  </tr>
                ) : (
                  cargoManifests.slice(0, 5).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                        {c.manifestNo}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 text-xs truncate max-w-[220px]">
                          {c.cargoDescription}
                        </div>
                        <div className="text-xs text-slate-500">
                          {c.shipperName} · {c.category}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-700 text-right tabular-nums whitespace-nowrap">
                        {formatNumber(c.weightTons, 1)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <StatusBadge status={c.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
