import React from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { BillDocument, FirmProfile } from '../types/models';
import { calculateDocumentTotals, calculateLineItem } from '../utils/calculations';
import { formatINR, numberToIndianWords } from '../utils/indianCurrency';

interface TallyInvoicePreviewProps {
  document: BillDocument;
  firm: FirmProfile;
}

const SERIF = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, "Times New Roman", serif',
});

const MONO = Platform.select({
  ios: 'Courier New',
  android: 'monospace',
  default: '"Courier New", monospace',
});

function DoubleBorderRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.doubleRowWrap}>
      <View style={styles.totRow}>
        <Text style={[styles.totLabel, styles.boldText]}>{label}</Text>
        <Text style={[styles.totVal, styles.boldText, styles.monoText]}>{value}</Text>
      </View>
      <View style={styles.doubleLineGap} />
      <View style={styles.doubleLineBottom} />
    </View>
  );
}

export const TallyInvoicePreview = React.forwardRef<
  React.ComponentRef<typeof View>,
  TallyInvoicePreviewProps
>(
  ({ document, firm }, ref) => {
    const isInvoice = document.type === 'INVOICE';
    const title = isInvoice ? 'TAX INVOICE' : 'QUOTATION';
    const docNoLabel = isInvoice ? 'Invoice No.' : 'Quotation No.';
    const totals = calculateDocumentTotals(document.items, document.taxMode, document.advancePaid);
    const amountWords = numberToIndianWords(totals.grandTotal);

    return (
      <View ref={ref} collapsable={false} style={styles.sheetOuter}>
        {/* 1. Top Bar */}
        <View style={styles.topBar}>
          <Text style={styles.docTitle}>{title}</Text>
          <Text style={styles.recipientTag}>Original for Recipient</Text>
        </View>

        {/* 2. Header Grid (2 Columns) */}
        <View style={styles.twoColRow}>
          <View style={styles.headerLeft}>
            <View style={styles.firmRow}>
              {firm.logoBase64 ? (
                <Image source={{ uri: firm.logoBase64 }} style={styles.firmLogo} resizeMode="contain" />
              ) : null}
              <View style={styles.flex1}>
                <Text style={styles.firmName}>{firm.name}</Text>
                <Text style={styles.bodyText}>{firm.address}</Text>
                <Text style={styles.bodyText}>
                  Phone: <Text style={styles.monoText}>{firm.phone}</Text> | Email: {firm.email}
                </Text>
                <Text style={styles.bodyText}>
                  <Text style={styles.boldText}>GSTIN: </Text>
                  <Text style={styles.monoText}>{firm.gstin || 'N/A'}</Text>
                  {firm.state ? ` | State: ${firm.state}` : ''}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.headerRight}>
            <View style={styles.metaRow}>
              <Text style={styles.metaKey}>{docNoLabel}</Text>
              <Text style={[styles.metaVal, styles.monoText, styles.boldText]}>
                {document.docNumber}
              </Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaKey}>Date</Text>
              <Text style={[styles.metaVal, styles.monoText]}>{document.date}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaKey}>Event Duration (Days)</Text>
              <Text style={[styles.metaVal, styles.monoText]}>
                {document.eventDurationDays || '1'} Day(s)
              </Text>
            </View>
            <View style={[styles.metaRow, styles.noBorderBottom]}>
              <Text style={styles.metaKey}>Place of Supply</Text>
              <Text style={styles.metaVal}>{document.placeOfSupply || firm.state || '-'}</Text>
            </View>
          </View>
        </View>

        {/* 3. Billed To Box */}
        <View style={styles.billedToBox}>
          <Text style={styles.upperLabel}>BILLED TO</Text>
          <Text style={styles.clientName}>{document.clientName || 'Walk-in / Cash Client'}</Text>
          {document.clientAddress ? <Text style={styles.bodyText}>{document.clientAddress}</Text> : null}
          {document.clientPhone || document.clientGstin ? (
            <Text style={styles.bodyText}>
              {document.clientPhone ? (
                <>
                  Phone: <Text style={styles.monoText}>{document.clientPhone}</Text>
                </>
              ) : null}
              {document.clientPhone && document.clientGstin ? ' | ' : ''}
              {document.clientGstin ? (
                <>
                  GSTIN: <Text style={styles.monoText}>{document.clientGstin}</Text>
                </>
              ) : null}
            </Text>
          ) : null}
          {document.eventNameVenue ? (
            <Text style={styles.bodyText}>
              <Text style={styles.boldText}>Event / Venue: </Text>
              {document.eventNameVenue}
            </Text>
          ) : null}
        </View>

        {/* 4. Itemized Ledger Table */}
        <View style={styles.tableHeaderRow}>
          <Text style={[styles.th, styles.colSno]}>S.No</Text>
          <Text style={[styles.th, styles.colDesc]}>DESCRIPTION OF GOODS / SERVICES</Text>
          <Text style={[styles.th, styles.colHsn]}>HSN/SAC</Text>
          <Text style={[styles.th, styles.colQty]}>Qty & Unit</Text>
          <Text style={[styles.th, styles.colRate, styles.rightText]}>Rate</Text>
          <Text style={[styles.th, styles.colGst, styles.rightText]}>GST %</Text>
          <Text style={[styles.th, styles.colAmt, styles.rightText, styles.noBorderRight]}>
            Amount (₹)
          </Text>
        </View>

        {document.items.length === 0 ? (
          <View style={styles.emptyItemsRow}>
            <Text style={styles.bodyText}>No line items added.</Text>
          </View>
        ) : (
          document.items.map((item, idx) => {
            const calc = calculateLineItem(item, document.taxMode);
            const halfRate = item.gstPercent / 2;
            const gstSubText =
              document.taxMode === 'INTRA_STATE'
                ? `Add: CGST ${halfRate}% (₹${formatINR(calc.cgstAmount)}) + SGST ${halfRate}% (₹${formatINR(calc.sgstAmount)})`
                : `Add: IGST @ ${item.gstPercent}% = ₹${formatINR(calc.igstAmount)}`;
            const isLast = idx === document.items.length - 1;

            return (
              <View
                key={item.id}
                style={[styles.tableRow, isLast && styles.noBorderBottom]}
              >
                <Text style={[styles.td, styles.colSno, styles.monoText]}>{idx + 1}</Text>
                <View style={[styles.td, styles.colDesc]}>
                  <Text style={styles.descMain}>{item.description || '-'}</Text>
                  <Text style={styles.gstSub}>{gstSubText}</Text>
                </View>
                <Text style={[styles.td, styles.colHsn, styles.monoText]}>
                  {item.hsnSac || '-'}
                </Text>
                <Text style={[styles.td, styles.colQty, styles.monoText]}>
                  {item.quantity} {item.unit}
                </Text>
                <Text style={[styles.td, styles.colRate, styles.monoText, styles.rightText]}>
                  {formatINR(item.rate)}
                </Text>
                <Text style={[styles.td, styles.colGst, styles.monoText, styles.rightText]}>
                  {item.gstPercent}%
                </Text>
                <View style={[styles.td, styles.colAmt, styles.noBorderRight]}>
                  <Text style={[styles.monoText, styles.rightText, styles.bodyText]}>
                    {formatINR(calc.baseAmount)}
                  </Text>
                  <Text style={[styles.gstSubAmt, styles.rightText]}>
                    {formatINR(calc.gstAmount)}
                  </Text>
                </View>
              </View>
            );
          })
        )}

        {/* 5. Totals & Words Grid */}
        <View style={styles.totalsGrid}>
          <View style={styles.totalsLeft}>
            <View style={styles.wordsBox}>
              <Text style={styles.upperLabel}>TOTAL AMOUNT IN WORDS</Text>
              <Text style={[styles.bodyText, styles.boldText, { marginTop: 2 }]}>
                {amountWords}
              </Text>
            </View>
            <View style={styles.bankBox}>
              <Text style={styles.upperLabel}>BANK DETAILS</Text>
              <Text style={[styles.monoText, { fontSize: 8.5, marginTop: 2, color: '#000' }]}>
                {firm.bankDetails || 'N/A'}
              </Text>
            </View>
          </View>

          <View style={styles.totalsRight}>
            <View style={styles.totRow}>
              <Text style={styles.totLabel}>Taxable Subtotal</Text>
              <Text style={[styles.totVal, styles.monoText]}>
                {formatINR(totals.taxableSubtotal)}
              </Text>
            </View>
            {document.taxMode === 'INTRA_STATE' ? (
              <>
                <View style={styles.totRow}>
                  <Text style={styles.totLabel}>Add: CGST</Text>
                  <Text style={[styles.totVal, styles.monoText]}>
                    {formatINR(totals.totalCgst)}
                  </Text>
                </View>
                <View style={styles.totRow}>
                  <Text style={styles.totLabel}>Add: SGST</Text>
                  <Text style={[styles.totVal, styles.monoText]}>
                    {formatINR(totals.totalSgst)}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.totRow}>
                <Text style={styles.totLabel}>Add: IGST</Text>
                <Text style={[styles.totVal, styles.monoText]}>
                  {formatINR(totals.totalIgst)}
                </Text>
              </View>
            )}

            <DoubleBorderRow label="Grand Total (₹)" value={formatINR(totals.grandTotal)} />

            <View style={styles.totRow}>
              <Text style={styles.totLabel}>Advance Paid</Text>
              <Text style={[styles.totVal, styles.monoText]}>{formatINR(totals.advancePaid)}</Text>
            </View>

            <DoubleBorderRow label="Balance Due (₹)" value={formatINR(totals.balanceDue)} />
          </View>
        </View>

        {/* 6. Footer Box */}
        <View style={styles.footerGrid}>
          <View style={styles.footerLeft}>
            <Text style={styles.upperLabel}>TERMS &amp; CONDITIONS</Text>
            <Text style={[styles.bodyText, { fontSize: 8.5, marginTop: 2 }]}>
              {firm.termsAndConditions}
            </Text>
          </View>
          <View style={styles.footerRight}>
            <Text style={styles.forFirm}>For {firm.name}</Text>
            {firm.signatureBase64 ? (
              <Image
                source={{ uri: firm.signatureBase64 }}
                style={styles.sigImg}
                resizeMode="contain"
              />
            ) : (
              <View style={styles.sigSpacer} />
            )}
            <Text style={[styles.upperLabel, { textAlign: 'right' }]}>AUTHORISED SIGNATORY</Text>
          </View>
        </View>
      </View>
    );
  }
);

TallyInvoicePreview.displayName = 'TallyInvoicePreview';

const styles = StyleSheet.create({
  sheetOuter: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#000000',
    width: '100%',
  },
  flex1: { flex: 1 },
  boldText: { fontWeight: '700' },
  rightText: { textAlign: 'right' },
  noBorderBottom: { borderBottomWidth: 0 },
  noBorderRight: { borderRightWidth: 0 },
  bodyText: {
    fontFamily: SERIF,
    fontSize: 9.5,
    lineHeight: 13,
    color: '#000000',
    textAlign: 'left',
  },
  monoText: {
    fontFamily: MONO,
    fontSize: 9,
    color: '#000000',
    fontVariant: ['tabular-nums'],
  },
  upperLabel: {
    fontFamily: SERIF,
    fontSize: 8.5,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#000000',
    textAlign: 'left',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  docTitle: {
    fontFamily: SERIF,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#000000',
    textAlign: 'left',
  },
  recipientTag: {
    fontFamily: SERIF,
    fontSize: 8.5,
    fontStyle: 'italic',
    color: '#000000',
  },
  twoColRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  headerLeft: {
    width: '56%',
    padding: 6,
    borderRightWidth: 1,
    borderRightColor: '#000000',
  },
  headerRight: {
    width: '44%',
  },
  firmRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  firmLogo: {
    width: 38,
    height: 38,
    borderWidth: 1,
    borderColor: '#000000',
  },
  firmName: {
    fontFamily: SERIF,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    color: '#000000',
    marginBottom: 2,
    textAlign: 'left',
  },
  metaRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  metaKey: {
    width: '48%',
    paddingHorizontal: 5,
    paddingVertical: 3.5,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    fontFamily: SERIF,
    fontSize: 8.5,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'left',
  },
  metaVal: {
    width: '52%',
    paddingHorizontal: 5,
    paddingVertical: 3.5,
    fontFamily: SERIF,
    fontSize: 8.5,
    color: '#000000',
    textAlign: 'left',
  },
  billedToBox: {
    padding: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  clientName: {
    fontFamily: SERIF,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#000000',
    marginTop: 2,
    textAlign: 'left',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    borderTopWidth: 0,
  },
  th: {
    paddingHorizontal: 3,
    paddingVertical: 4,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    fontFamily: SERIF,
    fontSize: 8,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    color: '#000000',
    textAlign: 'left',
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  emptyItemsRow: {
    padding: 6,
  },
  td: {
    paddingHorizontal: 3,
    paddingVertical: 4,
    borderRightWidth: 1,
    borderRightColor: '#000000',
  },
  colSno: { width: '7%' },
  colDesc: { width: '37%' },
  colHsn: { width: '11%' },
  colQty: { width: '13%' },
  colRate: { width: '11%' },
  colGst: { width: '7%' },
  colAmt: { width: '14%' },
  descMain: {
    fontFamily: SERIF,
    fontSize: 9,
    fontWeight: '600',
    color: '#000000',
    textAlign: 'left',
  },
  gstSub: {
    fontFamily: MONO,
    fontSize: 7.5,
    color: '#000000',
    paddingLeft: 6,
    marginTop: 2,
    textAlign: 'left',
  },
  gstSubAmt: {
    fontFamily: MONO,
    fontSize: 7.5,
    color: '#000000',
    marginTop: 2,
  },
  totalsGrid: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#000000',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  totalsLeft: {
    width: '54%',
    borderRightWidth: 1,
    borderRightColor: '#000000',
  },
  wordsBox: {
    padding: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  bankBox: {
    padding: 5,
  },
  totalsRight: {
    width: '46%',
  },
  totRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
  },
  totLabel: {
    width: '55%',
    paddingHorizontal: 5,
    paddingVertical: 4,
    borderRightWidth: 1,
    borderRightColor: '#000000',
    fontFamily: SERIF,
    fontSize: 9,
    color: '#000000',
    textAlign: 'left',
  },
  totVal: {
    width: '45%',
    paddingHorizontal: 5,
    paddingVertical: 4,
    textAlign: 'right',
    fontSize: 9,
    color: '#000000',
  },
  doubleRowWrap: {
    borderTopWidth: 1,
    borderTopColor: '#000000',
  },
  doubleLineGap: {
    height: 1.5,
    backgroundColor: '#FFFFFF',
  },
  doubleLineBottom: {
    height: 1,
    backgroundColor: '#000000',
  },
  footerGrid: {
    flexDirection: 'row',
  },
  footerLeft: {
    width: '58%',
    padding: 6,
    borderRightWidth: 1,
    borderRightColor: '#000000',
  },
  footerRight: {
    width: '42%',
    padding: 6,
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  forFirm: {
    fontFamily: SERIF,
    fontSize: 9,
    fontWeight: '700',
    color: '#000000',
    textAlign: 'right',
  },
  sigImg: {
    width: 100,
    height: 36,
    marginVertical: 4,
  },
  sigSpacer: {
    height: 36,
  },
});
