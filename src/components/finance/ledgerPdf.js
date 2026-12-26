import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { formatDay, modeLabel } from '@/lib/finance/shared';
import { headName } from './ledger';

/*
 * The ledger as a printable A4 statement: who made it and when, what was
 * filtered, the totals, the categories against their budgets, and every
 * entry with its running balance. Loaded only when someone asks for a PDF.
 *
 * The PDF uses the built-in Helvetica, which covers English and Western
 * European text but not the rupee sign, so amounts are plain numbers in
 * columns marked INR, the way bank statements print them.
 */

const INK = [21, 22, 28];
const MUTE = [104, 107, 124];
const LINE = [226, 226, 233];
const SOFT = [246, 246, 249];
const ACCENT = [139, 92, 246];
const OUT = [176, 64, 28];
const IN = [13, 118, 76];

const MARGIN = 40;
const FOOTER = 46;
const BODY_SIZE = 8;
const LINE_FACTOR = 1.15;

const NUMBER = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const STAMP = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

/** 1234567 paise as "12,345.67", with a plain minus for less than zero. */
const amount = (paise) => `${paise < 0 ? '-' : ''}${NUMBER.format(Math.abs(paise) / 100)}`;
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/**
 * Text Helvetica can draw: Latin-1 plus the Windows extras (dashes, curly
 * quotes, the euro). The rupee sign becomes "Rs"; anything else becomes "?".
 */
export function pdfText(value) {
    return String(value ?? '')
        .replace(/₹\s*/g, 'Rs ')
        .replace(/\u2212/g, '-')
        .replace(/[\u2000-\u200b\u202f\u205f\u3000]/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/[^\x20-\x7e\xa0-\xff€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]+/gu, '?')
        .trim();
}

/** The filters in words, e.g. ["Money out only", "Mechanical", "1 Sept 2026 – 30 Nov 2026"]. */
function describeFilters(filters, budgetsById) {
    const parts = [];
    if (filters.type === 'debit') parts.push('Money out only');
    if (filters.type === 'credit') parts.push('Money in only');
    if (filters.head === 'unbudgeted') parts.push('Uncategorised');
    else if (filters.head.startsWith('budget:')) parts.push(budgetsById.get(filters.head.slice(7))?.name ?? 'Removed category');
    else if (filters.head.startsWith('source:')) parts.push(`From ${filters.head.slice(7)}`);
    if (filters.from && filters.to) parts.push(`${formatDay(filters.from)} – ${formatDay(filters.to)}`);
    else if (filters.from) parts.push(`From ${formatDay(filters.from)}`);
    else if (filters.to) parts.push(`Up to ${formatDay(filters.to)}`);
    if (filters.search.trim()) parts.push(`Matching “${filters.search.trim()}”`);
    return parts;
}

/** One summary box: a small label, a figure that shrinks to fit, and a note. */
function figureBox(doc, { x, y, width, height, label, value, note, color }) {
    doc.setDrawColor(...LINE);
    doc.setFillColor(...SOFT);
    doc.setLineWidth(0.6);
    doc.roundedRect(x, y, width, height, 5, 5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...MUTE);
    doc.text(label.toUpperCase(), x + 10, y + 15, { charSpace: 0.6 });

    let size = 13;
    doc.setFontSize(size);
    while (size > 8 && doc.getTextWidth(value) > width - 20) {
        size -= 0.5;
        doc.setFontSize(size);
    }
    doc.setTextColor(...color);
    doc.text(value, x + 10, y + 33);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...MUTE);
    doc.text(note, x + 10, y + 45);
}

function sectionTitle(doc, text, y) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...INK);
    doc.text(text, MARGIN, y);
}

const TABLE_BASE = {
    theme: 'plain',
    margin: { left: MARGIN, right: MARGIN, top: MARGIN, bottom: FOOTER },
    styles: { font: 'helvetica', fontSize: BODY_SIZE, textColor: INK, cellPadding: { top: 5, right: 6, bottom: 5, left: 6 }, lineColor: LINE, valign: 'top' },
    headStyles: { fillColor: SOFT, textColor: MUTE, fontStyle: 'bold', fontSize: 7, lineWidth: { bottom: 0.6 } },
    bodyStyles: { lineWidth: { bottom: 0.4 } },
    footStyles: { fillColor: SOFT, textColor: INK, fontStyle: 'bold', lineWidth: { top: 0.6 } },
    showFoot: 'lastPage',
};

/**
 * Builds the statement and returns it as a PDF Blob.
 * `rows` are the entries shown, in the order shown; `totals` and `usage`
 * cover the whole ledger.
 */
export function makeLedgerPdf({ rows, allCount, balanceById, budgetsById, usage, totals, filters, generatedBy, now = new Date() }) {
    const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const contentWidth = pageWidth - MARGIN * 2;
    const stamp = pdfText(STAMP.format(now));
    const filterParts = describeFilters(filters, budgetsById).map(pdfText);
    const filtered = filterParts.length > 0;

    doc.setProperties({
        title: 'Team ARC ledger statement',
        subject: filtered ? `Ledger, ${filterParts.join(', ')}` : 'Ledger, all entries',
        author: pdfText(generatedBy) || 'Team ARC',
        creator: 'Team ARC finance page',
    });
    doc.setLanguage('en-IN');

    // ------------------------------------------------------------ heading
    let y = MARGIN;
    doc.setFillColor(...ACCENT);
    doc.rect(MARGIN, y, 26, 3, 'F');

    y += 20;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTE);
    doc.text('TEAM ARC  ·  FINANCE', MARGIN, y, { charSpace: 1.2 });
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated ${stamp}`, pageWidth - MARGIN, y, { align: 'right' });

    y += 24;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(21);
    doc.setTextColor(...INK);
    doc.text('Ledger statement', MARGIN, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTE);
    if (generatedBy) doc.text(`by ${pdfText(generatedBy)}`, pageWidth - MARGIN, y, { align: 'right' });

    y += 18;
    doc.setFontSize(9);
    const order = filters.order === 'newest' ? 'newest first' : 'oldest first';
    const scope = filtered
        ? `Showing ${rows.length} of ${plural(allCount, 'entry', 'entries')}: ${filterParts.join(' · ')}. Listed ${order}.`
        : `All ${plural(rows.length, 'entry', 'entries')}, listed ${order}.`;
    const scopeLines = doc.splitTextToSize(`${scope} Amounts are in Indian rupees (INR).`, contentWidth);
    doc.text(scopeLines, MARGIN, y);
    y += scopeLines.length * 9 * LINE_FACTOR + 10;

    // ------------------------------------------------------------ figures
    let moneyIn = 0;
    let moneyOut = 0;
    let countIn = 0;
    for (const entry of rows) {
        if (entry.type === 'credit') {
            moneyIn += entry.amount;
            countIn += 1;
        } else {
            moneyOut += entry.amount;
        }
    }
    const net = moneyIn - moneyOut;
    const gap = 8;
    const boxWidth = (contentWidth - gap * 3) / 4;
    const boxes = [
        { label: 'Money in', value: amount(moneyIn), note: plural(countIn, 'credit', 'credits'), color: IN },
        { label: 'Money out', value: amount(moneyOut), note: plural(rows.length - countIn, 'expense', 'expenses'), color: OUT },
        { label: 'Net', value: amount(net), note: filtered ? 'Of the entries shown' : 'Money in minus money out', color: net < 0 ? OUT : INK },
        { label: 'Balance', value: amount(totals.balance), note: 'Whole ledger, to date', color: totals.balance < 0 ? OUT : INK },
    ];
    boxes.forEach((box, i) => figureBox(doc, { ...box, x: MARGIN + i * (boxWidth + gap), y, width: boxWidth, height: 54 }));
    y += 54 + 26;

    // ------------------------------------------------------------ categories
    // Budgets are for the whole ledger, so they only appear when nothing is filtered out.
    if (!filtered && usage.rows.length) {
        sectionTitle(doc, 'Expense categories', y);
        const body = usage.rows.map((row) => [
            pdfText(row.budget.name),
            amount(row.spent),
            row.hasBudget ? amount(row.budget.amount) : 'No budget',
            row.hasBudget ? (row.remaining >= 0 ? amount(row.remaining) : `${amount(-row.remaining)} over`) : '',
        ]);
        if (usage.unbudgeted > 0) body.push(['Uncategorised', amount(usage.unbudgeted), 'No budget', '']);
        autoTable(doc, {
            ...TABLE_BASE,
            startY: y + 8,
            head: [['Category', 'Spent (INR)', 'Budget (INR)', 'Left (INR)']],
            body,
            foot: [['Total', amount(totals.moneyOut), usage.allocated > 0 ? amount(usage.allocated) : '', usage.allocated > 0 ? (usage.remaining >= 0 ? amount(usage.remaining) : `${amount(-usage.remaining)} over`) : '']],
            columnStyles: { 1: { halign: 'right', cellWidth: 92 }, 2: { halign: 'right', cellWidth: 92 }, 3: { halign: 'right', cellWidth: 92 } },
            didParseCell(data) {
                if (data.section !== 'body' && data.column.index > 0) data.cell.styles.halign = 'right';
                if (data.section !== 'body') return;
                if (data.cell.raw === 'No budget' || data.column.index === 3) data.cell.styles.textColor = MUTE;
                if (data.column.index === 3 && String(data.cell.raw).endsWith('over')) data.cell.styles.textColor = OUT;
            },
        });
        y = doc.lastAutoTable.finalY + 30;
    }

    // ------------------------------------------------------------ entries
    if (y > pageHeight - FOOTER - 80) {
        doc.addPage();
        y = MARGIN + 12;
    }
    sectionTitle(doc, 'Entries', y);

    // Each cell carries its own styling, so nothing depends on row numbers
    // (the table library makes new rows when it starts a page).
    const body = rows.map((entry) => {
        const party = entry.party ? `${entry.type === 'debit' ? 'To' : 'From'} ${entry.party}` : '';
        const detail = [party, modeLabel(entry.mode), entry.reference ? `Ref ${entry.reference}` : ''].map(pdfText).filter(Boolean).join(' · ');
        const main = pdfText(entry.particulars);
        const balance = balanceById.get(entry.id) ?? 0;
        return [
            formatDay(entry.date),
            { content: detail ? `${main}\n${detail}` : main, main, detail },
            pdfText(headName(entry, budgetsById)),
            { content: entry.type === 'debit' ? amount(entry.amount) : '', styles: { textColor: OUT } },
            { content: entry.type === 'credit' ? amount(entry.amount) : '', styles: { textColor: IN } },
            { content: amount(balance), styles: { textColor: balance < 0 ? OUT : INK } },
        ];
    });

    autoTable(doc, {
        ...TABLE_BASE,
        startY: y + 8,
        rowPageBreak: 'avoid',
        head: [['Date', 'Particulars', 'Category / source', 'Out (INR)', 'In (INR)', 'Balance (INR)']],
        body,
        foot: [[{ content: `Total of ${plural(rows.length, 'entry', 'entries')}`, colSpan: 3 }, amount(moneyOut), amount(moneyIn), '']],
        columnStyles: {
            0: { cellWidth: 64 },
            2: { cellWidth: 84 },
            3: { cellWidth: 66, halign: 'right' },
            4: { cellWidth: 66, halign: 'right' },
            5: { cellWidth: 72, halign: 'right' },
        },
        didParseCell(data) {
            if (data.section === 'head' && data.column.index >= 3) data.cell.styles.halign = 'right';
            if (data.section === 'foot' && data.column.index >= 1) data.cell.styles.halign = 'right';
        },
        // The particulars keep the height of both lines, but the details
        // line is drawn again, smaller and grey.
        willDrawCell(data) {
            if (data.section !== 'body' || !data.cell.raw?.detail) return;
            data.cell.wrapped = data.cell.text;
            data.cell.text = [];
        },
        didDrawCell(data) {
            const wrapped = data.cell.wrapped;
            if (!wrapped) return;
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(BODY_SIZE);
            // Measured exactly as the table library wraps it, one point of slack included.
            const space = data.cell.width - data.cell.padding('horizontal') + 1 / doc.internal.scaleFactor;
            const mainCount = doc.splitTextToSize(data.cell.raw.main, space, { fontSize: BODY_SIZE }).length;
            const x = data.cell.x + data.cell.padding('left');
            let baseline = data.cell.y + data.cell.padding('top') + BODY_SIZE * (2 - LINE_FACTOR);
            wrapped.forEach((text, i) => {
                const isDetail = i >= mainCount;
                doc.setFontSize(isDetail ? 7 : BODY_SIZE);
                doc.setTextColor(...(isDetail ? MUTE : INK));
                doc.text(text, x, baseline);
                baseline += BODY_SIZE * LINE_FACTOR;
            });
        },
    });

    // ------------------------------------------------------------ footers
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page += 1) {
        doc.setPage(page);
        doc.setDrawColor(...LINE);
        doc.setLineWidth(0.6);
        doc.line(MARGIN, pageHeight - 32, pageWidth - MARGIN, pageHeight - 32);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7);
        doc.setTextColor(...MUTE);
        doc.text(`Team ARC · Ledger statement · ${stamp}`, MARGIN, pageHeight - 20);
        doc.text(`Page ${page} of ${pages}`, pageWidth - MARGIN, pageHeight - 20, { align: 'right' });
    }

    return doc.output('blob');
}
