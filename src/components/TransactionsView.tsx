import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { CargoInput, PassengerInput, VoyageInput } from '../hooks/useMaritimeData';
import {
  BoardingStatus,
  CabinClass,
  CargoCategory,
  CargoManifest,
  CargoStatus,
  formatNumber,
  formatRupiah,
  PassengerManifest,
  Port,
  Vessel,
  Voyage,
  VoyageStatus,
} from '../types/maritime';
import { ConfirmModal } from './ConfirmModal';
import { StatusBadge } from './StatusBadge';

type TxTab = 'voyages' | 'cargo' | 'passengers';

interface TransactionsViewProps {
  activeTab: TxTab;
  vessels: Vessel[];
  ports: Port[];
  voyages: Voyage[];
  cargoManifests: CargoManifest[];
  passengerManifests: PassengerManifest[];
  loading: boolean;
  onTabChange: (tab: TxTab) => void;
  onSaveVoyage: (input: VoyageInput, editId?: string) => Promise<void>;
  onDeleteVoyage: (id: string) => Promise<void>;
  onSaveCargo: (input: CargoInput, editId?: string) => Promise<void>;
  onDeleteCargo: (id: string) => Promise<void>;
  onSavePassenger: (input: PassengerInput, editId?: string) => Promise<void>;
  onDeletePassenger: (id: string) => Promise<void>;
}

const VOYAGE_STATUSES: VoyageStatus[] = [
  'Terjadwal',
  'Muat Barang',
  'Berlayar',
  'Tiba',
  'Dibatalkan',
];
const CARGO_CATEGORIES: CargoCategory[] = [
  'Kontainer',
  'Curah Kering',
  'Kendaraan',
  'Logistik Dingin',
  'General Cargo',
];
const CARGO_STATUSES: CargoStatus[] = [
  'Menunggu Muat',
  'Dimuat',
  'Dalam Pelayaran',
  'Bongkar',
  'Selesai',
];
const CABIN_CLASSES: CabinClass[] = ['Ekonomi', 'Bisnis', 'VIP', 'Dek'];
const BOARDING_STATUSES: BoardingStatus[] = [
  'Terdaftar',
  'Check-In',
  'Naik Kapal',
  'Turun',
  'Batal',
];

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  activeTab,
  vessels,
  ports,
  voyages,
  cargoManifests,
  passengerManifests,
  loading,
  onTabChange,
  onSaveVoyage,
  onDeleteVoyage,
  onSaveCargo,
  onDeleteCargo,
  onSavePassenger,
  onDeletePassenger,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);

  const [voyageForm, setVoyageForm] = useState<VoyageInput>({
    voyageNo: '',
    vesselId: '',
    vesselName: '',
    originPort: '',
    destinationPort: '',
    departureDate: '',
    arrivalDate: '',
    status: 'Terjadwal',
  });

  const [cargoForm, setCargoForm] = useState<CargoInput>({
    manifestNo: '',
    voyageId: '',
    voyageNo: '',
    vesselName: '',
    shipperName: '',
    consigneeName: '',
    cargoDescription: '',
    category: 'Kontainer',
    weightTons: 10,
    volumeCbm: 20,
    freightCost: 5000000,
    status: 'Menunggu Muat',
  });

  const [passengerForm, setPassengerForm] = useState<PassengerInput>({
    ticketNo: '',
    voyageId: '',
    voyageNo: '',
    vesselName: '',
    passengerName: '',
    identityNo: '',
    cabinClass: 'Ekonomi',
    seatOrCabin: '',
    ticketFare: 350000,
    boardingStatus: 'Terdaftar',
  });

  const handleTabSwitch = (tab: TxTab) => {
    setSearch('');
    setStatusFilter('Semua');
    onTabChange(tab);
  };

  const openCreateModal = () => {
    setEditId(undefined);
    setFormError(null);
    if (activeTab === 'voyages') {
      const defaultVessel = vessels[0];
      const origin = ports[0]?.name || 'Pelabuhan Tanjung Priok';
      const dest = ports[1]?.name || 'Pelabuhan Tanjung Perak';
      setVoyageForm({
        voyageNo: `VOY-2026-${1101 + voyages.length}`,
        vesselId: defaultVessel?.id || '',
        vesselName: defaultVessel?.name || '',
        originPort: origin,
        destinationPort: dest,
        departureDate: '2026-12-05 08:00',
        arrivalDate: '2026-12-06 16:00',
        status: 'Terjadwal',
      });
    } else if (activeTab === 'cargo') {
      const defaultVoyage = voyages[0];
      setCargoForm({
        manifestNo: `CRG-2026-${String(cargoManifests.length + 1).padStart(3, '0')}`,
        voyageId: defaultVoyage?.id || '',
        voyageNo: defaultVoyage?.voyageNo || '',
        vesselName: defaultVoyage?.vesselName || '',
        shipperName: '',
        consigneeName: '',
        cargoDescription: '',
        category: 'Kontainer',
        weightTons: 15,
        volumeCbm: 32,
        freightCost: 12000000,
        status: 'Menunggu Muat',
      });
    } else {
      const defaultVoyage = voyages[0];
      setPassengerForm({
        ticketNo: `TKT-2026-${String(passengerManifests.length + 1).padStart(3, '0')}`,
        voyageId: defaultVoyage?.id || '',
        voyageNo: defaultVoyage?.voyageNo || '',
        vesselName: defaultVoyage?.vesselName || '',
        passengerName: '',
        identityNo: '',
        cabinClass: 'Ekonomi',
        seatOrCabin: `EKO-${passengerManifests.length + 11}`,
        ticketFare: 450000,
        boardingStatus: 'Terdaftar',
      });
    }
    setModalOpen(true);
  };

  const openEditVoyage = (v: Voyage) => {
    setEditId(v.id);
    setFormError(null);
    setVoyageForm({
      voyageNo: v.voyageNo,
      vesselId: v.vesselId,
      vesselName: v.vesselName,
      originPort: v.originPort,
      destinationPort: v.destinationPort,
      departureDate: v.departureDate,
      arrivalDate: v.arrivalDate,
      status: v.status,
    });
    setModalOpen(true);
  };

  const openEditCargo = (c: CargoManifest) => {
    setEditId(c.id);
    setFormError(null);
    setCargoForm({
      manifestNo: c.manifestNo,
      voyageId: c.voyageId,
      voyageNo: c.voyageNo,
      vesselName: c.vesselName,
      shipperName: c.shipperName,
      consigneeName: c.consigneeName,
      cargoDescription: c.cargoDescription,
      category: c.category,
      weightTons: c.weightTons,
      volumeCbm: c.volumeCbm,
      freightCost: c.freightCost,
      status: c.status,
    });
    setModalOpen(true);
  };

  const openEditPassenger = (p: PassengerManifest) => {
    setEditId(p.id);
    setFormError(null);
    setPassengerForm({
      ticketNo: p.ticketNo,
      voyageId: p.voyageId,
      voyageNo: p.voyageNo,
      vesselName: p.vesselName,
      passengerName: p.passengerName,
      identityNo: p.identityNo,
      cabinClass: p.cabinClass,
      seatOrCabin: p.seatOrCabin,
      ticketFare: p.ticketFare,
      boardingStatus: p.boardingStatus,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (activeTab === 'voyages') {
        if (!voyageForm.vesselId) {
          throw new Error('Pilih kapal dari Master Data Kapal terlebih dahulu.');
        }
        await onSaveVoyage(voyageForm, editId);
      } else if (activeTab === 'cargo') {
        if (!cargoForm.voyageId) {
          throw new Error('Pilih jadwal pelayaran terlebih dahulu.');
        }
        await onSaveCargo(cargoForm, editId);
      } else {
        if (!passengerForm.voyageId) {
          throw new Error('Pilih jadwal pelayaran terlebih dahulu.');
        }
        await onSavePassenger(passengerForm, editId);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (activeTab === 'voyages') await onDeleteVoyage(deleteTarget.id);
      else if (activeTab === 'cargo') await onDeleteCargo(deleteTarget.id);
      else await onDeletePassenger(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredVoyages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return voyages.filter((v) => {
      const matchStatus = statusFilter === 'Semua' || v.status === statusFilter;
      const matchSearch =
        !q ||
        v.voyageNo.toLowerCase().includes(q) ||
        v.vesselName.toLowerCase().includes(q) ||
        v.originPort.toLowerCase().includes(q) ||
        v.destinationPort.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [voyages, search, statusFilter]);

  const filteredCargo = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cargoManifests.filter((c) => {
      const matchStatus = statusFilter === 'Semua' || c.status === statusFilter;
      const matchSearch =
        !q ||
        c.manifestNo.toLowerCase().includes(q) ||
        c.voyageNo.toLowerCase().includes(q) ||
        c.vesselName.toLowerCase().includes(q) ||
        c.shipperName.toLowerCase().includes(q) ||
        c.cargoDescription.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [cargoManifests, search, statusFilter]);

  const filteredPassengers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return passengerManifests.filter((p) => {
      const matchStatus = statusFilter === 'Semua' || p.boardingStatus === statusFilter;
      const matchSearch =
        !q ||
        p.ticketNo.toLowerCase().includes(q) ||
        p.passengerName.toLowerCase().includes(q) ||
        p.identityNo.toLowerCase().includes(q) ||
        p.voyageNo.toLowerCase().includes(q) ||
        p.vesselName.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [passengerManifests, search, statusFilter]);

  const statusOptions =
    activeTab === 'voyages'
      ? ['Semua', ...VOYAGE_STATUSES]
      : activeTab === 'cargo'
      ? ['Semua', ...CARGO_STATUSES]
      : ['Semua', ...BOARDING_STATUSES];

  const primaryActionLabel =
    activeTab === 'voyages'
      ? 'Buat Jadwal Pelayaran'
      : activeTab === 'cargo'
      ? 'Catat Manifest Muatan'
      : 'Tambah Penumpang';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => handleTabSwitch('voyages')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'voyages'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Jadwal Pelayaran ({voyages.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('cargo')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'cargo'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Manifest Muatan ({cargoManifests.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('passengers')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'passengers'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Manifest Penumpang ({passengerManifests.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nomor, nama, kapal..."
              className="w-full sm:w-56 pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600 focus:bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status"
            className="px-3 py-2 text-xs font-medium bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
          >
            {statusOptions.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {primaryActionLabel}
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'voyages' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">No. Pelayaran</th>
                  <th className="py-3 px-4">Kapal</th>
                  <th className="py-3 px-4">Pelabuhan Asal</th>
                  <th className="py-3 px-4">Pelabuhan Tujuan</th>
                  <th className="py-3 px-4">Berangkat</th>
                  <th className="py-3 px-4">Estimasi Tiba</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Memuat jadwal pelayaran real-time...
                    </td>
                  </tr>
                ) : filteredVoyages.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Belum ada jadwal pelayaran.
                    </td>
                  </tr>
                ) : (
                  filteredVoyages.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {v.voyageNo}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{v.vesselName}</td>
                      <td className="py-2.5 px-4 text-slate-700">{v.originPort}</td>
                      <td className="py-2.5 px-4 text-slate-700">{v.destinationPort}</td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {v.departureDate}
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {v.arrivalDate}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={v.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditVoyage(v)}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md"
                          title="Ubah Pelayaran"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ id: v.id, label: `${v.voyageNo} (${v.vesselName})` })
                          }
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-red-600 rounded-md ml-1"
                          title="Hapus Pelayaran"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'cargo' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">No. Manifest</th>
                  <th className="py-3 px-4">Pelayaran / Kapal</th>
                  <th className="py-3 px-4">Pengirim &rarr; Penerima</th>
                  <th className="py-3 px-4">Deskripsi Muatan</th>
                  <th className="py-3 px-4 text-right">Berat (Ton)</th>
                  <th className="py-3 px-4 text-right">Vol (CBM)</th>
                  <th className="py-3 px-4 text-right">Ongkos Muat</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      Memuat manifest muatan real-time...
                    </td>
                  </tr>
                ) : filteredCargo.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      Belum ada transaksi muatan kargo.
                    </td>
                  </tr>
                ) : (
                  filteredCargo.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {c.manifestNo}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-mono text-slate-900">{c.voyageNo}</div>
                        <div className="text-slate-500">{c.vesselName}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">{c.shipperName}</div>
                        <div className="text-slate-500">&rarr; {c.consigneeName}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-slate-900 max-w-[210px] truncate">
                          {c.cargoDescription}
                        </div>
                        <div className="text-slate-500">{c.category}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right tabular-nums text-slate-900">
                        {formatNumber(c.weightTons, 1)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right tabular-nums text-slate-600">
                        {formatNumber(c.volumeCbm, 1)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatRupiah(c.freightCost)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditCargo(c)}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md"
                          title="Ubah Muatan"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              id: c.id,
                              label: `${c.manifestNo} — ${c.cargoDescription}`,
                            })
                          }
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-red-600 rounded-md ml-1"
                          title="Hapus Muatan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}

          {activeTab === 'passengers' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">No. Tiket</th>
                  <th className="py-3 px-4">Nama Penumpang</th>
                  <th className="py-3 px-4">NIK / Paspor</th>
                  <th className="py-3 px-4">Pelayaran / Kapal</th>
                  <th className="py-3 px-4">Kelas &amp; Kabin</th>
                  <th className="py-3 px-4 text-right">Tarif Tiket</th>
                  <th className="py-3 px-4">Status Boarding</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Memuat manifest penumpang real-time...
                    </td>
                  </tr>
                ) : filteredPassengers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-slate-500">
                      Belum ada data penumpang terdaftar.
                    </td>
                  </tr>
                ) : (
                  filteredPassengers.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {p.ticketNo}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{p.passengerName}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">{p.identityNo}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-mono text-slate-900">{p.voyageNo}</div>
                        <div className="text-slate-500">{p.vesselName}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="font-medium text-slate-900">{p.cabinClass}</span>
                        <span className="text-slate-400 mx-1">·</span>
                        <span className="font-mono text-slate-600">{p.seatOrCabin}</span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatRupiah(p.ticketFare)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={p.boardingStatus} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditPassenger(p)}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md"
                          title="Ubah Penumpang"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({
                              id: p.id,
                              label: `${p.ticketNo} — ${p.passengerName}`,
                            })
                          }
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-red-600 rounded-md ml-1"
                          title="Hapus Penumpang"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-xl w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-5">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editId ? `Ubah ${primaryActionLabel}` : primaryActionLabel}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
                aria-label="Tutup form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {activeTab === 'voyages' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor Pelayaran
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={voyageForm.voyageNo}
                        onChange={(e) =>
                          setVoyageForm({ ...voyageForm, voyageNo: e.target.value })
                        }
                        placeholder="VOY-2026-1101"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Status Pelayaran
                      </label>
                      <select
                        value={voyageForm.status}
                        onChange={(e) =>
                          setVoyageForm({
                            ...voyageForm,
                            status: e.target.value as VoyageStatus,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {VOYAGE_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kapal Berangkat
                    </label>
                    <select
                      required
                      value={voyageForm.vesselId}
                      onChange={(e) => {
                        const selected = vessels.find((v) => v.id === e.target.value);
                        setVoyageForm({
                          ...voyageForm,
                          vesselId: e.target.value,
                          vesselName: selected?.name || '',
                        });
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                    >
                      <option value="">-- Pilih Kapal dari Master Data --</option>
                      {vessels.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.code} · {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Pelabuhan Asal
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        list="port-options"
                        value={voyageForm.originPort}
                        onChange={(e) =>
                          setVoyageForm({ ...voyageForm, originPort: e.target.value })
                        }
                        placeholder="Tanjung Priok (Jakarta)"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Pelabuhan Tujuan
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        list="port-options"
                        value={voyageForm.destinationPort}
                        onChange={(e) =>
                          setVoyageForm({ ...voyageForm, destinationPort: e.target.value })
                        }
                        placeholder="Tanjung Perak (Surabaya)"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <datalist id="port-options">
                      {ports.map((p) => (
                        <option key={p.id} value={`${p.name} (${p.city})`} />
                      ))}
                    </datalist>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jadwal Berangkat
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={voyageForm.departureDate}
                        onChange={(e) =>
                          setVoyageForm({ ...voyageForm, departureDate: e.target.value })
                        }
                        placeholder="2026-12-05 08:00"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Estimasi Tiba
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={voyageForm.arrivalDate}
                        onChange={(e) =>
                          setVoyageForm({ ...voyageForm, arrivalDate: e.target.value })
                        }
                        placeholder="2026-12-06 16:00"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'cargo' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor Manifest
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={cargoForm.manifestNo}
                        onChange={(e) =>
                          setCargoForm({ ...cargoForm, manifestNo: e.target.value })
                        }
                        placeholder="CRG-2026-001"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jadwal Pelayaran
                      </label>
                      <select
                        required
                        value={cargoForm.voyageId}
                        onChange={(e) => {
                          const v = voyages.find((item) => item.id === e.target.value);
                          setCargoForm({
                            ...cargoForm,
                            voyageId: e.target.value,
                            voyageNo: v?.voyageNo || '',
                            vesselName: v?.vesselName || '',
                          });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        <option value="">-- Pilih Pelayaran --</option>
                        {voyages.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.voyageNo} · {v.vesselName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Pengirim (Shipper)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={cargoForm.shipperName}
                        onChange={(e) =>
                          setCargoForm({ ...cargoForm, shipperName: e.target.value })
                        }
                        placeholder="PT Logistik Nusantara"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Penerima (Consignee)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={cargoForm.consigneeName}
                        onChange={(e) =>
                          setCargoForm({ ...cargoForm, consigneeName: e.target.value })
                        }
                        placeholder="CV Sumber Makmur"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Deskripsi Muatan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={160}
                      value={cargoForm.cargoDescription}
                      onChange={(e) =>
                        setCargoForm({ ...cargoForm, cargoDescription: e.target.value })
                      }
                      placeholder="Kontainer 40ft Suku Cadang & Bahan Pangan"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kategori Muatan
                      </label>
                      <select
                        value={cargoForm.category}
                        onChange={(e) =>
                          setCargoForm({
                            ...cargoForm,
                            category: e.target.value as CargoCategory,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {CARGO_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Status Muatan
                      </label>
                      <select
                        value={cargoForm.status}
                        onChange={(e) =>
                          setCargoForm({
                            ...cargoForm,
                            status: e.target.value as CargoStatus,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {CARGO_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Berat (Ton)
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        step="0.1"
                        value={cargoForm.weightTons}
                        onChange={(e) =>
                          setCargoForm({ ...cargoForm, weightTons: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Volume (CBM)
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        step="0.1"
                        value={cargoForm.volumeCbm}
                        onChange={(e) =>
                          setCargoForm({ ...cargoForm, volumeCbm: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Ongkos Muat (Rp)
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        step="1000"
                        value={cargoForm.freightCost}
                        onChange={(e) =>
                          setCargoForm({ ...cargoForm, freightCost: Number(e.target.value) })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'passengers' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor Tiket
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={passengerForm.ticketNo}
                        onChange={(e) =>
                          setPassengerForm({ ...passengerForm, ticketNo: e.target.value })
                        }
                        placeholder="TKT-2026-001"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jadwal Pelayaran
                      </label>
                      <select
                        required
                        value={passengerForm.voyageId}
                        onChange={(e) => {
                          const v = voyages.find((item) => item.id === e.target.value);
                          setPassengerForm({
                            ...passengerForm,
                            voyageId: e.target.value,
                            voyageNo: v?.voyageNo || '',
                            vesselName: v?.vesselName || '',
                          });
                        }}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        <option value="">-- Pilih Pelayaran --</option>
                        {voyages.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.voyageNo} · {v.vesselName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nama Penumpang
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={passengerForm.passengerName}
                        onChange={(e) =>
                          setPassengerForm({ ...passengerForm, passengerName: e.target.value })
                        }
                        placeholder="Ahmad Fauzi Ramadhan"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        NIK / Nomor Paspor
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={passengerForm.identityNo}
                        onChange={(e) =>
                          setPassengerForm({ ...passengerForm, identityNo: e.target.value })
                        }
                        placeholder="3174051208900003"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kelas Kabin
                      </label>
                      <select
                        value={passengerForm.cabinClass}
                        onChange={(e) =>
                          setPassengerForm({
                            ...passengerForm,
                            cabinClass: e.target.value as CabinClass,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {CABIN_CLASSES.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor Kursi / Kabin
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={passengerForm.seatOrCabin}
                        onChange={(e) =>
                          setPassengerForm({ ...passengerForm, seatOrCabin: e.target.value })
                        }
                        placeholder="VIP-A04"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Tarif Tiket (Rp)
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        step="1000"
                        value={passengerForm.ticketFare}
                        onChange={(e) =>
                          setPassengerForm({
                            ...passengerForm,
                            ticketFare: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Status Boarding
                      </label>
                      <select
                        value={passengerForm.boardingStatus}
                        onChange={(e) =>
                          setPassengerForm({
                            ...passengerForm,
                            boardingStatus: e.target.value as BoardingStatus,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {BOARDING_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
                >
                  {submitting ? 'Menyimpan...' : editId ? 'Simpan Perubahan' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Transaksi"
        description={`Apakah Anda yakin ingin menghapus transaksi "${deleteTarget?.label || ''}"? Data akan terhapus secara real-time di semua perangkat.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
