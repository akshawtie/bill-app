import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useApp } from '../context/AppContext';
import {
  BillDocument,
  DocumentType,
  GST_RATES,
  ItemPreset,
  LineItem,
  TaxMode,
  UNIT_OPTIONS,
} from '../types/models';
import {
  calculateDocumentTotals,
  calculateLineItem,
  formatTodayDDMMYYYY,
} from '../utils/calculations';
import { formatINR, numberToIndianWords } from '../utils/indianCurrency';
import { COLORS, compactStyles } from '../utils/compactTheme';
import { TallyInvoicePreview } from '../components/TallyInvoicePreview';
import { ExportActionsBar } from '../components/ExportActionsBar';

interface DocumentEditorScreenProps {
  docType: DocumentType;
  documentId?: string;
  nonce?: number;
}

function makeItemId(): string {
  return `li_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyItem(): LineItem {
  return {
    id: makeItemId(),
    description: '',
    hsnSac: '998596',
    quantity: 1,
    unit: 'Set',
    rate: 0,
    gstPercent: 18,
  };
}

export function DocumentEditorScreen({
  docType,
  documentId,
  nonce,
}: DocumentEditorScreenProps) {
  const { activeFirm, presets, documents, getNextDocNumber, saveDocument } = useApp();
  const previewRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const [mode, setMode] = useState<'EDIT' | 'PREVIEW'>('EDIT');
  const [presetModalVisible, setPresetModalVisible] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [docNumber, setDocNumber] = useState<string>('');
  const [date, setDate] = useState<string>(formatTodayDDMMYYYY());
  const [eventDurationDays, setEventDurationDays] = useState<string>('1');
  const [placeOfSupply, setPlaceOfSupply] = useState<string>(activeFirm.state || '');
  const [clientName, setClientName] = useState<string>('');
  const [clientAddress, setClientAddress] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [clientGstin, setClientGstin] = useState<string>('');
  const [eventNameVenue, setEventNameVenue] = useState<string>('');
  const [taxMode, setTaxMode] = useState<TaxMode>('INTRA_STATE');
  const [items, setItems] = useState<LineItem[]>([createEmptyItem()]);
  const [advancePaidText, setAdvancePaidText] = useState<string>('0');

  const loadBlank = () => {
    setEditingId(undefined);
    setDocNumber(getNextDocNumber(docType));
    setDate(formatTodayDDMMYYYY());
    setEventDurationDays('1');
    setPlaceOfSupply(activeFirm.state || '');
    setClientName('');
    setClientAddress('');
    setClientPhone('');
    setClientGstin('');
    setEventNameVenue('');
    setTaxMode('INTRA_STATE');
    setItems([createEmptyItem()]);
    setAdvancePaidText('0');
    setMode('EDIT');
  };

  useEffect(() => {
    if (documentId) {
      const found = documents.find((d) => d.id === documentId);
      if (found) {
        setEditingId(found.id);
        setDocNumber(found.docNumber);
        setDate(found.date);
        setEventDurationDays(found.eventDurationDays || '1');
        setPlaceOfSupply(found.placeOfSupply || activeFirm.state || '');
        setClientName(found.clientName);
        setClientAddress(found.clientAddress);
        setClientPhone(found.clientPhone);
        setClientGstin(found.clientGstin);
        setEventNameVenue(found.eventNameVenue);
        setTaxMode(found.taxMode);
        setItems(found.items.length > 0 ? found.items : [createEmptyItem()]);
        setAdvancePaidText(String(found.advancePaid || 0));
        setMode('EDIT');
        return;
      }
    }
    loadBlank();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId, docType, nonce]);

  const advancePaid = parseFloat(advancePaidText) || 0;

  const currentDoc: BillDocument = useMemo(
    () => ({
      id: editingId || 'draft',
      type: docType,
      docNumber: docNumber.trim() || getNextDocNumber(docType),
      date: date.trim() || formatTodayDDMMYYYY(),
      eventDurationDays: eventDurationDays.trim() || '1',
      placeOfSupply: placeOfSupply.trim(),
      firmProfileId: activeFirm.id,
      clientName: clientName.trim(),
      clientAddress: clientAddress.trim(),
      clientPhone: clientPhone.trim(),
      clientGstin: clientGstin.trim().toUpperCase(),
      eventNameVenue: eventNameVenue.trim(),
      taxMode,
      items,
      advancePaid,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }),
    [
      activeFirm.id,
      advancePaid,
      clientAddress,
      clientGstin,
      clientName,
      clientPhone,
      date,
      docNumber,
      docType,
      editingId,
      eventDurationDays,
      eventNameVenue,
      getNextDocNumber,
      items,
      placeOfSupply,
      taxMode,
    ]
  );

  const totals = useMemo(
    () => calculateDocumentTotals(items, taxMode, advancePaid),
    [items, taxMode, advancePaid]
  );

  const handleSave = (silent = false): BillDocument => {
    const saved = saveDocument({
      ...currentDoc,
      id: editingId,
    });
    setEditingId(saved.id);
    if (!silent) {
      Alert.alert(
        'Saved',
        `${docType === 'QUOTATION' ? 'Quotation' : 'Tax Invoice'} ${saved.docNumber} saved offline.`
      );
    }
    return saved;
  };

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length <= 1 ? prev : prev.filter((it) => it.id !== id)));
  };

  const addFromPreset = (preset: ItemPreset) => {
    const newItem: LineItem = {
      id: makeItemId(),
      description: preset.name,
      hsnSac: preset.hsnSac,
      quantity: 1,
      unit: preset.defaultUnit,
      rate: preset.defaultRate,
      gstPercent: preset.defaultGstPercent,
    };
    setItems((prev) => {
      const onlyBlank =
        prev.length === 1 && !prev[0].description.trim() && prev[0].rate === 0;
      return onlyBlank ? [newItem] : [...prev, newItem];
    });
    setPresetModalVisible(false);
  };

  return (
    <View style={compactStyles.screen}>
      {/* Compact Top Mode Switch + Save/New Bar */}
      <View style={styles.topBar}>
        <View style={[compactStyles.row, { flex: 1 }]}>
          <TouchableOpacity
            style={[styles.tabBtn, mode === 'EDIT' && styles.tabBtnActive]}
            onPress={() => setMode('EDIT')}
          >
            <Text style={[styles.tabText, mode === 'EDIT' && styles.tabTextActive]}>
              1. Edit Form
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabBtn, mode === 'PREVIEW' && styles.tabBtnActive]}
            onPress={() => setMode('PREVIEW')}
          >
            <Text style={[styles.tabText, mode === 'PREVIEW' && styles.tabTextActive]}>
              2. Live Preview
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.saveTopBtn} onPress={() => handleSave(false)}>
          <Text style={styles.saveTopBtnText}>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.newTopBtn} onPress={loadBlank}>
          <Text style={styles.newTopBtnText}>+ New</Text>
        </TouchableOpacity>
      </View>

      {mode === 'EDIT' ? (
        <ScrollView contentContainerStyle={compactStyles.scrollContent}>
          {/* Active Firm Banner */}
          <View style={styles.firmBanner}>
            <Text style={styles.firmBannerLabel}>LETTERHEAD:</Text>
            <Text style={styles.firmBannerName} numberOfLines={1}>
              {activeFirm.name}
            </Text>
          </View>

          {/* Document Metadata */}
          <View style={compactStyles.card}>
            <Text style={compactStyles.sectionTitle}>
              {docType === 'QUOTATION' ? 'QUOTATION METADATA' : 'INVOICE METADATA'}
            </Text>
            <View style={compactStyles.row}>
              <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
                <Text style={compactStyles.label}>
                  {docType === 'QUOTATION' ? 'Quotation No.' : 'Invoice No.'}
                </Text>
                <TextInput
                  style={compactStyles.input}
                  value={docNumber}
                  onChangeText={setDocNumber}
                />
              </View>
              <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
                <Text style={compactStyles.label}>Bill Date</Text>
                <TextInput
                  style={compactStyles.input}
                  value={date}
                  onChangeText={setDate}
                  placeholder="DD/MM/YYYY"
                />
              </View>
            </View>

            <View style={compactStyles.row}>
              <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
                <Text style={compactStyles.label}>Event Duration (Days) — Info Only</Text>
                <TextInput
                  style={compactStyles.input}
                  value={eventDurationDays}
                  onChangeText={setEventDurationDays}
                  keyboardType="numeric"
                  placeholder="1"
                />
              </View>
              <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
                <Text style={compactStyles.label}>Place of Supply</Text>
                <TextInput
                  style={compactStyles.input}
                  value={placeOfSupply}
                  onChangeText={setPlaceOfSupply}
                  placeholder="State / City"
                />
              </View>
            </View>
          </View>

          {/* Billed To */}
          <View style={compactStyles.card}>
            <Text style={compactStyles.sectionTitle}>BILLED TO (CLIENT)</Text>
            <View style={compactStyles.fieldWrap}>
              <Text style={compactStyles.label}>Client Name *</Text>
              <TextInput
                style={compactStyles.input}
                value={clientName}
                onChangeText={setClientName}
                placeholder="Client / Company Name"
              />
            </View>
            <View style={compactStyles.fieldWrap}>
              <Text style={compactStyles.label}>Address</Text>
              <TextInput
                style={[compactStyles.input, { minHeight: 42 }]}
                multiline
                value={clientAddress}
                onChangeText={setClientAddress}
                placeholder="Client billing address"
              />
            </View>
            <View style={compactStyles.row}>
              <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
                <Text style={compactStyles.label}>Phone Number</Text>
                <TextInput
                  style={compactStyles.input}
                  value={clientPhone}
                  onChangeText={setClientPhone}
                  keyboardType="phone-pad"
                  placeholder="+91 ..."
                />
              </View>
              <View style={[compactStyles.fieldWrap, { flex: 1 }]}>
                <Text style={compactStyles.label}>Client GSTIN (Optional)</Text>
                <TextInput
                  style={compactStyles.input}
                  value={clientGstin}
                  onChangeText={(v) => setClientGstin(v.toUpperCase())}
                  autoCapitalize="characters"
                  placeholder="29..."
                />
              </View>
            </View>
            <View style={compactStyles.fieldWrap}>
              <Text style={compactStyles.label}>Event Name &amp; Venue (Optional)</Text>
              <TextInput
                style={compactStyles.input}
                value={eventNameVenue}
                onChangeText={setEventNameVenue}
                placeholder="e.g. Sharma Wedding @ Palace Grounds"
              />
            </View>
          </View>

          {/* Tax Mode Toggle */}
          <View style={compactStyles.card}>
            <Text style={compactStyles.sectionTitle}>GST SUPPLY TYPE</Text>
            <View style={compactStyles.row}>
              <TouchableOpacity
                style={[
                  compactStyles.chip,
                  taxMode === 'INTRA_STATE' && compactStyles.chipActive,
                  { flex: 1, alignItems: 'center' },
                ]}
                onPress={() => setTaxMode('INTRA_STATE')}
              >
                <Text
                  style={[
                    compactStyles.chipText,
                    taxMode === 'INTRA_STATE' && compactStyles.chipTextActive,
                  ]}
                >
                  Intra-State (CGST + SGST)
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  compactStyles.chip,
                  taxMode === 'INTER_STATE' && compactStyles.chipActive,
                  { flex: 1, alignItems: 'center' },
                ]}
                onPress={() => setTaxMode('INTER_STATE')}
              >
                <Text
                  style={[
                    compactStyles.chipText,
                    taxMode === 'INTER_STATE' && compactStyles.chipTextActive,
                  ]}
                >
                  Inter-State (IGST)
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Line Items */}
          <View style={compactStyles.card}>
            <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 6 }]}>
              <Text style={[compactStyles.sectionTitle, { marginBottom: 0 }]}>
                LINE ITEMS ({items.length})
              </Text>
              <View style={compactStyles.row}>
                <TouchableOpacity
                  style={compactStyles.btnOutline}
                  onPress={() => setPresetModalVisible(true)}
                >
                  <Text style={compactStyles.btnOutlineText}>+ Preset</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={compactStyles.btnPrimary}
                  onPress={() => setItems((prev) => [...prev, createEmptyItem()])}
                >
                  <Text style={compactStyles.btnPrimaryText}>+ Custom</Text>
                </TouchableOpacity>
              </View>
            </View>

            {items.map((item, idx) => {
              const calc = calculateLineItem(item, taxMode);
              return (
                <View key={item.id} style={styles.itemBox}>
                  <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 4 }]}>
                    <Text style={styles.itemIndex}>Item #{idx + 1}</Text>
                    {items.length > 1 ? (
                      <TouchableOpacity onPress={() => removeItem(item.id)}>
                        <Text style={{ fontSize: 11, color: COLORS.danger, fontWeight: '700' }}>
                          Remove
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>

                  <TextInput
                    style={[compactStyles.input, { marginBottom: 5 }]}
                    value={item.description}
                    onChangeText={(v) => updateItem(item.id, { description: v })}
                    placeholder="Service / Item Description"
                  />

                  <View style={[compactStyles.row, { marginBottom: 5 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={compactStyles.label}>HSN/SAC</Text>
                      <TextInput
                        style={compactStyles.input}
                        value={item.hsnSac}
                        onChangeText={(v) => updateItem(item.id, { hsnSac: v })}
                        placeholder="998596"
                      />
                    </View>
                    <View style={{ flex: 0.8 }}>
                      <Text style={compactStyles.label}>Qty</Text>
                      <TextInput
                        style={compactStyles.input}
                        value={String(item.quantity)}
                        onChangeText={(v) =>
                          updateItem(item.id, { quantity: parseFloat(v) || 0 })
                        }
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={{ flex: 1.2 }}>
                      <Text style={compactStyles.label}>Rate (₹)</Text>
                      <TextInput
                        style={compactStyles.input}
                        value={String(item.rate)}
                        onChangeText={(v) =>
                          updateItem(item.id, { rate: parseFloat(v) || 0 })
                        }
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  {/* Unit Selector */}
                  <View style={{ marginBottom: 5 }}>
                    <Text style={compactStyles.label}>Unit</Text>
                    <View style={[compactStyles.row, { flexWrap: 'wrap' }]}>
                      {UNIT_OPTIONS.map((u) => {
                        const active = item.unit === u;
                        return (
                          <TouchableOpacity
                            key={u}
                            style={[compactStyles.chip, active && compactStyles.chipActive]}
                            onPress={() => updateItem(item.id, { unit: u })}
                          >
                            <Text
                              style={[
                                compactStyles.chipText,
                                active && compactStyles.chipTextActive,
                              ]}
                            >
                              {u}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                      <TextInput
                        style={[compactStyles.input, { minWidth: 74, flex: 1, minHeight: 26, paddingVertical: 2 }]}
                        value={item.unit}
                        onChangeText={(v) => updateItem(item.id, { unit: v })}
                        placeholder="Custom"
                      />
                    </View>
                  </View>

                  {/* GST % Selector */}
                  <View style={[compactStyles.row, { justifyContent: 'space-between' }]}>
                    <View style={[compactStyles.row, { flexWrap: 'wrap' }]}>
                      <Text style={[compactStyles.label, { marginBottom: 0, marginRight: 4 }]}>
                        GST:
                      </Text>
                      {GST_RATES.map((g) => {
                        const active = item.gstPercent === g;
                        return (
                          <TouchableOpacity
                            key={g}
                            style={[compactStyles.chip, active && compactStyles.chipActive]}
                            onPress={() => updateItem(item.id, { gstPercent: g })}
                          >
                            <Text
                              style={[
                                compactStyles.chipText,
                                active && compactStyles.chipTextActive,
                              ]}
                            >
                              {g}%
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.itemCalcBar}>
                    <Text style={styles.itemCalcText}>
                      Base: ₹{formatINR(calc.baseAmount)} + GST: ₹{formatINR(calc.gstAmount)} ={' '}
                      <Text style={{ fontWeight: '700' }}>₹{formatINR(calc.lineTotal)}</Text>
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Summary & Advance Paid */}
          <View style={compactStyles.card}>
            <Text style={compactStyles.sectionTitle}>SUMMARY &amp; ADVANCE</Text>
            <View style={styles.sumRow}>
              <Text style={styles.sumLabel}>Taxable Subtotal</Text>
              <Text style={styles.sumVal}>₹{formatINR(totals.taxableSubtotal)}</Text>
            </View>
            {taxMode === 'INTRA_STATE' ? (
              <>
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>CGST</Text>
                  <Text style={styles.sumVal}>₹{formatINR(totals.totalCgst)}</Text>
                </View>
                <View style={styles.sumRow}>
                  <Text style={styles.sumLabel}>SGST</Text>
                  <Text style={styles.sumVal}>₹{formatINR(totals.totalSgst)}</Text>
                </View>
              </>
            ) : (
              <View style={styles.sumRow}>
                <Text style={styles.sumLabel}>IGST</Text>
                <Text style={styles.sumVal}>₹{formatINR(totals.totalIgst)}</Text>
              </View>
            )}
            <View style={[styles.sumRow, { borderTopWidth: 1, borderColor: COLORS.border, paddingTop: 4 }]}>
              <Text style={[styles.sumLabel, { fontWeight: '700', color: COLORS.ink }]}>
                Grand Total
              </Text>
              <Text style={[styles.sumVal, { fontWeight: '700', fontSize: 14 }]}>
                ₹{formatINR(totals.grandTotal)}
              </Text>
            </View>

            <View style={[compactStyles.fieldWrap, { marginTop: 6 }]}>
              <Text style={compactStyles.label}>Advance Paid (₹)</Text>
              <TextInput
                style={compactStyles.input}
                value={advancePaidText}
                onChangeText={setAdvancePaidText}
                keyboardType="numeric"
                placeholder="0.00"
              />
            </View>

            <View style={styles.sumRow}>
              <Text style={[styles.sumLabel, { fontWeight: '700', color: COLORS.primary }]}>
                Balance Due
              </Text>
              <Text style={[styles.sumVal, { fontWeight: '700', color: COLORS.primary, fontSize: 14 }]}>
                ₹{formatINR(totals.balanceDue)}
              </Text>
            </View>

            <Text style={styles.wordsPreview}>{numberToIndianWords(totals.grandTotal)}</Text>

            <TouchableOpacity
              style={[compactStyles.btnPrimary, { marginTop: 8 }]}
              onPress={() => {
                handleSave(true);
                setMode('PREVIEW');
              }}
            >
              <Text style={compactStyles.btnPrimaryText}>Save &amp; Open Tally Print Preview</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.previewScroll}>
            <TallyInvoicePreview ref={previewRef} document={currentDoc} firm={activeFirm} />
          </ScrollView>
          <ExportActionsBar
            document={currentDoc}
            firm={activeFirm}
            previewRef={previewRef}
            onBeforeExport={() => handleSave(true)}
          />
        </View>
      )}

      {/* Preset Picker Modal */}
      <Modal
        visible={presetModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPresetModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={[compactStyles.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
              <Text style={compactStyles.sectionTitle}>PICK ITEM / SERVICE PRESET</Text>
              <TouchableOpacity onPress={() => setPresetModalVisible(false)}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.danger }}>Close</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 360 }}>
              {presets.length === 0 ? (
                <Text style={{ fontSize: 12, color: COLORS.muted }}>
                  No presets found. Add presets from the sidebar menu.
                </Text>
              ) : (
                presets.map((p) => (
                  <TouchableOpacity
                    key={p.id}
                    style={styles.presetPickRow}
                    onPress={() => addFromPreset(p)}
                  >
                    <Text style={styles.presetPickTitle}>{p.name}</Text>
                    <Text style={styles.presetPickSub}>
                      ₹{formatINR(p.defaultRate)} / {p.defaultUnit} | HSN: {p.hsnSac || '-'} | GST:{' '}
                      {p.defaultGstPercent}%
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 6,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  tabText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  saveTopBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
  },
  saveTopBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  newTopBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.surface,
  },
  newTopBtnText: {
    color: COLORS.primary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  firmBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 3,
    marginBottom: 8,
  },
  firmBannerLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },
  firmBannerName: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.ink,
    flex: 1,
  },
  itemBox: {
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 3,
    padding: 6,
    marginBottom: 8,
    backgroundColor: '#FAFAFA',
  },
  itemIndex: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  itemCalcBar: {
    marginTop: 5,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  itemCalcText: {
    fontSize: 11,
    color: COLORS.ink,
    textAlign: 'right',
  },
  sumRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  sumLabel: {
    fontSize: 12,
    color: COLORS.muted,
  },
  sumVal: {
    fontSize: 12,
    color: COLORS.ink,
    fontWeight: '600',
  },
  wordsPreview: {
    fontSize: 11,
    color: COLORS.muted,
    fontStyle: 'italic',
    marginTop: 4,
  },
  previewScroll: {
    padding: 8,
    paddingBottom: 20,
    backgroundColor: '#E5E7EB',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    padding: 12,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  presetPickRow: {
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  presetPickTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  presetPickSub: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 2,
  },
});
