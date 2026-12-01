import { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType, SUPER_ADMIN_EMAIL } from '../firebase';
import {
  CargoManifest,
  CrewMember,
  PassengerManifest,
  Port,
  validateNonNegativeNumber,
  validateStringRange,
  Vessel,
  Voyage,
} from '../types/maritime';

export type VesselInput = Omit<Vessel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type PortInput = Omit<Port, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type CrewInput = Omit<CrewMember, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type VoyageInput = Omit<Voyage, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type CargoInput = Omit<CargoManifest, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;
export type PassengerInput = Omit<PassengerManifest, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>;

export function useMaritimeData(user: User | null, authReady: boolean) {
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [ports, setPorts] = useState<Port[]>([]);
  const [crew, setCrew] = useState<CrewMember[]>([]);
  const [voyages, setVoyages] = useState<Voyage[]>([]);
  const [cargoManifests, setCargoManifests] = useState<CargoManifest[]>([]);
  const [passengerManifests, setPassengerManifests] = useState<PassengerManifest[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const canSync = Boolean(authReady && user);
  const isSuperAdmin = Boolean(
    user?.email &&
      user.emailVerified &&
      user.email.toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    if (!canSync || !user) {
      setVessels([]);
      setPorts([]);
      setCrew([]);
      setVoyages([]);
      setCargoManifests([]);
      setPassengerManifests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSyncError(null);

    const buildQuery = (colName: string) => {
      const colRef = collection(db, colName);
      return isSuperAdmin ? colRef : query(colRef, where('ownerId', '==', user.uid));
    };

    const markSynced = () => {
      setLastSyncedAt(new Date());
      setLoading(false);
    };

    const unsubVessels = onSnapshot(
      buildQuery('vessels'),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Vessel, 'id'>) }));
        rows.sort((a, b) => a.code.localeCompare(b.code));
        setVessels(rows);
        markSynced();
      },
      (err) => {
        setSyncError(err.message);
        handleFirestoreError(err, OperationType.LIST, 'vessels');
      }
    );

    const unsubPorts = onSnapshot(
      buildQuery('ports'),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Port, 'id'>) }));
        rows.sort((a, b) => a.code.localeCompare(b.code));
        setPorts(rows);
        markSynced();
      },
      (err) => {
        setSyncError(err.message);
        handleFirestoreError(err, OperationType.LIST, 'ports');
      }
    );

    const unsubCrew = onSnapshot(
      buildQuery('crew'),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CrewMember, 'id'>),
        }));
        rows.sort((a, b) => a.crewCode.localeCompare(b.crewCode));
        setCrew(rows);
        markSynced();
      },
      (err) => {
        setSyncError(err.message);
        handleFirestoreError(err, OperationType.LIST, 'crew');
      }
    );

    const unsubVoyages = onSnapshot(
      buildQuery('voyages'),
      (snap) => {
        const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Voyage, 'id'>) }));
        rows.sort((a, b) => b.departureDate.localeCompare(a.departureDate));
        setVoyages(rows);
        markSynced();
      },
      (err) => {
        setSyncError(err.message);
        handleFirestoreError(err, OperationType.LIST, 'voyages');
      }
    );

    const unsubCargo = onSnapshot(
      buildQuery('cargo_manifests'),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CargoManifest, 'id'>),
        }));
        rows.sort((a, b) => b.manifestNo.localeCompare(a.manifestNo));
        setCargoManifests(rows);
        markSynced();
      },
      (err) => {
        setSyncError(err.message);
        handleFirestoreError(err, OperationType.LIST, 'cargo_manifests');
      }
    );

    const unsubPassengers = onSnapshot(
      buildQuery('passenger_manifests'),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PassengerManifest, 'id'>),
        }));
        rows.sort((a, b) => b.ticketNo.localeCompare(a.ticketNo));
        setPassengerManifests(rows);
        markSynced();
      },
      (err) => {
        setSyncError(err.message);
        handleFirestoreError(err, OperationType.LIST, 'passenger_manifests');
      }
    );

    return () => {
      unsubVessels();
      unsubPorts();
      unsubCrew();
      unsubVoyages();
      unsubCargo();
      unsubPassengers();
    };
  }, [canSync, isSuperAdmin, user]);

  const requireVerifiedUser = useCallback(() => {
    if (!user) {
      throw new Error('Silakan masuk dengan akun admin terlebih dahulu.');
    }
    return user;
  }, [user]);

  // CRUD: VESSELS
  const saveVessel = useCallback(
    async (input: VesselInput, editId?: string) => {
      const currentUser = requireVerifiedUser();
      const payload = {
        code: validateStringRange(input.code, 'Kode Kapal', 2, 24),
        name: validateStringRange(input.name, 'Nama Kapal', 2, 80),
        vesselType: input.vesselType,
        imoNumber: validateStringRange(input.imoNumber, 'Nomor IMO', 3, 32),
        captainName: validateStringRange(input.captainName, 'Nama Nakhoda', 2, 80),
        maxCargoTons: validateNonNegativeNumber(input.maxCargoTons, 'Kapasitas Muatan (Ton)', 1000000),
        maxPassengers: validateNonNegativeNumber(input.maxPassengers, 'Kapasitas Penumpang', 50000),
        status: input.status,
      };

      const targetId = editId || doc(collection(db, 'vessels')).id;
      const docRef = doc(db, 'vessels', targetId);
      try {
        if (editId) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...payload,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, editId ? OperationType.UPDATE : OperationType.CREATE, `vessels/${targetId}`);
      }
    },
    [requireVerifiedUser]
  );

  const deleteVessel = useCallback(
    async (id: string) => {
      requireVerifiedUser();
      try {
        await deleteDoc(doc(db, 'vessels', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `vessels/${id}`);
      }
    },
    [requireVerifiedUser]
  );

  // CRUD: PORTS
  const savePort = useCallback(
    async (input: PortInput, editId?: string) => {
      const currentUser = requireVerifiedUser();
      const payload = {
        code: validateStringRange(input.code, 'Kode Pelabuhan', 2, 16),
        name: validateStringRange(input.name, 'Nama Pelabuhan', 2, 80),
        city: validateStringRange(input.city, 'Kota', 2, 60),
        province: validateStringRange(input.province, 'Provinsi', 2, 60),
        terminalType: input.terminalType,
        status: input.status,
      };

      const targetId = editId || doc(collection(db, 'ports')).id;
      const docRef = doc(db, 'ports', targetId);
      try {
        if (editId) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...payload,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, editId ? OperationType.UPDATE : OperationType.CREATE, `ports/${targetId}`);
      }
    },
    [requireVerifiedUser]
  );

  const deletePort = useCallback(
    async (id: string) => {
      requireVerifiedUser();
      try {
        await deleteDoc(doc(db, 'ports', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `ports/${id}`);
      }
    },
    [requireVerifiedUser]
  );

  // CRUD: CREW
  const saveCrew = useCallback(
    async (input: CrewInput, editId?: string) => {
      const currentUser = requireVerifiedUser();
      const payload = {
        crewCode: validateStringRange(input.crewCode, 'Kode Awak', 2, 24),
        fullName: validateStringRange(input.fullName, 'Nama Lengkap', 2, 80),
        rank: input.rank,
        vesselId: validateStringRange(input.vesselId, 'Kapal Penugasan', 1, 128),
        vesselName: validateStringRange(input.vesselName, 'Nama Kapal', 2, 80),
        certificateNo: validateStringRange(input.certificateNo, 'Nomor Sertifikat', 3, 40),
        status: input.status,
      };

      const targetId = editId || doc(collection(db, 'crew')).id;
      const docRef = doc(db, 'crew', targetId);
      try {
        if (editId) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...payload,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, editId ? OperationType.UPDATE : OperationType.CREATE, `crew/${targetId}`);
      }
    },
    [requireVerifiedUser]
  );

  const deleteCrew = useCallback(
    async (id: string) => {
      requireVerifiedUser();
      try {
        await deleteDoc(doc(db, 'crew', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `crew/${id}`);
      }
    },
    [requireVerifiedUser]
  );

  // CRUD: VOYAGES
  const saveVoyage = useCallback(
    async (input: VoyageInput, editId?: string) => {
      const currentUser = requireVerifiedUser();
      const payload = {
        voyageNo: validateStringRange(input.voyageNo, 'Nomor Pelayaran', 3, 32),
        vesselId: validateStringRange(input.vesselId, 'Kapal', 1, 128),
        vesselName: validateStringRange(input.vesselName, 'Nama Kapal', 2, 80),
        originPort: validateStringRange(input.originPort, 'Pelabuhan Asal', 2, 80),
        destinationPort: validateStringRange(input.destinationPort, 'Pelabuhan Tujuan', 2, 80),
        departureDate: validateStringRange(input.departureDate, 'Tanggal Berangkat', 8, 32),
        arrivalDate: validateStringRange(input.arrivalDate, 'Estimasi Tiba', 8, 32),
        status: input.status,
      };

      const targetId = editId || doc(collection(db, 'voyages')).id;
      const docRef = doc(db, 'voyages', targetId);
      try {
        if (editId) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...payload,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, editId ? OperationType.UPDATE : OperationType.CREATE, `voyages/${targetId}`);
      }
    },
    [requireVerifiedUser]
  );

  const deleteVoyage = useCallback(
    async (id: string) => {
      requireVerifiedUser();
      try {
        await deleteDoc(doc(db, 'voyages', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `voyages/${id}`);
      }
    },
    [requireVerifiedUser]
  );

  // CRUD: CARGO MANIFESTS
  const saveCargo = useCallback(
    async (input: CargoInput, editId?: string) => {
      const currentUser = requireVerifiedUser();
      const payload = {
        manifestNo: validateStringRange(input.manifestNo, 'Nomor Manifest', 3, 32),
        voyageId: validateStringRange(input.voyageId, 'Pelayaran', 1, 128),
        voyageNo: validateStringRange(input.voyageNo, 'Nomor Pelayaran', 3, 32),
        vesselName: validateStringRange(input.vesselName, 'Nama Kapal', 2, 80),
        shipperName: validateStringRange(input.shipperName, 'Pengirim', 2, 80),
        consigneeName: validateStringRange(input.consigneeName, 'Penerima', 2, 80),
        cargoDescription: validateStringRange(input.cargoDescription, 'Deskripsi Muatan', 2, 160),
        category: input.category,
        weightTons: validateNonNegativeNumber(input.weightTons, 'Berat (Ton)', 500000),
        volumeCbm: validateNonNegativeNumber(input.volumeCbm, 'Volume (CBM)', 1000000),
        freightCost: validateNonNegativeNumber(input.freightCost, 'Biaya Muat (Rp)', 100000000000),
        status: input.status,
      };

      const targetId = editId || doc(collection(db, 'cargo_manifests')).id;
      const docRef = doc(db, 'cargo_manifests', targetId);
      try {
        if (editId) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...payload,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, editId ? OperationType.UPDATE : OperationType.CREATE, `cargo_manifests/${targetId}`);
      }
    },
    [requireVerifiedUser]
  );

  const deleteCargo = useCallback(
    async (id: string) => {
      requireVerifiedUser();
      try {
        await deleteDoc(doc(db, 'cargo_manifests', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `cargo_manifests/${id}`);
      }
    },
    [requireVerifiedUser]
  );

  // CRUD: PASSENGER MANIFESTS
  const savePassenger = useCallback(
    async (input: PassengerInput, editId?: string) => {
      const currentUser = requireVerifiedUser();
      const payload = {
        ticketNo: validateStringRange(input.ticketNo, 'Nomor Tiket', 3, 32),
        voyageId: validateStringRange(input.voyageId, 'Pelayaran', 1, 128),
        voyageNo: validateStringRange(input.voyageNo, 'Nomor Pelayaran', 3, 32),
        vesselName: validateStringRange(input.vesselName, 'Nama Kapal', 2, 80),
        passengerName: validateStringRange(input.passengerName, 'Nama Penumpang', 2, 80),
        identityNo: validateStringRange(input.identityNo, 'Nomor Identitas (KTP/Paspor)', 4, 32),
        cabinClass: input.cabinClass,
        seatOrCabin: validateStringRange(input.seatOrCabin, 'Nomor Kabin/Kursi', 1, 24),
        ticketFare: validateNonNegativeNumber(input.ticketFare, 'Tarif Tiket (Rp)', 1000000000),
        boardingStatus: input.boardingStatus,
      };

      const targetId = editId || doc(collection(db, 'passenger_manifests')).id;
      const docRef = doc(db, 'passenger_manifests', targetId);
      try {
        if (editId) {
          await updateDoc(docRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            ...payload,
            ownerId: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(
          err,
          editId ? OperationType.UPDATE : OperationType.CREATE,
          `passenger_manifests/${targetId}`
        );
      }
    },
    [requireVerifiedUser]
  );

  const deletePassenger = useCallback(
    async (id: string) => {
      requireVerifiedUser();
      try {
        await deleteDoc(doc(db, 'passenger_manifests', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `passenger_manifests/${id}`);
      }
    },
    [requireVerifiedUser]
  );

  // ATOMIC SEED SAMPLE DATA
  const seedSampleData = useCallback(async () => {
    const currentUser = requireVerifiedUser();
    const batch = writeBatch(db);
    const now = serverTimestamp();

    const vessel1Id = 'vsl-tom-nusantara';
    const vessel2Id = 'vsl-bahari-vii';
    const vessel3Id = 'vsl-niaga-04';

    batch.set(doc(db, 'vessels', vessel1Id), {
      code: 'KM-TOM-01',
      name: 'KM Tom Nusantara',
      vesselType: 'Ro-Ro',
      imoNumber: 'IMO-9842101',
      captainName: 'Capt. Hendra Wijaya',
      maxCargoTons: 4500,
      maxPassengers: 850,
      status: 'Beroperasi',
      ownerId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'vessels', vessel2Id), {
      code: 'KM-TOM-02',
      name: 'KM Bahari Express VII',
      vesselType: 'Penumpang',
      imoNumber: 'IMO-9761409',
      captainName: 'Capt. Rasyid Hakim',
      maxCargoTons: 1200,
      maxPassengers: 1200,
      status: 'Beroperasi',
      ownerId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'vessels', vessel3Id), {
      code: 'KM-TOM-03',
      name: 'KM Niaga Kontainer 04',
      vesselType: 'Kontainer',
      imoNumber: 'IMO-9903812',
      captainName: 'Capt. Dedi Kurniawan',
      maxCargoTons: 12000,
      maxPassengers: 45,
      status: 'Sandar',
      ownerId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    // Ports
    const seedPorts: Array<{ id: string } & PortInput> = [
      {
        id: 'prt-idtpp',
        code: 'IDTPP',
        name: 'Pelabuhan Tanjung Priok',
        city: 'Jakarta Utara',
        province: 'DKI Jakarta',
        terminalType: 'Utama',
        status: 'Aktif',
      },
      {
        id: 'prt-idsub',
        code: 'IDSUB',
        name: 'Pelabuhan Tanjung Perak',
        city: 'Surabaya',
        province: 'Jawa Timur',
        terminalType: 'Utama',
        status: 'Aktif',
      },
      {
        id: 'prt-idmak',
        code: 'IDMAK',
        name: 'Pelabuhan Soekarno-Hatta',
        city: 'Makassar',
        province: 'Sulawesi Selatan',
        terminalType: 'Penumpang',
        status: 'Aktif',
      },
      {
        id: 'prt-idblw',
        code: 'IDBLW',
        name: 'Pelabuhan Belawan',
        city: 'Medan',
        province: 'Sumatera Utara',
        terminalType: 'Kargo',
        status: 'Aktif',
      },
    ];

    for (const p of seedPorts) {
      const { id, ...rest } = p;
      batch.set(doc(db, 'ports', id), {
        ...rest,
        ownerId: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Crew
    const seedCrew: Array<{ id: string } & CrewInput> = [
      {
        id: 'crw-001',
        crewCode: 'CRW-101',
        fullName: 'Capt. Hendra Wijaya',
        rank: 'Nakhoda',
        vesselId: vessel1Id,
        vesselName: 'KM Tom Nusantara',
        certificateNo: 'ANT-I-2024-8812',
        status: 'Bertugas',
      },
      {
        id: 'crw-002',
        crewCode: 'CRW-102',
        fullName: 'Budi Santoso',
        rank: 'Mualim I',
        vesselId: vessel1Id,
        vesselName: 'KM Tom Nusantara',
        certificateNo: 'ANT-II-2025-4410',
        status: 'Bertugas',
      },
      {
        id: 'crw-003',
        crewCode: 'CRW-103',
        fullName: 'Agus Prasetyo',
        rank: 'KKM',
        vesselId: vessel2Id,
        vesselName: 'KM Bahari Express VII',
        certificateNo: 'ATT-I-2023-1920',
        status: 'Bertugas',
      },
      {
        id: 'crw-004',
        crewCode: 'CRW-104',
        fullName: 'Maya Sari',
        rank: 'Purser',
        vesselId: vessel2Id,
        vesselName: 'KM Bahari Express VII',
        certificateNo: 'BST-2025-7741',
        status: 'Siap Layar',
      },
    ];

    for (const c of seedCrew) {
      const { id, ...rest } = c;
      batch.set(doc(db, 'crew', id), {
        ...rest,
        ownerId: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Voyages
    const voy1Id = 'voy-2026-1101';
    const voy2Id = 'voy-2026-1102';
    const voy3Id = 'voy-2026-1103';

    batch.set(doc(db, 'voyages', voy1Id), {
      voyageNo: 'VOY-2026-1101',
      vesselId: vessel1Id,
      vesselName: 'KM Tom Nusantara',
      originPort: 'Tanjung Priok (Jakarta)',
      destinationPort: 'Tanjung Perak (Surabaya)',
      departureDate: '2026-12-01 08:00',
      arrivalDate: '2026-12-02 14:00',
      status: 'Berlayar',
      ownerId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'voyages', voy2Id), {
      voyageNo: 'VOY-2026-1102',
      vesselId: vessel2Id,
      vesselName: 'KM Bahari Express VII',
      originPort: 'Tanjung Perak (Surabaya)',
      destinationPort: 'Soekarno-Hatta (Makassar)',
      departureDate: '2026-12-01 16:00',
      arrivalDate: '2026-12-03 06:00',
      status: 'Muat Barang',
      ownerId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    batch.set(doc(db, 'voyages', voy3Id), {
      voyageNo: 'VOY-2026-1103',
      vesselId: vessel3Id,
      vesselName: 'KM Niaga Kontainer 04',
      originPort: 'Tanjung Priok (Jakarta)',
      destinationPort: 'Belawan (Medan)',
      departureDate: '2026-12-03 09:00',
      arrivalDate: '2026-12-05 18:00',
      status: 'Terjadwal',
      ownerId: currentUser.uid,
      createdAt: now,
      updatedAt: now,
    });

    // Cargo Manifests
    const seedCargo: Array<{ id: string } & CargoInput> = [
      {
        id: 'crg-2026-001',
        manifestNo: 'CRG-2026-001',
        voyageId: voy1Id,
        voyageNo: 'VOY-2026-1101',
        vesselName: 'KM Tom Nusantara',
        shipperName: 'PT Logistik Nusantara Tbk',
        consigneeName: 'CV Sumber Makmur Jaya',
        cargoDescription: '40ft Kontainer Elektronik & Suku Cadang Industri',
        category: 'Kontainer',
        weightTons: 28.5,
        volumeCbm: 67.2,
        freightCost: 18500000,
        status: 'Dalam Pelayaran',
      },
      {
        id: 'crg-2026-002',
        manifestNo: 'CRG-2026-002',
        voyageId: voy1Id,
        voyageNo: 'VOY-2026-1101',
        vesselName: 'KM Tom Nusantara',
        shipperName: 'PT Agro Segar Indonesia',
        consigneeName: 'PT Sentosa Distribusi',
        cargoDescription: 'Reefer Container Produk Pangan Beku (-18C)',
        category: 'Logistik Dingin',
        weightTons: 19.4,
        volumeCbm: 52.0,
        freightCost: 22000000,
        status: 'Dalam Pelayaran',
      },
      {
        id: 'crg-2026-003',
        manifestNo: 'CRG-2026-003',
        voyageId: voy2Id,
        voyageNo: 'VOY-2026-1102',
        vesselName: 'KM Bahari Express VII',
        shipperName: 'PT Armada Niaga Mandiri',
        consigneeName: 'Dealer Utama Sulawesi',
        cargoDescription: '6 Unit Truk Niaga & Kendaraan Operasional',
        category: 'Kendaraan',
        weightTons: 42.0,
        volumeCbm: 180.0,
        freightCost: 48000000,
        status: 'Dimuat',
      },
      {
        id: 'crg-2026-004',
        manifestNo: 'CRG-2026-004',
        voyageId: voy3Id,
        voyageNo: 'VOY-2026-1103',
        vesselName: 'KM Niaga Kontainer 04',
        shipperName: 'PT Semen Raya Persada',
        consigneeName: 'PT Bangun Karya Sumatera',
        cargoDescription: 'Muatan Material Konstruksi & Baja Ringan',
        category: 'Curah Kering',
        weightTons: 145.0,
        volumeCbm: 210.0,
        freightCost: 72500000,
        status: 'Menunggu Muat',
      },
    ];

    for (const cg of seedCargo) {
      const { id, ...rest } = cg;
      batch.set(doc(db, 'cargo_manifests', id), {
        ...rest,
        ownerId: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Passenger Manifests
    const seedPassengers: Array<{ id: string } & PassengerInput> = [
      {
        id: 'tkt-2026-001',
        ticketNo: 'TKT-2026-001',
        voyageId: voy1Id,
        voyageNo: 'VOY-2026-1101',
        vesselName: 'KM Tom Nusantara',
        passengerName: 'Ahmad Fauzi Ramadhan',
        identityNo: '3174051208900003',
        cabinClass: 'VIP',
        seatOrCabin: 'VIP-A04',
        ticketFare: 950000,
        boardingStatus: 'Naik Kapal',
      },
      {
        id: 'tkt-2026-002',
        ticketNo: 'TKT-2026-002',
        voyageId: voy1Id,
        voyageNo: 'VOY-2026-1101',
        vesselName: 'KM Tom Nusantara',
        passengerName: 'Siti Rahmawati',
        identityNo: '3578094503940001',
        cabinClass: 'Bisnis',
        seatOrCabin: 'BSN-B12',
        ticketFare: 620000,
        boardingStatus: 'Naik Kapal',
      },
      {
        id: 'tkt-2026-003',
        ticketNo: 'TKT-2026-003',
        voyageId: voy2Id,
        voyageNo: 'VOY-2026-1102',
        vesselName: 'KM Bahari Express VII',
        passengerName: 'Andi Muhammad Yusuf',
        identityNo: '7371122205880007',
        cabinClass: 'VIP',
        seatOrCabin: 'VIP-02',
        ticketFare: 1250000,
        boardingStatus: 'Check-In',
      },
      {
        id: 'tkt-2026-004',
        ticketNo: 'TKT-2026-004',
        voyageId: voy2Id,
        voyageNo: 'VOY-2026-1102',
        vesselName: 'KM Bahari Express VII',
        passengerName: 'Dewi Anggraini',
        identityNo: '3515086109960002',
        cabinClass: 'Ekonomi',
        seatOrCabin: 'EKO-C18',
        ticketFare: 380000,
        boardingStatus: 'Check-In',
      },
      {
        id: 'tkt-2026-005',
        ticketNo: 'TKT-2026-005',
        voyageId: voy2Id,
        voyageNo: 'VOY-2026-1102',
        vesselName: 'KM Bahari Express VII',
        passengerName: 'Hendra Gunawan',
        identityNo: '3273011411910005',
        cabinClass: 'Dek',
        seatOrCabin: 'DEK-109',
        ticketFare: 265000,
        boardingStatus: 'Terdaftar',
      },
    ];

    for (const ps of seedPassengers) {
      const { id, ...rest } = ps;
      batch.set(doc(db, 'passenger_manifests', id), {
        ...rest,
        ownerId: currentUser.uid,
        createdAt: now,
        updatedAt: now,
      });
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
    }
  }, [requireVerifiedUser]);

  return {
    vessels,
    ports,
    crew,
    voyages,
    cargoManifests,
    passengerManifests,
    loading,
    lastSyncedAt,
    syncError,
    isSuperAdmin,
    saveVessel,
    deleteVessel,
    savePort,
    deletePort,
    saveCrew,
    deleteCrew,
    saveVoyage,
    deleteVoyage,
    saveCargo,
    deleteCargo,
    savePassenger,
    deletePassenger,
    seedSampleData,
  };
}
