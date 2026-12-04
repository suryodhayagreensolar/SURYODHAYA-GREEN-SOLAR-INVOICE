import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { format } from 'date-fns';
import html2pdf from 'html2pdf.js';
import { numberToWords } from './helpers';

const toWords = (val) => {
    const n = Math.round(Number(val) || 0);
    return n > 0 ? numberToWords(n) : 'Zero Rupees Only';
};

const escapeHtml = (str) =>
    String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

export const generateExportFile = async (invoices, exportFormat) => {
    // 1. Flatten the invoice data
    const flattenedData = invoices.map(invoice => {
        const dateStr = invoice.date ? format(new Date(invoice.date), 'dd MMM yyyy') : 'N/A';
        const poDateStr = invoice.poDate ? format(new Date(invoice.poDate), 'dd MMM yyyy') : 'N/A';
        
        let subtotal = 0;
        let totalGst = 0;
        
        // Items string formatting
        const itemsStr = invoice.items?.map(item => {
            const amount = item.qty * item.rate;
            const tax = (amount * item.gstRate) / 100;
            subtotal += amount;
            totalGst += tax;
            return `${item.description} (Qty: ${item.qty}, Rate: ${item.rate}, GST: ${item.gstRate}%)`;
        }).join('\n') || '';

        const grandTotal = subtotal + totalGst;

        return {
            'Invoice No': invoice.invoiceNo,
            'Date': dateStr,
            'PMSG App No': invoice.buyer?.pmsgNo || 'N/A',
            'Client Name': invoice.buyer?.name?.split(',')[0] || 'N/A',
            'Client Address': invoice.buyer?.address?.replace(/\n/g, ' ') || 'N/A',
            'Client GSTIN': invoice.buyer?.gstin || 'N/A',
            'Client State': invoice.buyer?.state || 'N/A',
            'PO No': invoice.poNo || 'N/A',
            'PO Date': poDateStr,
            'Destination': invoice.destination || 'N/A',
            'Items Summary': itemsStr,
            'Subtotal': Number(subtotal.toFixed(2)),
            'Total GST': Number(totalGst.toFixed(2)),
            'Grand Total': Math.round(grandTotal)
        };
    });

    if (exportFormat === 'xlsx') {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'Suryodhaya Green Solar';
        workbook.created = new Date();

        const worksheet = workbook.addWorksheet('Invoices');

        // Define columns
        worksheet.columns = [
            { header: 'Invoice No', key: 'Invoice No', width: 15 },
            { header: 'Date', key: 'Date', width: 15 },
            { header: 'PMSG App No', key: 'PMSG App No', width: 20 },
            { header: 'Client Name', key: 'Client Name', width: 25 },
            { header: 'Client Address', key: 'Client Address', width: 35 },
            { header: 'Client GSTIN', key: 'Client GSTIN', width: 20 },
            { header: 'Client State', key: 'Client State', width: 20 },
            { header: 'PO No', key: 'PO No', width: 15 },
            { header: 'PO Date', key: 'PO Date', width: 15 },
            { header: 'Destination', key: 'Destination', width: 20 },
            { header: 'Items Summary', key: 'Items Summary', width: 45 },
            { header: 'Subtotal', key: 'Subtotal', width: 15 },
            { header: 'Total GST', key: 'Total GST', width: 15 },
            { header: 'Grand Total', key: 'Grand Total', width: 15 }
        ];

        // Add rows
        worksheet.addRows(flattenedData);

        // Styling the header row
        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF107C41' } // Excel Green
        };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };

        // Formatting currency columns
        ['Subtotal', 'Total GST', 'Grand Total'].forEach(key => {
            const col = worksheet.getColumn(key);
            col.numFmt = '"₹"#,##0.00';
            col.alignment = { horizontal: 'right' };
        });

        // Add borders and wrap text for items
        worksheet.eachRow((row, rowNumber) => {
            row.eachCell({ includeEmpty: true }, (cell) => {
                cell.border = {
                    top: {style:'thin'},
                    left: {style:'thin'},
                    bottom: {style:'thin'},
                    right: {style:'thin'}
                };
                if (rowNumber > 1) {
                    cell.alignment = { vertical: 'top', wrapText: true };
                }
            });
        });

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        saveAs(blob, `Invoices_Export_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`);

    } else if (exportFormat === 'pdf') {
        if (flattenedData.length === 0) return;

        const formatInr = (num) =>
            new Intl.NumberFormat('en-IN', {
                style: 'currency',
                currency: 'INR',
                minimumFractionDigits: 2
            }).format(Number(num) || 0);

        const totalSub = flattenedData.reduce((sum, r) => sum + (Number(r['Subtotal']) || 0), 0);
        const totalTax = flattenedData.reduce((sum, r) => sum + (Number(r['Total GST']) || 0), 0);
        const totalGrand = flattenedData.reduce((sum, r) => sum + (Number(r['Grand Total']) || 0), 0);

        const rowsHtml = flattenedData.map((row, idx) => `
            <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding:6px 8px;border:1px solid #cbd5e1;font-weight:600;color:#1e40af;">${escapeHtml(row['Invoice No'])}</td>
                <td style="padding:6px 8px;border:1px solid #cbd5e1;white-space:nowrap;">${escapeHtml(row['Date'])}</td>
                <td style="padding:6px 8px;border:1px solid #cbd5e1;">${escapeHtml(row['PMSG App No'])}</td>
                <td style="padding:6px 8px;border:1px solid #cbd5e1;">${escapeHtml(row['Client Name'])}</td>
                <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;white-space:nowrap;">${formatInr(row['Subtotal'])}</td>
                <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;white-space:nowrap;">${formatInr(row['Total GST'])}</td>
                <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:right;font-weight:700;white-space:nowrap;">${formatInr(row['Grand Total'])}</td>
            </tr>
        `).join('');

        const wrapper = document.createElement('div');
        wrapper.style.position = 'fixed';
        wrapper.style.left = '-99999px';
        wrapper.style.top = '0';
        wrapper.style.width = '1050px';
        wrapper.style.background = '#ffffff';
        wrapper.style.zIndex = '-1';

        const container = document.createElement('div');
        container.style.fontFamily = 'Arial, sans-serif';
        container.style.color = '#0f172a';
        container.style.padding = '12px';
        container.style.background = '#ffffff';
        const logoUrl = `${window.location.origin}/logo.png`;
        container.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #1e40af;padding-bottom:10px;margin-bottom:12px;">
                <div style="display:flex;align-items:center;gap:12px;">
                    <img src="${logoUrl}" alt="Suryodhaya Green Solar Logo" style="height:64px;width:auto;object-fit:contain;" />
                    <div>
                        <div style="font-size:20px;font-weight:700;color:#1e40af;letter-spacing:0.3px;">SURYODHAYA GREEN SOLAR</div>
                        <div style="font-size:11px;color:#334155;line-height:1.35;margin-top:2px;">
                            #11-35, KOTLOPALLI (V), Chilamathur (M),<br/>
                            SRI SATYA SAI (D), ANDHRA PRADESH (S) PIN-515601
                        </div>
                    </div>
                </div>
                <div style="text-align:right;font-size:11px;color:#334155;line-height:1.45;">
                    <div style="font-weight:700;color:#0f172a;font-size:12px;">Prop : D.Gowthami</div>
                    <div style="font-weight:600;">Contact No : 6305256408, 9701864622</div>
                    <div style="color:#64748b;margin-top:2px;">Invoices Export Report (${flattenedData.length} records)</div>
                    <div style="color:#64748b;">Generated: ${format(new Date(), 'dd MMM yyyy, hh:mm a')}</div>
                </div>
            </div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;">
                <thead>
                    <tr style="background:#1e40af;color:#ffffff;">
                        <th style="padding:7px 8px;border:1px solid #1e40af;text-align:left;">Invoice No</th>
                        <th style="padding:7px 8px;border:1px solid #1e40af;text-align:left;">Date</th>
                        <th style="padding:7px 8px;border:1px solid #1e40af;text-align:left;">PMSG App No</th>
                        <th style="padding:7px 8px;border:1px solid #1e40af;text-align:left;">Client Name</th>
                        <th style="padding:7px 8px;border:1px solid #1e40af;text-align:right;">Subtotal</th>
                        <th style="padding:7px 8px;border:1px solid #1e40af;text-align:right;">Total GST</th>
                        <th style="padding:7px 8px;border:1px solid #1e40af;text-align:right;">Grand Total</th>
                    </tr>
                </thead>
                <tbody>
                    ${rowsHtml}
                    <tr style="background:#eff6ff;font-weight:700;">
                        <td colspan="4" style="padding:7px 8px;border:1px solid #cbd5e1;text-align:right;">TOTAL</td>
                        <td style="padding:7px 8px;border:1px solid #cbd5e1;text-align:right;white-space:nowrap;">${formatInr(totalSub)}</td>
                        <td style="padding:7px 8px;border:1px solid #cbd5e1;text-align:right;white-space:nowrap;">${formatInr(totalTax)}</td>
                        <td style="padding:7px 8px;border:1px solid #cbd5e1;text-align:right;color:#1e40af;white-space:nowrap;">${formatInr(totalGrand)}</td>
                    </tr>
                </tbody>
            </table>
            <div style="margin-top:14px;border:1px solid #cbd5e1;border-radius:6px;background:#f8fafc;padding:10px 12px;font-size:11px;page-break-inside:avoid;">
                <div style="font-weight:700;color:#1e40af;margin-bottom:6px;font-size:12px;border-bottom:1px solid #e2e8f0;padding-bottom:4px;">Summary</div>
                <table style="width:100%;border-collapse:collapse;font-size:11px;">
                    <tr>
                        <td style="padding:4px 0;font-weight:600;color:#334155;width:210px;">Total Amount Without Tax:</td>
                        <td style="padding:4px 8px;font-weight:700;color:#0f172a;white-space:nowrap;width:140px;">${formatInr(totalSub)}</td>
                        <td style="padding:4px 0;color:#475569;">(${escapeHtml(toWords(totalSub))})</td>
                    </tr>
                    <tr>
                        <td style="padding:4px 0;font-weight:600;color:#334155;">Total Tax Paid (GST):</td>
                        <td style="padding:4px 8px;font-weight:700;color:#0f172a;white-space:nowrap;">${formatInr(totalTax)}</td>
                        <td style="padding:4px 0;color:#475569;">(${escapeHtml(toWords(totalTax))})</td>
                    </tr>
                    <tr style="border-top:1px solid #cbd5e1;">
                        <td style="padding:6px 0 2px;font-weight:700;color:#1e40af;">Grand Total (With Tax):</td>
                        <td style="padding:6px 8px 2px;font-weight:700;color:#1e40af;white-space:nowrap;">${formatInr(totalGrand)}</td>
                        <td style="padding:6px 0 2px;font-weight:600;color:#0f172a;">(${escapeHtml(toWords(totalGrand))})</td>
                    </tr>
                </table>
            </div>
        `;

        wrapper.appendChild(container);
        document.body.appendChild(wrapper);

        const opt = {
            margin: 10,
            filename: `Invoices_Export_${format(new Date(), 'yyyyMMdd_HHmmss')}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true, windowWidth: 1050 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' },
            pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
        };

        try {
            await html2pdf().from(container).set(opt).save();
        } finally {
            document.body.removeChild(wrapper);
        }
    }
};

export const exportExpensesReport = async (expenses, exportFormat = 'xlsx') => {
    if (!expenses || expenses.length === 0) {
        return;
    }

    const rows = expenses.map((item, index) => {
        let dateStr = 'N/A';
        try {
            if (item.date) {
                dateStr = format(new Date(item.date), 'dd MMM yyyy');
            }
        } catch (e) {
            dateStr = String(item.date || 'N/A');
        }

        return {
            'Sl No': index + 1,
            'Date': dateStr,
            'Expense Title': item.title || 'Untitled Expense',
            'Category': item.categoryLabel || item.category || 'General',
            'Vendor / Paid To': item.paidTo || '-',
            'Payment Mode': item.paymentMethod || 'Cash',
            'Reference / Bill No': item.referenceNo || '-',
            'Project / PMSG App No': item.projectOrCustomer || '-',
            'Amount': Number(item.amount) || 0,
            'Notes': item.notes || '-'
        };
    });

    if (exportFormat === 'xlsx') {
        const workbook = new ExcelJS.Workbook();
        workbook.creator = 'Suryodhaya Green Solar';
        workbook.created = new Date();

        const worksheet = workbook.addWorksheet('Expenses');

        worksheet.columns = [
            { header: 'Sl No', key: 'Sl No', width: 8 },
            { header: 'Date', key: 'Date', width: 14 },
            { header: 'Expense Title', key: 'Expense Title', width: 30 },
            { header: 'Category', key: 'Category', width: 24 },
            { header: 'Vendor / Paid To', key: 'Vendor / Paid To', width: 22 },
            { header: 'Payment Mode', key: 'Payment Mode', width: 20 },
            { header: 'Reference / Bill No', key: 'Reference / Bill No', width: 20 },
            { header: 'Project / PMSG App No', key: 'Project / PMSG App No', width: 22 },
            { header: 'Amount (₹)', key: 'Amount', width: 18 },
            { header: 'Notes', key: 'Notes', width: 28 }
        ];

        worksheet.addRows(rows);

        // Header styling (Emerald Solar theme)
        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF059669' } // Emerald 600
        };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
        worksheet.getRow(1).height = 24;

        // Format Amount column
        const amountCol = worksheet.getColumn('Amount');
        amountCol.numFmt = '"₹"#,##0.00';
        amountCol.alignment = { horizontal: 'right', vertical: 'middle' };

        // Center align specific columns
        ['Sl No', 'Date', 'Payment Mode'].forEach(colName => {
            const col = worksheet.getColumn(colName);
            col.alignment = { horizontal: 'center', vertical: 'middle' };
        });

        // Add styling & borders
        worksheet.eachRow((row, rowNumber) => {
            row.eachCell({ includeEmpty: true }, (cell) => {
                cell.border = {
                    top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
                    left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
                    bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
                    right: { style: 'thin', color: { argb: 'FFE2E8F0' } }
                };
            });
        });

        // Add Total summary row
        const totalAmount = expenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
        const totalRowIndex = worksheet.rowCount + 1;
        const totalRow = worksheet.getRow(totalRowIndex);
        totalRow.getCell(3).value = 'TOTAL EXPENSES';
        totalRow.getCell(3).font = { bold: true, color: { argb: 'FF0F172A' } };
        totalRow.getCell(9).value = totalAmount;
        totalRow.getCell(9).font = { bold: true, color: { argb: 'FF059669' } };
        totalRow.getCell(9).numFmt = '"₹"#,##0.00';
        totalRow.height = 22;

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        saveAs(blob, `Suryodhaya_Expenses_${format(new Date(), 'yyyyMMdd_HHmmss')}.xlsx`);

    } else if (exportFormat === 'csv') {
        const headers = Object.keys(rows[0]);
        const csvRows = [
            headers.join(','),
            ...rows.map(row =>
                headers.map(header => {
                    let val = row[header];
                    if (typeof val === 'string') {
                        val = val.replace(/"/g, '""');
                        if (val.includes(',') || val.includes('\n')) {
                            val = `"${val}"`;
                        }
                    }
                    return val;
                }).join(',')
            )
        ];

        const csvContent = csvRows.join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        saveAs(blob, `Suryodhaya_Expenses_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`);
    }
};
