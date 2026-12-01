import { Timestamp } from 'firebase/firestore';

export type VesselType = 'Kargo' | 'Penumpang' | 'Ro-Ro' | 'Kontainer';
export type VesselStatus = 'Beroperasi' | 'Sandar' | 'Perawatan';

export type PortTerminalType = 'Utama' | 'Penumpang' | 'Kargo' | 'Pengumpan';
export type PortStatus = 'Aktif' | 'Terbatas' | 'Tutup';

export type CrewRank =
  | 'Nakhoda'
  | 'Mualim I'
  | 'KKM'
  | 'Masinis'
  | 'Juru Mudi'
  | 'ABK'
  | 'Purser';
export type CrewStatus = 'Bertugas' | 'Siap Layar' | 'Cuti';

export type VoyageStatus =
  | 'Terjadwal'
  | 'Muat Barang'
  | 'Berlayar'
  | 'Tiba'
  | 'Dibatalkan';

export type CargoCategory =
  | 'Kontainer'
  | 'Curah Kering'
  | 'Kendaraan'
  | 'Logistik Dingin'
  | 'General Cargo';
export type CargoStatus =
  | 'Menunggu Muat'
  | 'Dimuat'
  | 'Dalam Pelayaran'
  | 'Bongkar'
  | 'Selesai';

export type CabinClass = 'Ekonomi' | 'Bisnis' | 'VIP' | 'Dek';
export type BoardingStatus =
  | 'Terdaftar'
  | 'Check-In'
  | 'Naik Kapal'
  | 'Turun'
  | 'Batal';

export interface Vessel {
  id: string;
  code: string;
  name: string;
  vesselType: VesselType;
  imoNumber: string;
  captainName: string;
  maxCargoTons: number;
  maxPassengers: number;
  status: VesselStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Port {
  id: string;
  code: string;
  name: string;
  city: string;
  province: string;
  terminalType: PortTerminalType;
  status: PortStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CrewMember {
  id: string;
  crewCode: string;
  fullName: string;
  rank: CrewRank;
  vesselId: string;
  vesselName: string;
  certificateNo: string;
  status: CrewStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Voyage {
  id: string;
  voyageNo: string;
  vesselId: string;
  vesselName: string;
  originPort: string;
  destinationPort: string;
  departureDate: string;
  arrivalDate: string;
  status: VoyageStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CargoManifest {
  id: string;
  manifestNo: string;
  voyageId: string;
  voyageNo: string;
  vesselName: string;
  shipperName: string;
  consigneeName: string;
  cargoDescription: string;
  category: CargoCategory;
  weightTons: number;
  volumeCbm: number;
  freightCost: number;
  status: CargoStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PassengerManifest {
  id: string;
  ticketNo: string;
  voyageId: string;
  voyageNo: string;
  vesselName: string;
  passengerName: string;
  identityNo: string;
  cabinClass: CabinClass;
  seatOrCabin: string;
  ticketFare: number;
  boardingStatus: BoardingStatus;
  ownerId: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type ActivePage =
  | 'dashboard'
  | 'vessels'
  | 'ports'
  | 'crew'
  | 'voyages'
  | 'cargo'
  | 'passengers'
  | 'reports';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateStringRange(
  value: string,
  label: string,
  minLength: number,
  maxLength: number
): string {
  const cleaned = value.trim();
  if (cleaned.length < minLength) {
    throw new Error(`${label} minimal ${minLength} karakter.`);
  }
  if (cleaned.length > maxLength) {
    throw new Error(`${label} maksimal ${maxLength} karakter.`);
  }
  return cleaned;
}

export function validateNonNegativeNumber(
  value: number,
  label: string,
  max: number
): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > max) {
    throw new Error(`${label} harus berupa angka antara 0 dan ${max.toLocaleString('id-ID')}.`);
  }
  return num;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function formatNumber(value: number, decimals = 0): string {
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value || 0);
}
