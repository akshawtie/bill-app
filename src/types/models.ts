export type DocumentType = 'QUOTATION' | 'INVOICE';

export type TaxMode = 'INTRA_STATE' | 'INTER_STATE';

export const UNIT_OPTIONS = ['Pcs', 'Units', 'Job Work', 'Set', 'Sq.Ft'] as const;

export const GST_RATES = [0, 5, 12, 18, 28] as const;

export interface FirmProfile {
  id: string;
  name: string;
  address: string;
  phone: string;
  email: string;
  gstin: string;
  state: string;
  bankDetails: string;
  termsAndConditions: string;
  logoBase64?: string;
  signatureBase64?: string;
  createdAt: number;
}

export interface ItemPreset {
  id: string;
  name: string;
  defaultRate: number;
  defaultUnit: string;
  hsnSac: string;
  defaultGstPercent: number;
}

export interface LineItem {
  id: string;
  description: string;
  hsnSac: string;
  quantity: number;
  unit: string;
  rate: number;
  gstPercent: number;
}

export interface BillDocument {
  id: string;
  type: DocumentType;
  docNumber: string;
  date: string;
  eventDurationDays: string;
  placeOfSupply: string;
  firmProfileId: string;
  clientName: string;
  clientAddress: string;
  clientPhone: string;
  clientGstin: string;
  eventNameVenue: string;
  taxMode: TaxMode;
  items: LineItem[];
  advancePaid: number;
  createdAt: number;
  updatedAt: number;
}

export interface AppCounters {
  quotationNext: number;
  invoiceNext: number;
}

export interface AppDataState {
  firms: FirmProfile[];
  activeFirmId: string;
  presets: ItemPreset[];
  documents: BillDocument[];
  counters: AppCounters;
}
