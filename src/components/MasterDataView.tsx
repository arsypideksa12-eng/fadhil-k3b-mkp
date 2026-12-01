import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  CrewInput,
  PortInput,
  VesselInput,
} from '../hooks/useMaritimeData';
import {
  CrewMember,
  CrewRank,
  CrewStatus,
  formatNumber,
  Port,
  PortStatus,
  PortTerminalType,
  Vessel,
  VesselStatus,
  VesselType,
} from '../types/maritime';
import { ConfirmModal } from './ConfirmModal';
import { StatusBadge } from './StatusBadge';

type MasterTab = 'vessels' | 'ports' | 'crew';

interface MasterDataViewProps {
  activeTab: MasterTab;
  vessels: Vessel[];
  ports: Port[];
  crew: CrewMember[];
  loading: boolean;
  onTabChange: (tab: MasterTab) => void;
  onSaveVessel: (input: VesselInput, editId?: string) => Promise<void>;
  onDeleteVessel: (id: string) => Promise<void>;
  onSavePort: (input: PortInput, editId?: string) => Promise<void>;
  onDeletePort: (id: string) => Promise<void>;
  onSaveCrew: (input: CrewInput, editId?: string) => Promise<void>;
  onDeleteCrew: (id: string) => Promise<void>;
}

const VESSEL_TYPES: VesselType[] = ['Kargo', 'Penumpang', 'Ro-Ro', 'Kontainer'];
const VESSEL_STATUSES: VesselStatus[] = ['Beroperasi', 'Sandar', 'Perawatan'];
const PORT_TYPES: PortTerminalType[] = ['Utama', 'Penumpang', 'Kargo', 'Pengumpan'];
const PORT_STATUSES: PortStatus[] = ['Aktif', 'Terbatas', 'Tutup'];
const CREW_RANKS: CrewRank[] = ['Nakhoda', 'Mualim I', 'KKM', 'Masinis', 'Juru Mudi', 'ABK', 'Purser'];
const CREW_STATUSES: CrewStatus[] = ['Bertugas', 'Siap Layar', 'Cuti'];

export const MasterDataView: React.FC<MasterDataViewProps> = ({
  activeTab,
  vessels,
  ports,
  crew,
  loading,
  onTabChange,
  onSaveVessel,
  onDeleteVessel,
  onSavePort,
  onDeletePort,
  onSaveCrew,
  onDeleteCrew,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Edit IDs
  const [editId, setEditId] = useState<string | undefined>(undefined);

  // Vessel Form State
  const [vesselForm, setVesselForm] = useState<VesselInput>({
    code: '',
    name: '',
    vesselType: 'Ro-Ro',
    imoNumber: '',
    captainName: '',
    maxCargoTons: 1500,
    maxPassengers: 400,
    status: 'Beroperasi',
  });

  // Port Form State
  const [portForm, setPortForm] = useState<PortInput>({
    code: '',
    name: '',
    city: '',
    province: '',
    terminalType: 'Utama',
    status: 'Aktif',
  });

  // Crew Form State
  const [crewForm, setCrewForm] = useState<CrewInput>({
    crewCode: '',
    fullName: '',
    rank: 'Nakhoda',
    vesselId: '',
    vesselName: '',
    certificateNo: '',
    status: 'Bertugas',
  });

  const handleTabSwitch = (tab: MasterTab) => {
    setSearch('');
    setStatusFilter('Semua');
    onTabChange(tab);
  };

  const openCreateModal = () => {
    setEditId(undefined);
    setFormError(null);
    if (activeTab === 'vessels') {
      setVesselForm({
        code: `KM-TOM-0${vessels.length + 1}`,
        name: '',
        vesselType: 'Ro-Ro',
        imoNumber: 'IMO-',
        captainName: '',
        maxCargoTons: 2000,
        maxPassengers: 500,
        status: 'Beroperasi',
      });
    } else if (activeTab === 'ports') {
      setPortForm({
        code: '',
        name: '',
        city: '',
        province: '',
        terminalType: 'Utama',
        status: 'Aktif',
      });
    } else {
      const defaultVessel = vessels[0];
      setCrewForm({
        crewCode: `CRW-${100 + crew.length + 1}`,
        fullName: '',
        rank: 'ABK',
        vesselId: defaultVessel?.id || '',
        vesselName: defaultVessel?.name || '',
        certificateNo: '',
        status: 'Bertugas',
      });
    }
    setModalOpen(true);
  };

  const openEditVessel = (v: Vessel) => {
    setEditId(v.id);
    setFormError(null);
    setVesselForm({
      code: v.code,
      name: v.name,
      vesselType: v.vesselType,
      imoNumber: v.imoNumber,
      captainName: v.captainName,
      maxCargoTons: v.maxCargoTons,
      maxPassengers: v.maxPassengers,
      status: v.status,
    });
    setModalOpen(true);
  };

  const openEditPort = (p: Port) => {
    setEditId(p.id);
    setFormError(null);
    setPortForm({
      code: p.code,
      name: p.name,
      city: p.city,
      province: p.province,
      terminalType: p.terminalType,
      status: p.status,
    });
    setModalOpen(true);
  };

  const openEditCrew = (c: CrewMember) => {
    setEditId(c.id);
    setFormError(null);
    setCrewForm({
      crewCode: c.crewCode,
      fullName: c.fullName,
      rank: c.rank,
      vesselId: c.vesselId,
      vesselName: c.vesselName,
      certificateNo: c.certificateNo,
      status: c.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      if (activeTab === 'vessels') {
        await onSaveVessel(vesselForm, editId);
      } else if (activeTab === 'ports') {
        await onSavePort(portForm, editId);
      } else {
        if (!crewForm.vesselId) {
          throw new Error('Pilih kapal penugasan terlebih dahulu (tambahkan Master Kapal jika kosong).');
        }
        await onSaveCrew(crewForm, editId);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan data.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (activeTab === 'vessels') await onDeleteVessel(deleteTarget.id);
      else if (activeTab === 'ports') await onDeletePort(deleteTarget.id);
      else await onDeleteCrew(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const filteredVessels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vessels.filter((v) => {
      const matchStatus = statusFilter === 'Semua' || v.status === statusFilter;
      const matchSearch =
        !q ||
        v.code.toLowerCase().includes(q) ||
        v.name.toLowerCase().includes(q) ||
        v.captainName.toLowerCase().includes(q) ||
        v.imoNumber.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [vessels, search, statusFilter]);

  const filteredPorts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ports.filter((p) => {
      const matchStatus = statusFilter === 'Semua' || p.status === statusFilter;
      const matchSearch =
        !q ||
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.province.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [ports, search, statusFilter]);

  const filteredCrew = useMemo(() => {
    const q = search.trim().toLowerCase();
    return crew.filter((c) => {
      const matchStatus = statusFilter === 'Semua' || c.status === statusFilter;
      const matchSearch =
        !q ||
        c.crewCode.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.rank.toLowerCase().includes(q) ||
        c.vesselName.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [crew, search, statusFilter]);

  const statusOptions =
    activeTab === 'vessels'
      ? ['Semua', ...VESSEL_STATUSES]
      : activeTab === 'ports'
      ? ['Semua', ...PORT_STATUSES]
      : ['Semua', ...CREW_STATUSES];

  const primaryActionLabel =
    activeTab === 'vessels'
      ? 'Tambah Kapal'
      : activeTab === 'ports'
      ? 'Tambah Pelabuhan'
      : 'Tambah Awak Kapal';

  return (
    <div className="space-y-5">
      {/* Sub-navigation & Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => handleTabSwitch('vessels')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'vessels'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Data Kapal ({vessels.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('ports')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'ports'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Data Pelabuhan ({ports.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('crew')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'crew'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Data Awak Kapal ({crew.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode atau nama..."
              className="w-full sm:w-60 pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600 focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {statusOptions.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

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

      {/* Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'vessels' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Nama Kapal</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4">No. IMO</th>
                  <th className="py-3 px-4">Nakhoda</th>
                  <th className="py-3 px-4 text-right">Kap. Muatan (Ton)</th>
                  <th className="py-3 px-4 text-right">Kap. Penumpang</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      Memuat data kapal secara real-time...
                    </td>
                  </tr>
                ) : filteredVessels.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-slate-500">
                      Tidak ada data kapal yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredVessels.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {v.code}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{v.name}</td>
                      <td className="py-2.5 px-4 text-slate-600">{v.vesselType}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">{v.imoNumber}</td>
                      <td className="py-2.5 px-4 text-slate-700">{v.captainName}</td>
                      <td className="py-2.5 px-4 font-mono text-right tabular-nums text-slate-900">
                        {formatNumber(v.maxCargoTons)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right tabular-nums text-slate-900">
                        {formatNumber(v.maxPassengers)}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={v.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditVessel(v)}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md transition-colors"
                          title="Ubah Kapal"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: v.id, label: `${v.code} — ${v.name}` })}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-red-600 rounded-md transition-colors ml-1"
                          title="Hapus Kapal"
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

          {activeTab === 'ports' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">Nama Pelabuhan</th>
                  <th className="py-3 px-4">Kota</th>
                  <th className="py-3 px-4">Provinsi</th>
                  <th className="py-3 px-4">Tipe Terminal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      Memuat data pelabuhan secara real-time...
                    </td>
                  </tr>
                ) : filteredPorts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      Tidak ada data pelabuhan yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredPorts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {p.code}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{p.name}</td>
                      <td className="py-2.5 px-4 text-slate-700">{p.city}</td>
                      <td className="py-2.5 px-4 text-slate-600">{p.province}</td>
                      <td className="py-2.5 px-4 text-slate-700">{p.terminalType}</td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditPort(p)}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md transition-colors"
                          title="Ubah Pelabuhan"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ id: p.id, label: `${p.code} — ${p.name}` })}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-red-600 rounded-md transition-colors ml-1"
                          title="Hapus Pelabuhan"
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

          {activeTab === 'crew' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kode Awak</th>
                  <th className="py-3 px-4">Nama Lengkap</th>
                  <th className="py-3 px-4">Jabatan</th>
                  <th className="py-3 px-4">Kapal Penugasan</th>
                  <th className="py-3 px-4">No. Sertifikat</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      Memuat data awak kapal secara real-time...
                    </td>
                  </tr>
                ) : filteredCrew.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-500">
                      Tidak ada data awak kapal yang cocok.
                    </td>
                  </tr>
                ) : (
                  filteredCrew.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {c.crewCode}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">{c.fullName}</td>
                      <td className="py-2.5 px-4 text-slate-700">{c.rank}</td>
                      <td className="py-2.5 px-4 text-slate-700">{c.vesselName}</td>
                      <td className="py-2.5 px-4 font-mono text-slate-600">{c.certificateNo}</td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEditCrew(c)}
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-sky-700 rounded-md transition-colors"
                          title="Ubah Awak Kapal"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteTarget({ id: c.id, label: `${c.crewCode} — ${c.fullName}` })
                          }
                          className="inline-flex items-center p-1.5 text-slate-500 hover:text-red-600 rounded-md transition-colors ml-1"
                          title="Hapus Awak Kapal"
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
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 mb-5">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editId ? `Ubah ${primaryActionLabel.replace('Tambah ', '')}` : primaryActionLabel}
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
              {activeTab === 'vessels' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kode Kapal
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={vesselForm.code}
                        onChange={(e) => setVesselForm({ ...vesselForm, code: e.target.value })}
                        placeholder="KM-TOM-01"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nomor IMO
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={32}
                        value={vesselForm.imoNumber}
                        onChange={(e) =>
                          setVesselForm({ ...vesselForm, imoNumber: e.target.value })
                        }
                        placeholder="IMO-9842101"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Kapal
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={vesselForm.name}
                      onChange={(e) => setVesselForm({ ...vesselForm, name: e.target.value })}
                      placeholder="KM Tom Nusantara"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jenis Kapal
                      </label>
                      <select
                        value={vesselForm.vesselType}
                        onChange={(e) =>
                          setVesselForm({
                            ...vesselForm,
                            vesselType: e.target.value as VesselType,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {VESSEL_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Status Operasional
                      </label>
                      <select
                        value={vesselForm.status}
                        onChange={(e) =>
                          setVesselForm({
                            ...vesselForm,
                            status: e.target.value as VesselStatus,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {VESSEL_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Nakhoda
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={vesselForm.captainName}
                      onChange={(e) =>
                        setVesselForm({ ...vesselForm, captainName: e.target.value })
                      }
                      placeholder="Capt. Hendra Wijaya"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kapasitas Muatan (Ton)
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={1000000}
                        step="0.1"
                        value={vesselForm.maxCargoTons}
                        onChange={(e) =>
                          setVesselForm({
                            ...vesselForm,
                            maxCargoTons: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kapasitas Penumpang
                      </label>
                      <input
                        type="number"
                        required
                        min={0}
                        max={50000}
                        value={vesselForm.maxPassengers}
                        onChange={(e) =>
                          setVesselForm({
                            ...vesselForm,
                            maxPassengers: Number(e.target.value),
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'ports' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kode Pelabuhan
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={16}
                        value={portForm.code}
                        onChange={(e) => setPortForm({ ...portForm, code: e.target.value })}
                        placeholder="IDTPP"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Tipe Terminal
                      </label>
                      <select
                        value={portForm.terminalType}
                        onChange={(e) =>
                          setPortForm({
                            ...portForm,
                            terminalType: e.target.value as PortTerminalType,
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {PORT_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Pelabuhan
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={portForm.name}
                      onChange={(e) => setPortForm({ ...portForm, name: e.target.value })}
                      placeholder="Pelabuhan Tanjung Priok"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Kota</label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={portForm.city}
                        onChange={(e) => setPortForm({ ...portForm, city: e.target.value })}
                        placeholder="Jakarta Utara"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Provinsi
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={portForm.province}
                        onChange={(e) => setPortForm({ ...portForm, province: e.target.value })}
                        placeholder="DKI Jakarta"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Status Pelabuhan
                    </label>
                    <select
                      value={portForm.status}
                      onChange={(e) =>
                        setPortForm({
                          ...portForm,
                          status: e.target.value as PortStatus,
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                    >
                      {PORT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {activeTab === 'crew' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Kode Awak
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={crewForm.crewCode}
                        onChange={(e) => setCrewForm({ ...crewForm, crewCode: e.target.value })}
                        placeholder="CRW-101"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Jabatan
                      </label>
                      <select
                        value={crewForm.rank}
                        onChange={(e) =>
                          setCrewForm({ ...crewForm, rank: e.target.value as CrewRank })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {CREW_RANKS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nama Lengkap Awak
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={crewForm.fullName}
                      onChange={(e) => setCrewForm({ ...crewForm, fullName: e.target.value })}
                      placeholder="Budi Santoso"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Kapal Penugasan
                    </label>
                    <select
                      required
                      value={crewForm.vesselId}
                      onChange={(e) => {
                        const selected = vessels.find((v) => v.id === e.target.value);
                        setCrewForm({
                          ...crewForm,
                          vesselId: e.target.value,
                          vesselName: selected?.name || '',
                        });
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                    >
                      <option value="">-- Pilih Kapal --</option>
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
                        Nomor Sertifikat Pelaut
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={crewForm.certificateNo}
                        onChange={(e) =>
                          setCrewForm({ ...crewForm, certificateNo: e.target.value })
                        }
                        placeholder="ANT-I-2025-1102"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Status Tugas
                      </label>
                      <select
                        value={crewForm.status}
                        onChange={(e) =>
                          setCrewForm({ ...crewForm, status: e.target.value as CrewStatus })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {CREW_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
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
                  {submitting ? 'Menyimpan...' : editId ? 'Simpan Perubahan' : 'Simpan Data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Konfirmasi Hapus Master Data"
        description={`Apakah Anda yakin ingin menghapus "${deleteTarget?.label || ''}"? Perubahan ini akan langsung tersinkronisasi di semua perangkat.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
};
