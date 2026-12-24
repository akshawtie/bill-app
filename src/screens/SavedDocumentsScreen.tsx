import React, { useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useApp } from '../context/AppContext';
import { BillDocument, DocumentType } from '../types/models';
import { DrawerParamList } from '../navigation/types';
import { calculateDocumentTotals } from '../utils/calculations';
import { formatINR } from '../utils/indianCurrency';
import { COLORS, compactStyles } from '../utils/compactTheme';

type FilterTab = 'ALL' | 'QUOTATION' | 'INVOICE';

export function SavedDocumentsScreen() {
  const navigation = useNavigation<DrawerNavigationProp<DrawerParamList>>();
  const { documents, deleteDocument, convertDocument } = useApp();
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [query, setQuery] = useState('');

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filter !== 'ALL' && doc.type !== filter) return false;
      if (!q) return true;
      return (
        doc.clientName.toLowerCase().includes(q) ||
        doc.docNumber.toLowerCase().includes(q) ||
        doc.eventNameVenue.toLowerCase().includes(q)
      );
    });
  }, [documents, filter, query]);

  const openDocument = (doc: BillDocument) => {
    const targetRoute = doc.type === 'QUOTATION' ? 'GenerateQuotation' : 'GenerateBill';
    navigation.navigate(targetRoute, { documentId: doc.id, nonce: Date.now() });
  };

  const handleConvert = (doc: BillDocument) => {
    const targetType: DocumentType = doc.type === 'QUOTATION' ? 'INVOICE' : 'QUOTATION';
    const created = convertDocument(doc.id, targetType);
    if (!created) return;
    const targetRoute = targetType === 'QUOTATION' ? 'GenerateQuotation' : 'GenerateBill';
    navigation.navigate(targetRoute, { documentId: created.id, nonce: Date.now() });
  };

  const confirmDelete = (doc: BillDocument) => {
    Alert.alert('Delete Document', `Delete ${doc.docNumber} (${doc.clientName || 'Client'})?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteDocument(doc.id) },
    ]);
  };

  return (
    <View style={compactStyles.screen}>
      {/* Search & Filter Header */}
      <View style={styles.filterHeader}>
        <TextInput
          style={compactStyles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Search by client name, event, or doc no..."
          clearButtonMode="while-editing"
        />
        <View style={[compactStyles.row, { marginTop: 6 }]}>
          {(['ALL', 'QUOTATION', 'INVOICE'] as FilterTab[]).map((tab) => {
            const active = filter === tab;
            const label =
              tab === 'ALL' ? 'All' : tab === 'QUOTATION' ? 'Quotations' : 'Bills / Invoices';
            return (
              <TouchableOpacity
                key={tab}
                style={[compactStyles.chip, active && compactStyles.chipActive, { flex: 1, alignItems: 'center' }]}
                onPress={() => setFilter(tab)}
              >
                <Text style={[compactStyles.chipText, active && compactStyles.chipTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView contentContainerStyle={compactStyles.scrollContent}>
        {filteredDocs.length === 0 ? (
          <View style={compactStyles.card}>
            <Text style={{ fontSize: 12, color: COLORS.muted }}>
              {documents.length === 0
                ? 'No saved bills or quotations yet. Create one from the sidebar menu.'
                : 'No matching documents found.'}
            </Text>
          </View>
        ) : (
          filteredDocs.map((doc) => {
            const totals = calculateDocumentTotals(doc.items, doc.taxMode, doc.advancePaid);
            const isQuote = doc.type === 'QUOTATION';
            return (
              <View key={doc.id} style={compactStyles.card}>
                <View style={[compactStyles.row, { justifyContent: 'space-between' }]}>
                  <View style={[compactStyles.row, { gap: 6 }]}>
                    <View
                      style={[
                        styles.typeBadge,
                        { backgroundColor: isQuote ? COLORS.badgeQuote : COLORS.badgeInvoice },
                      ]}
                    >
                      <Text
                        style={[
                          styles.typeBadgeText,
                          { color: isQuote ? COLORS.badgeQuoteText : COLORS.badgeInvoiceText },
                        ]}
                      >
                        {isQuote ? 'QUOTATION' : 'TAX INVOICE'}
                      </Text>
                    </View>
                    <Text style={styles.docNo}>{doc.docNumber}</Text>
                  </View>
                  <Text style={styles.docDate}>{doc.date}</Text>
                </View>

                <Text style={styles.clientName}>{doc.clientName || 'Walk-in / Cash Client'}</Text>
                {doc.eventNameVenue ? (
                  <Text style={styles.metaText}>{doc.eventNameVenue}</Text>
                ) : null}

                <View style={[compactStyles.row, { justifyContent: 'space-between', marginTop: 4 }]}>
                  <Text style={styles.metaText}>
                    {doc.items.length} item(s) | {doc.taxMode === 'INTRA_STATE' ? 'CGST+SGST' : 'IGST'}
                  </Text>
                  <Text style={styles.totalAmount}>₹{formatINR(totals.grandTotal)}</Text>
                </View>

                <View style={[compactStyles.row, { marginTop: 8 }]}>
                  <TouchableOpacity
                    style={[compactStyles.btnPrimary, { flex: 1 }]}
                    onPress={() => openDocument(doc)}
                  >
                    <Text style={compactStyles.btnPrimaryText}>Open / Export</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[compactStyles.btnOutline, { flex: 1.2 }]}
                    onPress={() => handleConvert(doc)}
                  >
                    <Text style={compactStyles.btnOutlineText}>
                      {isQuote ? 'Convert to Bill' : 'Convert to Quotation'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={compactStyles.btnDanger}
                    onPress={() => confirmDelete(doc)}
                  >
                    <Text style={compactStyles.btnDangerText}>Del</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  filterHeader: {
    padding: 8,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  typeBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 3,
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  docNo: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.ink,
  },
  docDate: {
    fontSize: 11,
    color: COLORS.muted,
  },
  clientName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
    marginTop: 4,
  },
  metaText: {
    fontSize: 11,
    color: COLORS.muted,
  },
  totalAmount: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.ink,
  },
});
