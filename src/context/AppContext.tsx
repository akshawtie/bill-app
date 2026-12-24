import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppCounters,
  AppDataState,
  BillDocument,
  DocumentType,
  FirmProfile,
  ItemPreset,
} from '../types/models';
import { formatDocNumber, formatTodayDDMMYYYY } from '../utils/calculations';

const STORAGE_KEY = '@event_bill_app_state_v1';

function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

const DEFAULT_FIRM: FirmProfile = {
  id: 'firm_default_1',
  name: 'SHREE GANESH EVENTS & PRODUCTIONS',
  address: '42, MG Road, Indiranagar, Bengaluru, Karnataka - 560038',
  phone: '+91 98450 12345',
  email: 'accounts@shreeganeshevents.in',
  gstin: '29AABCS1429B1Z5',
  state: 'Karnataka (29)',
  bankDetails:
    'Bank: HDFC Bank, Indiranagar\nA/C No: 50200048192011 | IFSC: HDFC0000184\nUPI ID: shreeganeshevents@hdfcbank',
  termsAndConditions:
    '1. 50% advance required at the time of booking confirmation.\n' +
    '2. Balance payable on or before event completion.\n' +
    '3. Any extra items or hours beyond agreed scope will be billed separately.\n' +
    '4. Subject to Bengaluru Jurisdiction.',
  createdAt: 1700000000000,
};

const DEFAULT_PRESETS: ItemPreset[] = [
  {
    id: 'preset_1',
    name: 'LED Wall P3 Indoor/Outdoor (12x8 ft) with Processor',
    defaultRate: 18000,
    defaultUnit: 'Set',
    hsnSac: '998596',
    defaultGstPercent: 18,
  },
  {
    id: 'preset_2',
    name: 'Box Truss & Main Stage Platform Setup (32x20 ft)',
    defaultRate: 25000,
    defaultUnit: 'Job Work',
    hsnSac: '998596',
    defaultGstPercent: 18,
  },
  {
    id: 'preset_3',
    name: 'JBL Line Array Sound System & DJ Console',
    defaultRate: 15000,
    defaultUnit: 'Set',
    hsnSac: '998596',
    defaultGstPercent: 18,
  },
  {
    id: 'preset_4',
    name: 'Stage Lighting Package (Sharpy, Par LED & DMX)',
    defaultRate: 12000,
    defaultUnit: 'Set',
    hsnSac: '998596',
    defaultGstPercent: 18,
  },
  {
    id: 'preset_5',
    name: 'Floral Mandap & Entrance Arch Decor',
    defaultRate: 35000,
    defaultUnit: 'Job Work',
    hsnSac: '998596',
    defaultGstPercent: 18,
  },
];

const INITIAL_STATE: AppDataState = {
  firms: [DEFAULT_FIRM],
  activeFirmId: DEFAULT_FIRM.id,
  presets: DEFAULT_PRESETS,
  documents: [],
  counters: {
    quotationNext: 1,
    invoiceNext: 1,
  },
};

interface AppContextValue extends AppDataState {
  isLoaded: boolean;
  activeFirm: FirmProfile;
  addFirm: (firm: Omit<FirmProfile, 'id' | 'createdAt'>) => FirmProfile;
  updateFirm: (firm: FirmProfile) => void;
  deleteFirm: (firmId: string) => void;
  setActiveFirm: (firmId: string) => void;
  addPreset: (preset: Omit<ItemPreset, 'id'>) => ItemPreset;
  updatePreset: (preset: ItemPreset) => void;
  deletePreset: (presetId: string) => void;
  getNextDocNumber: (type: DocumentType) => string;
  saveDocument: (
    doc: Omit<BillDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
  ) => BillDocument;
  deleteDocument: (docId: string) => void;
  convertDocument: (docId: string, targetType: DocumentType) => BillDocument | null;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppDataState>(INITIAL_STATE);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!mounted) return;
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as Partial<AppDataState>;
            const firms =
              Array.isArray(parsed.firms) && parsed.firms.length > 0
                ? parsed.firms
                : INITIAL_STATE.firms;
            const activeFirmId =
              parsed.activeFirmId && firms.some((f) => f.id === parsed.activeFirmId)
                ? parsed.activeFirmId
                : firms[0].id;
            setState({
              firms,
              activeFirmId,
              presets: Array.isArray(parsed.presets) ? parsed.presets : INITIAL_STATE.presets,
              documents: Array.isArray(parsed.documents) ? parsed.documents : [],
              counters: parsed.counters ?? INITIAL_STATE.counters,
            });
          } catch {
            setState(INITIAL_STATE);
          }
        }
        setIsLoaded(true);
      })
      .catch(() => {
        if (mounted) setIsLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const persist = useCallback((updater: (prev: AppDataState) => AppDataState) => {
    setState((prev) => {
      const next = updater(prev);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const activeFirm = useMemo(() => {
    return state.firms.find((f) => f.id === state.activeFirmId) ?? state.firms[0] ?? DEFAULT_FIRM;
  }, [state.firms, state.activeFirmId]);

  const addFirm = useCallback(
    (firmInput: Omit<FirmProfile, 'id' | 'createdAt'>): FirmProfile => {
      const created: FirmProfile = {
        ...firmInput,
        id: createId('firm'),
        createdAt: Date.now(),
      };
      persist((prev) => ({
        ...prev,
        firms: [...prev.firms, created],
        activeFirmId: created.id,
      }));
      return created;
    },
    [persist]
  );

  const updateFirm = useCallback(
    (updated: FirmProfile) => {
      persist((prev) => ({
        ...prev,
        firms: prev.firms.map((f) => (f.id === updated.id ? updated : f)),
      }));
    },
    [persist]
  );

  const deleteFirm = useCallback(
    (firmId: string) => {
      persist((prev) => {
        if (prev.firms.length <= 1) return prev;
        const remaining = prev.firms.filter((f) => f.id !== firmId);
        const nextActive =
          prev.activeFirmId === firmId ? remaining[0].id : prev.activeFirmId;
        return {
          ...prev,
          firms: remaining,
          activeFirmId: nextActive,
        };
      });
    },
    [persist]
  );

  const setActiveFirm = useCallback(
    (firmId: string) => {
      persist((prev) => {
        if (!prev.firms.some((f) => f.id === firmId)) return prev;
        return { ...prev, activeFirmId: firmId };
      });
    },
    [persist]
  );

  const addPreset = useCallback(
    (presetInput: Omit<ItemPreset, 'id'>): ItemPreset => {
      const created: ItemPreset = { ...presetInput, id: createId('preset') };
      persist((prev) => ({
        ...prev,
        presets: [created, ...prev.presets],
      }));
      return created;
    },
    [persist]
  );

  const updatePreset = useCallback(
    (updated: ItemPreset) => {
      persist((prev) => ({
        ...prev,
        presets: prev.presets.map((p) => (p.id === updated.id ? updated : p)),
      }));
    },
    [persist]
  );

  const deletePreset = useCallback(
    (presetId: string) => {
      persist((prev) => ({
        ...prev,
        presets: prev.presets.filter((p) => p.id !== presetId),
      }));
    },
    [persist]
  );

  const getNextDocNumber = useCallback(
    (type: DocumentType): string => {
      if (type === 'QUOTATION') {
        return formatDocNumber('QT-', state.counters.quotationNext);
      }
      return formatDocNumber('INV-', state.counters.invoiceNext);
    },
    [state.counters]
  );

  const saveDocument = useCallback(
    (
      docInput: Omit<BillDocument, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }
    ): BillDocument => {
      const now = Date.now();
      const isUpdate = Boolean(
        docInput.id && state.documents.some((d) => d.id === docInput.id)
      );
      const existing = isUpdate
        ? state.documents.find((d) => d.id === docInput.id)
        : undefined;

      const saved: BillDocument = {
        ...docInput,
        id: existing ? existing.id : createId(docInput.type === 'QUOTATION' ? 'qt' : 'inv'),
        createdAt: existing ? existing.createdAt : now,
        updatedAt: now,
      };

      persist((prev) => {
        const nextDocs = existing
          ? prev.documents.map((d) => (d.id === saved.id ? saved : d))
          : [saved, ...prev.documents];

        const nextCounters: AppCounters = { ...prev.counters };
        if (!existing) {
          if (saved.type === 'QUOTATION') {
            nextCounters.quotationNext = prev.counters.quotationNext + 1;
          } else {
            nextCounters.invoiceNext = prev.counters.invoiceNext + 1;
          }
        }

        return {
          ...prev,
          documents: nextDocs,
          counters: nextCounters,
        };
      });

      return saved;
    },
    [persist, state.documents]
  );

  const deleteDocument = useCallback(
    (docId: string) => {
      persist((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== docId),
      }));
    },
    [persist]
  );

  const convertDocument = useCallback(
    (docId: string, targetType: DocumentType): BillDocument | null => {
      const source = state.documents.find((d) => d.id === docId);
      if (!source) return null;

      const prefix = targetType === 'QUOTATION' ? 'QT-' : 'INV-';
      const seq =
        targetType === 'QUOTATION'
          ? state.counters.quotationNext
          : state.counters.invoiceNext;
      const now = Date.now();

      const converted: BillDocument = {
        ...source,
        id: createId(targetType === 'QUOTATION' ? 'qt' : 'inv'),
        type: targetType,
        docNumber: formatDocNumber(prefix, seq),
        date: formatTodayDDMMYYYY(),
        items: source.items.map((item) => ({
          ...item,
          id: createId('item'),
        })),
        createdAt: now,
        updatedAt: now,
      };

      persist((prev) => ({
        ...prev,
        documents: [converted, ...prev.documents],
        counters: {
          ...prev.counters,
          quotationNext:
            targetType === 'QUOTATION'
              ? prev.counters.quotationNext + 1
              : prev.counters.quotationNext,
          invoiceNext:
            targetType === 'INVOICE'
              ? prev.counters.invoiceNext + 1
              : prev.counters.invoiceNext,
        },
      }));

      return converted;
    },
    [persist, state.counters, state.documents]
  );

  const value: AppContextValue = {
    ...state,
    isLoaded,
    activeFirm,
    addFirm,
    updateFirm,
    deleteFirm,
    setActiveFirm,
    addPreset,
    updatePreset,
    deletePreset,
    getNextDocNumber,
    saveDocument,
    deleteDocument,
    convertDocument,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
