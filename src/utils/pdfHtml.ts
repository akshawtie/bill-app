import { BillDocument, FirmProfile } from '../types/models';
import { calculateDocumentTotals, calculateLineItem } from './calculations';
import { formatINR, numberToIndianWords } from './indianCurrency';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nl2br(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, '<br/>');
}

export function generateInvoiceHtml(doc: BillDocument, firm: FirmProfile): string {
  const isInvoice = doc.type === 'INVOICE';
  const title = isInvoice ? 'TAX INVOICE' : 'QUOTATION';
  const docNoLabel = isInvoice ? 'Invoice No.' : 'Quotation No.';
  const totals = calculateDocumentTotals(doc.items, doc.taxMode, doc.advancePaid);
  const amountWords = numberToIndianWords(totals.grandTotal);

  const itemRowsHtml = doc.items
    .map((item, idx) => {
      const calc = calculateLineItem(item, doc.taxMode);
      const halfRate = item.gstPercent / 2;
      const gstSubText =
        doc.taxMode === 'INTRA_STATE'
          ? `Add: CGST ${halfRate}% (&#8377;${formatINR(calc.cgstAmount)}) + SGST ${halfRate}% (&#8377;${formatINR(calc.sgstAmount)})`
          : `Add: IGST @ ${item.gstPercent}% = &#8377;${formatINR(calc.igstAmount)}`;

      return `
        <tr class="item-row">
          <td class="col-sno mono">${idx + 1}</td>
          <td class="col-desc">
            <div class="desc-main">${escapeHtml(item.description || '-')}</div>
            <div class="gst-sub mono">${gstSubText}</div>
          </td>
          <td class="col-hsn mono">${escapeHtml(item.hsnSac || '-')}</td>
          <td class="col-qty mono">${item.quantity} ${escapeHtml(item.unit || '')}</td>
          <td class="col-rate mono num">${formatINR(item.rate)}</td>
          <td class="col-gst mono num">${item.gstPercent}%</td>
          <td class="col-amt mono num">
            <div>${formatINR(calc.baseAmount)}</div>
            <div class="gst-sub-amt">${formatINR(calc.gstAmount)}</div>
          </td>
        </tr>
      `;
    })
    .join('');

  const taxSummaryRows =
    doc.taxMode === 'INTRA_STATE'
      ? `
        <tr>
          <td class="tot-label">Add: CGST</td>
          <td class="tot-val mono num">${formatINR(totals.totalCgst)}</td>
        </tr>
        <tr>
          <td class="tot-label">Add: SGST</td>
          <td class="tot-val mono num">${formatINR(totals.totalSgst)}</td>
        </tr>
      `
      : `
        <tr>
          <td class="tot-label">Add: IGST</td>
          <td class="tot-val mono num">${formatINR(totals.totalIgst)}</td>
        </tr>
      `;

  const logoHtml = firm.logoBase64
    ? `<img src="${firm.logoBase64}" class="firm-logo" alt="Logo" />`
    : '';

  const signatureHtml = firm.signatureBase64
    ? `<img src="${firm.signatureBase64}" class="sig-img" alt="Signature" />`
    : `<div class="sig-spacer"></div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(doc.docNumber)}</title>
<style>
  @page {
    size: A4;
    margin: 10mm;
  }
  * {
    box-sizing: border-box;
    border-radius: 0 !important;
    box-shadow: none !important;
  }
  body {
    margin: 0;
    padding: 0;
    background: #FFFFFF;
    color: #000000;
    font-family: 'Times New Roman', Georgia, serif;
    font-size: 11px;
    line-height: 1.35;
  }
  .mono {
    font-family: 'Courier New', Courier, monospace;
    font-variant-numeric: tabular-nums;
  }
  .upper-label {
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-size: 10px;
  }
  .num {
    text-align: right;
  }
  .sheet {
    width: 100%;
    border: 1px solid #000000;
    background: #FFFFFF;
  }
  /* 1. Top Bar */
  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 8px;
    border-bottom: 1px solid #000000;
  }
  .doc-title {
    font-size: 15px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    text-align: left;
  }
  .recipient-tag {
    font-size: 10px;
    font-style: italic;
    text-align: right;
  }
  /* 2. Header Grid (2 Columns) */
  .header-grid {
    display: table;
    width: 100%;
    table-layout: fixed;
    border-bottom: 1px solid #000000;
  }
  .header-left {
    display: table-cell;
    width: 58%;
    padding: 8px;
    border-right: 1px solid #000000;
    vertical-align: top;
    text-align: left;
  }
  .header-right {
    display: table-cell;
    width: 42%;
    vertical-align: top;
    text-align: left;
  }
  .firm-row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }
  .firm-logo {
    width: 48px;
    height: 48px;
    object-fit: contain;
    border: 1px solid #000000;
    flex-shrink: 0;
  }
  .firm-name {
    font-size: 14px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 2px;
  }
  .firm-meta {
    font-size: 10.5px;
    margin-top: 2px;
  }
  .meta-table {
    width: 100%;
    border-collapse: collapse;
  }
  .meta-table td {
    padding: 4px 7px;
    border-bottom: 1px solid #000000;
    text-align: left;
    vertical-align: top;
    font-size: 10.5px;
  }
  .meta-table tr:last-child td {
    border-bottom: none;
  }
  .meta-k {
    width: 46%;
    font-weight: 700;
    border-right: 1px solid #000000;
  }
  /* 3. Billed To Box */
  .billed-to {
    padding: 7px 8px;
    border-bottom: 1px solid #000000;
    text-align: left;
  }
  .client-name {
    font-size: 12px;
    font-weight: 700;
    margin-top: 2px;
  }
  /* 4. Itemized Ledger Table */
  .ledger-table {
    width: 100%;
    border-collapse: collapse;
    border-bottom: 1px solid #000000;
  }
  .ledger-table th {
    border-bottom: 1px solid #000000;
    border-right: 1px solid #000000;
    padding: 5px 5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-size: 9.5px;
    text-align: left;
    background: #FFFFFF;
  }
  .ledger-table th.num {
    text-align: right;
  }
  .ledger-table th:last-child,
  .ledger-table td:last-child {
    border-right: none;
  }
  .ledger-table td {
    border-right: 1px solid #000000;
    border-bottom: 1px solid #000000;
    padding: 5px 5px;
    vertical-align: top;
    font-size: 10.5px;
  }
  .ledger-table tr.item-row:last-child td {
    border-bottom: none;
  }
  .col-sno { width: 5%; text-align: left; }
  .col-desc { width: 41%; text-align: left; }
  .col-hsn { width: 10%; text-align: left; }
  .col-qty { width: 12%; text-align: left; }
  .col-rate { width: 11%; }
  .col-gst { width: 7%; }
  .col-amt { width: 14%; }
  .desc-main {
    font-weight: 600;
  }
  .gst-sub {
    margin-top: 2px;
    padding-left: 10px;
    font-size: 9px;
    color: #000000;
  }
  .gst-sub-amt {
    margin-top: 2px;
    font-size: 9px;
  }
  /* 5. Totals & Words Grid */
  .totals-grid {
    display: table;
    width: 100%;
    table-layout: fixed;
    border-bottom: 1px solid #000000;
  }
  .totals-left {
    display: table-cell;
    width: 55%;
    border-right: 1px solid #000000;
    vertical-align: top;
    text-align: left;
  }
  .words-box {
    padding: 7px 8px;
    border-bottom: 1px solid #000000;
  }
  .bank-box {
    padding: 7px 8px;
  }
  .totals-right {
    display: table-cell;
    width: 45%;
    vertical-align: top;
  }
  .tot-table {
    width: 100%;
    border-collapse: collapse;
  }
  .tot-table td {
    padding: 5px 7px;
    border-bottom: 1px solid #000000;
    font-size: 10.5px;
  }
  .tot-table tr:last-child td {
    border-bottom: none;
  }
  .tot-label {
    text-align: left;
    font-weight: 600;
    border-right: 1px solid #000000;
    width: 56%;
  }
  .tot-val {
    width: 44%;
  }
  .double-row td {
    font-weight: 700;
    font-size: 11.5px;
    border-top: 1px solid #000000;
    border-bottom: 3px double #000000 !important;
  }
  /* 6. Footer Box */
  .footer-grid {
    display: table;
    width: 100%;
    table-layout: fixed;
  }
  .footer-left {
    display: table-cell;
    width: 60%;
    padding: 8px;
    border-right: 1px solid #000000;
    vertical-align: top;
    text-align: left;
    font-size: 9.5px;
  }
  .footer-right {
    display: table-cell;
    width: 40%;
    padding: 8px;
    vertical-align: top;
    text-align: right;
  }
  .for-firm {
    font-weight: 700;
    font-size: 10.5px;
    text-align: right;
  }
  .sig-img {
    height: 44px;
    max-width: 140px;
    object-fit: contain;
    margin: 6px 0;
  }
  .sig-spacer {
    height: 48px;
  }
</style>
</head>
<body>
  <div class="sheet">
    <!-- 1. Top Bar -->
    <div class="top-bar">
      <div class="doc-title">${title}</div>
      <div class="recipient-tag">Original for Recipient</div>
    </div>

    <!-- 2. Header Grid -->
    <div class="header-grid">
      <div class="header-left">
        <div class="firm-row">
          ${logoHtml}
          <div>
            <div class="firm-name">${escapeHtml(firm.name)}</div>
            <div class="firm-meta">${nl2br(firm.address)}</div>
            <div class="firm-meta">Phone: <span class="mono">${escapeHtml(firm.phone)}</span> | Email: ${escapeHtml(firm.email)}</div>
            <div class="firm-meta"><strong>GSTIN:</strong> <span class="mono">${escapeHtml(firm.gstin || 'N/A')}</span> | State: ${escapeHtml(firm.state || 'N/A')}</div>
          </div>
        </div>
      </div>
      <div class="header-right">
        <table class="meta-table">
          <tr>
            <td class="meta-k">${docNoLabel}</td>
            <td class="mono"><strong>${escapeHtml(doc.docNumber)}</strong></td>
          </tr>
          <tr>
            <td class="meta-k">Date</td>
            <td class="mono">${escapeHtml(doc.date)}</td>
          </tr>
          <tr>
            <td class="meta-k">Event Duration (Days)</td>
            <td class="mono">${escapeHtml(doc.eventDurationDays || '1')} Day(s)</td>
          </tr>
          <tr>
            <td class="meta-k">Place of Supply</td>
            <td>${escapeHtml(doc.placeOfSupply || firm.state || '-')}</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- 3. Billed To Box -->
    <div class="billed-to">
      <div class="upper-label">BILLED TO</div>
      <div class="client-name">${escapeHtml(doc.clientName || 'Walk-in / Cash Client')}</div>
      ${doc.clientAddress ? `<div>${nl2br(doc.clientAddress)}</div>` : ''}
      <div>
        ${doc.clientPhone ? `Phone: <span class="mono">${escapeHtml(doc.clientPhone)}</span>` : ''}
        ${doc.clientGstin ? `${doc.clientPhone ? ' | ' : ''}GSTIN: <span class="mono">${escapeHtml(doc.clientGstin)}</span>` : ''}
      </div>
      ${doc.eventNameVenue ? `<div><strong>Event / Venue:</strong> ${escapeHtml(doc.eventNameVenue)}</div>` : ''}
    </div>

    <!-- 4. Itemized Ledger Table -->
    <table class="ledger-table">
      <thead>
        <tr>
          <th class="col-sno">S.No</th>
          <th class="col-desc">DESCRIPTION OF GOODS / SERVICES</th>
          <th class="col-hsn">HSN/SAC</th>
          <th class="col-qty">Qty &amp; Unit</th>
          <th class="col-rate num">Rate</th>
          <th class="col-gst num">GST %</th>
          <th class="col-amt num">Amount (&#8377;)</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml || '<tr><td colspan="7" style="text-align:left;padding:8px;">No line items added.</td></tr>'}
      </tbody>
    </table>

    <!-- 5. Totals & Words Grid -->
    <div class="totals-grid">
      <div class="totals-left">
        <div class="words-box">
          <div class="upper-label">TOTAL AMOUNT IN WORDS</div>
          <div style="margin-top:2px;"><strong>${escapeHtml(amountWords)}</strong></div>
        </div>
        <div class="bank-box">
          <div class="upper-label">BANK DETAILS</div>
          <div class="mono" style="margin-top:2px;font-size:9.5px;">${nl2br(firm.bankDetails || 'N/A')}</div>
        </div>
      </div>
      <div class="totals-right">
        <table class="tot-table">
          <tr>
            <td class="tot-label">Taxable Subtotal</td>
            <td class="tot-val mono num">${formatINR(totals.taxableSubtotal)}</td>
          </tr>
          ${taxSummaryRows}
          <tr class="double-row">
            <td class="tot-label">Grand Total (&#8377;)</td>
            <td class="tot-val mono num">${formatINR(totals.grandTotal)}</td>
          </tr>
          <tr>
            <td class="tot-label">Advance Paid</td>
            <td class="tot-val mono num">${formatINR(totals.advancePaid)}</td>
          </tr>
          <tr class="double-row">
            <td class="tot-label">Balance Due (&#8377;)</td>
            <td class="tot-val mono num">${formatINR(totals.balanceDue)}</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- 6. Footer Box -->
    <div class="footer-grid">
      <div class="footer-left">
        <div class="upper-label">TERMS &amp; CONDITIONS</div>
        <div style="margin-top:3px;">${nl2br(firm.termsAndConditions || '')}</div>
      </div>
      <div class="footer-right">
        <div class="for-firm">For ${escapeHtml(firm.name)}</div>
        ${signatureHtml}
        <div class="upper-label">AUTHORISED SIGNATORY</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
