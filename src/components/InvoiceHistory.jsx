import React, { useState, useEffect } from 'react';
import { getInvoices, formatCurrency, moveToRecycleBin, updateInvoiceStatus } from '../utils/helpers';
import { format } from 'date-fns';
import { Eye, Printer, Trash2, Edit, X, Loader2, FileDown, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import InvoicePreview from './InvoicePreview';
import AlertModal from './AlertModal';
import DownloadProgressModal from './DownloadProgressModal';
import ExportModal from './ExportModal';
import CustomSelect from './CustomSelect';
import NoResultsSolar from './NoResultsSolar';
import { useReactToPrint } from 'react-to-print';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";
import { isSameDay, getMonth, getYear } from 'date-fns';
import html2pdf from 'html2pdf.js';

const InvoiceHistory = ({ onViewInvoice, onBack }) => {
    const [invoices, setInvoices] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [downloadModal, setDownloadModal] = useState({ isOpen: false, status: 'downloading', fileName: '' });
    const [previewInvoiceModal, setPreviewInvoiceModal] = useState(null);
    const [deleteAlert, setDeleteAlert] = useState({ isOpen: false, invoice: null });
    const [isLoading, setIsLoading] = useState(true);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [selectedInvoiceIds, setSelectedInvoiceIds] = useState(new Set());
    const [isBulkPrinting, setIsBulkPrinting] = useState(false);
    const [isBulkDeleting, setIsBulkDeleting] = useState(false);
    
    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 10;

    // Advanced Filters
    const [filterDate, setFilterDate] = useState(null);
    const [filterMonth, setFilterMonth] = useState(""); // "" = All
    const [filterYear, setFilterYear] = useState(""); // "" = All

    const printRef = React.useRef();
    const bulkPrintRef = React.useRef();

    useEffect(() => {
        // Load invoices from Firestore on component mount
        const fetchInvoices = async () => {
            setIsLoading(true);
            const data = await getInvoices();
            setInvoices(data);
            setIsLoading(false);
        };
        fetchInvoices();
    }, []);

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: selectedInvoice ? `Invoice_${selectedInvoice.invoiceNo}` : 'Invoice',
        onAfterPrint: () => setSelectedInvoice(null)
    });

    const handleBulkPrint = useReactToPrint({
        contentRef: bulkPrintRef,
        documentTitle: 'Bulk_Invoices',
    });

    const triggerBulkPrint = () => {
        setIsBulkPrinting(true);
        setTimeout(() => {
            handleBulkPrint();
            setIsBulkPrinting(false);
        }, 500); // Give it time to render the hidden container
    };

    const printInvoice = (invoice) => {
        setSelectedInvoice(invoice);
        setTimeout(() => {
            handlePrint();
        }, 100);
    };

    const downloadInvoice = (invoice) => {
        const fileName = `Invoice_${invoice.invoiceNo}.pdf`;
        setSelectedInvoice(invoice);
        setDownloadModal({ isOpen: true, status: 'downloading', fileName });

        setTimeout(() => {
            const opt = {
                margin: 0,
                filename: fileName,
                image: { type: 'jpeg', quality: 0.9 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    letterRendering: true,
                    logging: false,
                    windowWidth: 1050,
                    scrollX: 0,
                    scrollY: 0,
                    x: 0,
                    y: 0
                },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
                pagebreak: { mode: 'avoid-all' }
            };

            html2pdf().from(printRef.current).set(opt).save().then(() => {
                setSelectedInvoice(null);
                setDownloadModal({ isOpen: true, status: 'success', fileName });
                setTimeout(() => {
                    setDownloadModal(prev => ({ ...prev, isOpen: false }));
                }, 1400);
            }).catch(() => {
                setSelectedInvoice(null);
                setDownloadModal(prev => ({ ...prev, isOpen: false }));
            });
        }, 100);
    };

    const confirmDelete = async () => {
        if (!deleteAlert.invoice) return;

        setDeleteAlert({ isOpen: false, invoice: null });
        setIsDeleting(true);

        const success = await moveToRecycleBin(deleteAlert.invoice);

        // Add minimal artificial delay for the animation to be visible
        await new Promise(resolve => setTimeout(resolve, 800));

        if (success) {
            setInvoices((prev) => prev.filter((inv) => inv.invoiceNo !== deleteAlert.invoice.invoiceNo));
        } else {
            alert("Failed to move invoice to recycle bin."); // Keep simple generic alert for actual db fail
        }
        setIsDeleting(false);
    };

    const handleDeleteClick = (invoice, e) => {
        e.stopPropagation();
        setDeleteAlert({ isOpen: true, invoice });
    };

    const triggerBulkDelete = async () => {
        if (!window.confirm(`Are you sure you want to delete ${selectedInvoiceIds.size} invoices?`)) return;
        setIsBulkDeleting(true);
        const selectedArr = invoices.filter(inv => selectedInvoiceIds.has(inv.invoiceNo));
        
        let successCount = 0;
        await Promise.all(selectedArr.map(async (inv) => {
            const success = await moveToRecycleBin(inv);
            if (success) successCount++;
        }));

        if (successCount > 0) {
            setInvoices(prev => prev.filter(inv => !selectedInvoiceIds.has(inv.invoiceNo)));
            setSelectedInvoiceIds(new Set());
        } else {
            alert("Failed to delete selected invoices.");
        }
        setIsBulkDeleting(false);
    };

    // Filter logic
    const filteredInvoices = invoices.filter(invoice => {
        const invoiceDate = new Date(invoice.date);

        // 1. Search Term Check
        const term = searchTerm.toLowerCase();
        const clientNameMatch = invoice.buyer?.name?.toLowerCase().includes(term);
        const invoiceNoMatch = invoice.invoiceNo?.toLowerCase().includes(term);
        const mobileMatch = invoice.buyer?.mobile?.toLowerCase().includes(term);
        const pmsgMatch = invoice.buyer?.pmsgNo?.toLowerCase().includes(term);
        const searchMatch = !searchTerm || clientNameMatch || invoiceNoMatch || mobileMatch || pmsgMatch;

        // 2. Date Filter Check (Exact Day)
        const dateMatch = !filterDate || isSameDay(invoiceDate, filterDate);

        // 3. Month Filter Check
        const monthMatch = filterMonth === "" || getMonth(invoiceDate) === parseInt(filterMonth);

        // 4. Year Filter Check
        const yearMatch = filterYear === "" || getYear(invoiceDate) === parseInt(filterYear);

        return searchMatch && dateMatch && monthMatch && yearMatch;
    });

    // Reset page to 1 when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, filterDate, filterMonth, filterYear]);

    // Pagination logic
    const totalPages = Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE);
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedInvoices = filteredInvoices.slice(startIndex, startIndex + ITEMS_PER_PAGE);

    const resetFilters = () => {
        setSearchTerm("");
        setFilterDate(null);
        setFilterMonth("");
        setFilterYear("");
    };

    const handleSelectPage = (e) => {
        const newSet = new Set(selectedInvoiceIds);
        if (e.target.checked) {
            paginatedInvoices.forEach(inv => newSet.add(inv.invoiceNo));
        } else {
            paginatedInvoices.forEach(inv => newSet.delete(inv.invoiceNo));
        }
        setSelectedInvoiceIds(newSet);
    };

    const handleSelectAllFiltered = () => {
        setSelectedInvoiceIds(new Set(filteredInvoices.map(inv => inv.invoiceNo)));
    };

    const isCurrentPageSelected = paginatedInvoices.length > 0 && paginatedInvoices.every(inv => selectedInvoiceIds.has(inv.invoiceNo));

    const handleSelectInvoice = (invoiceNo) => {
        const newSelected = new Set(selectedInvoiceIds);
        if (newSelected.has(invoiceNo)) {
            newSelected.delete(invoiceNo);
        } else {
            newSelected.add(invoiceNo);
        }
        setSelectedInvoiceIds(newSelected);
    };

    const exportToExcel = () => {
        setIsExportModalOpen(true);
    };

    // Calculate dynamic filters from actual data
    const availableYears = [...new Set(invoices.map(inv => getYear(new Date(inv.date))))].sort((a, b) => b - a);

    const months = [
        "January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    return (
        <div className="history-container" style={{ paddingBottom: '6rem' }}>
            <div className="header-actions" style={{ flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem', marginTop: '0.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                    {onBack && (
                        <button
                            onClick={(e) => {
                                const btn = e.currentTarget;
                                const r = btn.getBoundingClientRect();
                                const size = Math.max(r.width, r.height) * 2;
                                const dot = document.createElement('span');
                                dot.className = 'ripple';
                                dot.style.width = `${size}px`;
                                dot.style.height = `${size}px`;
                                dot.style.left = `${e.clientX - r.left - size / 2}px`;
                                dot.style.top = `${e.clientY - r.top - size / 2}px`;
                                btn.appendChild(dot);
                                dot.addEventListener('animationend', () => dot.remove());
                                if (navigator.vibrate) navigator.vibrate(10);
                                setTimeout(() => onBack(), 180);
                            }}
                            className="back-btn"
                            type="button"
                            aria-label="Go back"
                        >
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"
                                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M19 12H5M11 18l-6-6 6-6" />
                            </svg>
                            <span>Back</span>
                        </button>
                    )}
                    <h2 style={{ margin: 0 }}>Invoice History</h2>
                    <span style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary-deep)', padding: '0.25rem 0.75rem', borderRadius: '9999px', fontSize: '12.5px', fontWeight: 700, border: '1px solid var(--line)' }}>
                        {invoices.length} Total
                    </span>
                </div>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', flex: 1, justifyContent: 'flex-end' }}>
                    <button 
                        onClick={exportToExcel} 
                        className="btn btn-primary" 
                        style={{ 
                            height: '42px'
                        }}
                    >
                        <FileDown size={18} /> Export to Excel
                    </button>
                    <div style={{ position: 'relative', minWidth: '250px' }}>
                        <input
                            type="text"
                            placeholder="Search by name or invoice no..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ width: '100%', height: '42px' }}
                        />
                    </div>
                </div>
            </div>

            {/* Advanced Filter Controls */}
            <div className="card filters-card" style={{ marginBottom: '1.15rem', padding: '1rem 1.25rem' }}>
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '1.5rem',
                    alignItems: 'flex-end'
                }}>
                    <div className="input-group" style={{ marginBottom: 0 }}>
                        <label style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>Filter by Day</label>
                        <DatePicker
                            selected={filterDate}
                            onChange={(date) => setFilterDate(date)}
                            placeholderText="Select Date"
                            className="form-control"
                            isClearable
                        />
                    </div>

                    <div className="input-group" style={{ marginBottom: 0 }}>
                        <label style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>Filter by Month</label>
                        <CustomSelect
                            value={filterMonth}
                            onChange={(val) => setFilterMonth(val)}
                            options={[
                                { value: '', label: 'All Months' },
                                ...months.map((name, index) => ({ value: String(index), label: name }))
                            ]}
                        />
                    </div>

                    <div className="input-group" style={{ marginBottom: 0 }}>
                        <label style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: '0.4rem' }}>Filter by Year</label>
                        <CustomSelect
                            value={filterYear}
                            onChange={(val) => setFilterYear(val)}
                            options={[
                                { value: '', label: 'All Years' },
                                ...availableYears.map((y) => ({ value: String(y), label: String(y) }))
                            ]}
                        />
                    </div>

                    <div style={{ display: 'flex' }}>
                        <button
                            className="btn btn-secondary"
                            onClick={resetFilters}
                            style={{ height: '42px', width: '100%', justifyContent: 'center' }}
                        >
                            Reset Filters
                        </button>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="card" style={{ padding: '4.5rem 1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                    <div style={{ position: 'relative', width: '64px', height: '64px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1.4, ease: 'linear' }}
                            style={{
                                position: 'absolute',
                                inset: 0,
                                borderRadius: '50%',
                                border: '3px solid var(--primary-soft, #dcfce7)',
                                borderTopColor: 'var(--primary, #16a34a)'
                            }}
                        />
                        <motion.div
                            animate={{ scale: [0.9, 1.08, 0.9] }}
                            transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                            style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                backgroundColor: 'var(--primary-soft, #dcfce7)',
                                color: 'var(--primary, #16a34a)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                        >
                            <FileText size={20} />
                        </motion.div>
                    </div>
                    <div>
                        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--primary-deep, #14532d)' }}>
                            Loading invoice history...
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--muted, #64748b)', marginTop: '0.25rem' }}>
                            Fetching saved invoices from database
                        </div>
                    </div>
                </div>
            ) : invoices.length === 0 ? (
                <div className="empty-state">
                    <p>No invoices found. Create a new invoice to see it here.</p>
                </div>
            ) : filteredInvoices.length === 0 ? (
                <NoResultsSolar searchTerm={searchTerm} />
            ) : (
                <>
                    <div className="table-responsive card" style={{ padding: 0 }}>
                        <table className="history-table">
                        <thead>
                            <tr>
                                <th style={{ width: '40px', textAlign: 'center' }}>
                                    <input 
                                        type="checkbox" 
                                        checked={isCurrentPageSelected}
                                        onChange={handleSelectPage}
                                        style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                                    />
                                </th>
                                <th>Invoice No</th>
                                <th>Date</th>
                                <th>Generated Date & Time</th>
                                <th>Client Name</th>
                                <th>Total Amount</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedInvoices.map((invoice, index) => (
                                <tr key={invoice.invoiceNo || index} style={{ backgroundColor: selectedInvoiceIds.has(invoice.invoiceNo) ? 'var(--primary-soft)' : 'transparent' }}>
                                    <td style={{ textAlign: 'center' }}>
                                        <input 
                                            type="checkbox" 
                                            checked={selectedInvoiceIds.has(invoice.invoiceNo)}
                                            onChange={() => handleSelectInvoice(invoice.invoiceNo)}
                                            style={{ width: '16px', height: '16px', cursor: 'pointer' }}
                                        />
                                    </td>
                                    <td className="font-medium text-primary">{invoice.invoiceNo}</td>
                                    <td>{format(new Date(invoice.date), 'dd MMM yyyy')}</td>
                                    <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                        {invoice.createdAt
                                            ? format(new Date(invoice.createdAt), 'dd MMM yyyy, hh:mm a')
                                            : (invoice.date ? format(new Date(invoice.date), 'dd MMM yyyy') : 'N/A')}
                                    </td>
                                    <td>{invoice.buyer?.name || 'N/A'}</td>
                                    <td className="font-bold tabular-nums">
                                        {/* Calculate total on the fly if needed, or assume it's saved. We'll recalculate here simply by summing items if total isn't saved */}
                                        {formatCurrency(
                                            invoice.items?.reduce((sum, item) => {
                                                const amount = item.qty * item.rate;
                                                const tax = (amount * item.gstRate) / 100;
                                                return sum + amount + tax;
                                            }, 0) || 0
                                        )}
                                    </td>
                                    <td>
                                        <div className="action-buttons-sm">
                                            <button
                                                className="btn-icon"
                                                title="View PDF"
                                                onClick={() => setPreviewInvoiceModal(invoice)}
                                            >
                                                <Eye size={16} />
                                            </button>
                                            <button
                                                className="btn-icon"
                                                title="Edit"
                                                onClick={() => onViewInvoice(invoice)}
                                            >
                                                <Edit size={16} />
                                            </button>
                                            <button
                                                className="btn-icon"
                                                title="Direct Download PDF"
                                                onClick={() => downloadInvoice(invoice)}
                                                style={{ color: 'var(--primary)' }}
                                            >
                                                <FileDown size={16} />
                                            </button>
                                            <button
                                                className="btn-icon hide-on-mobile"
                                                title="Print (PC Only)"
                                                onClick={() => printInvoice(invoice)}
                                            >
                                                <Printer size={16} />
                                            </button>
                                            <button
                                                className="btn-icon btn-danger"
                                                title="Delete"
                                                onClick={(e) => handleDeleteClick(invoice, e)}
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                {totalPages > 1 && (
                    <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        padding: '1.5rem 0 0.5rem 0', 
                        flexWrap: 'wrap', 
                        gap: '1rem' 
                    }}>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                            Showing <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{startIndex + 1}</span> to <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{Math.min(startIndex + ITEMS_PER_PAGE, filteredInvoices.length)}</span> of <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{filteredInvoices.length}</span> entries
                        </div>
                        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                            <button 
                                className="btn" 
                                disabled={currentPage === 1}
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                style={{ 
                                    padding: '0.4rem 0.8rem', 
                                    fontSize: '0.9rem', 
                                    opacity: currentPage === 1 ? 0.5 : 1,
                                    cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                                    backgroundColor: 'var(--surface)',
                                    color: 'var(--ink)',
                                    border: '1px solid var(--line)',
                                    minHeight: 'auto'
                                }}
                            >
                                Previous
                            </button>
                            
                            {(() => {
                                const getVisiblePages = () => {
                                    if (totalPages <= 7) {
                                        return Array.from({ length: totalPages }, (_, i) => i + 1);
                                    }
                                    if (currentPage <= 4) {
                                        return [1, 2, 3, 4, 5, '...', totalPages];
                                    }
                                    if (currentPage >= totalPages - 3) {
                                        return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                                    }
                                    return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
                                };

                                return getVisiblePages().map((page, idx) =>
                                    page === '...' ? (
                                        <span
                                            key={`dots-${idx}`}
                                            style={{
                                                padding: '0.4rem 0.5rem',
                                                color: 'var(--text-muted)',
                                                fontSize: '0.9rem',
                                                userSelect: 'none'
                                            }}
                                        >
                                            ...
                                        </span>
                                    ) : (
                                        <button
                                            key={page}
                                            onClick={() => setCurrentPage(page)}
                                            style={{
                                                padding: '0.4rem 0.8rem',
                                                fontSize: '0.9rem',
                                                fontWeight: currentPage === page ? 600 : 400,
                                                backgroundColor: currentPage === page ? 'var(--primary)' : 'var(--surface)',
                                                color: currentPage === page ? 'var(--on-primary)' : 'var(--ink)',
                                                border: currentPage === page ? '1px solid var(--primary)' : '1px solid var(--line)',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                                minWidth: '36px',
                                                display: 'flex',
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                minHeight: 'auto',
                                                transition: 'all 0.2s'
                                            }}
                                        >
                                            {page}
                                        </button>
                                    )
                                );
                            })()}

                            <button 
                                className="btn" 
                                disabled={currentPage === totalPages}
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                style={{ 
                                    padding: '0.4rem 0.8rem', 
                                    fontSize: '0.9rem', 
                                    opacity: currentPage === totalPages ? 0.5 : 1,
                                    cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                                    backgroundColor: 'var(--surface)',
                                    color: 'var(--ink)',
                                    border: '1px solid var(--line)',
                                    minHeight: 'auto'
                                }}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </>
            )}

            {/* Hidden container for printing */}
            <div className="print-only" style={{ display: 'none' }}>
                {selectedInvoice && (
                    <div ref={printRef}>
                        <InvoicePreview data={selectedInvoice} />
                    </div>
                )}
            </div>

            <DownloadProgressModal
                isOpen={downloadModal.isOpen}
                status={downloadModal.status}
                fileName={downloadModal.fileName}
            />
            <AlertModal
                isOpen={deleteAlert.isOpen}
                title="Delete Invoice"
                message={`Are you sure you want to move Invoice ${deleteAlert.invoice?.invoiceNo || ''} to the Recycle Bin?`}
                type="warning"
                confirmText="Delete"
                confirmStyle="btn-danger"
                onConfirm={confirmDelete}
                showCancel={true}
                cancelText="Cancel"
                onCancel={() => setDeleteAlert({ isOpen: false, invoice: null })}
            />

            {previewInvoiceModal && (
                <div
                    className="modal-overlay"
                    onClick={() => setPreviewInvoiceModal(null)}
                    style={{ zIndex: 9999, padding: '1.25rem', backdropFilter: 'blur(4px)' }}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            width: 'auto',
                            maxWidth: '96vw',
                            height: 'auto',
                            maxHeight: '94vh',
                            minWidth: '340px',
                            minHeight: '420px',
                            resize: 'both',
                            display: 'flex',
                            flexDirection: 'column',
                            backgroundColor: 'var(--bg-card, #ffffff)',
                            borderRadius: '16px',
                            overflow: 'hidden',
                            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
                            border: '1px solid var(--border-color, #e2e8f0)',
                            animation: 'modalPopup 0.2s ease-out'
                        }}
                    >
                        {/* Modal Header */}
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '1rem',
                                padding: '0.9rem 1.25rem',
                                borderBottom: '1px solid var(--border-color, #e2e8f0)',
                                backgroundColor: 'var(--bg-card, #ffffff)',
                                flexWrap: 'wrap'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                                <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary-deep, #14532d)' }}>
                                    Invoice #{previewInvoiceModal.invoiceNo}
                                </span>
                                {previewInvoiceModal.buyer?.name && (
                                    <span style={{
                                        fontSize: '0.85rem',
                                        color: 'var(--muted, #64748b)',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        maxWidth: '260px'
                                    }}>
                                        • {previewInvoiceModal.buyer.name}
                                    </span>
                                )}
                                <span className={`badge ${previewInvoiceModal.status === 'Paid' ? 'badge-success' : 'badge-warning'}`}>
                                    {previewInvoiceModal.status || 'Unpaid'}
                                </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => printInvoice(previewInvoiceModal)}
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                >
                                    <Printer size={15} />
                                    Print
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => downloadInvoice(previewInvoiceModal)}
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                >
                                    <FileDown size={15} />
                                    Download PDF
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => {
                                        const inv = previewInvoiceModal;
                                        setPreviewInvoiceModal(null);
                                        onViewInvoice(inv);
                                    }}
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                >
                                    <Edit size={15} />
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewInvoiceModal(null)}
                                    className="btn-icon"
                                    style={{
                                        padding: '0.45rem',
                                        borderRadius: '8px',
                                        border: '1px solid var(--border-color, #e2e8f0)',
                                        background: 'transparent',
                                        marginLeft: '0.25rem'
                                    }}
                                    title="Close Preview"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Scrollable Preview Body */}
                        <div
                            style={{
                                overflowY: 'auto',
                                padding: '1.5rem',
                                backgroundColor: '#f1f5f9',
                                flex: 1
                            }}
                        >
                            <div
                                className="preview-scale-wrapper"
                                style={{
                                    transform: 'none',
                                    margin: '0 auto',
                                    width: '100%',
                                    maxWidth: '1050px',
                                    backgroundColor: '#ffffff',
                                    boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                                    borderRadius: '4px'
                                }}
                            >
                                <InvoicePreview data={previewInvoiceModal} />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {isDeleting && (
                <div className="modal-overlay" style={{ zIndex: 9999 }}>
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', padding: '3rem', minWidth: '350px' }}>
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                            style={{
                                width: '60px',
                                height: '60px',
                                border: '4px solid rgba(239, 68, 68, 0.2)', // red-500 equivalent
                                borderTop: '4px solid #ef4444',
                                borderRadius: '50%'
                            }}
                        />
                        <motion.h2
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{ margin: 0, fontWeight: 500, fontSize: '1.1rem', color: 'var(--text-main)', textAlign: 'center', lineHeight: '1.5' }}
                        >
                            Moving to Recycle Bin...<br />Please wait.
                        </motion.h2>
                    </div>
                </div>
            )}

            <AnimatePresence>
                {selectedInvoiceIds.size > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, x: '-50%' }}
                        animate={{ opacity: 1, y: 0, x: '-50%' }}
                        exit={{ opacity: 0, y: 50, x: '-50%' }}
                        style={{
                            position: 'fixed',
                            bottom: '2rem',
                            left: '50%',
                            backgroundColor: 'var(--surface)',
                            padding: '0.75rem 1.5rem',
                            borderRadius: '50px',
                            boxShadow: '0 20px 25px -5px rgba(20, 35, 26, 0.2), 0 8px 10px -6px rgba(20, 35, 26, 0.15)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '1.5rem',
                            zIndex: 100,
                            border: '1px solid var(--line)',
                            minWidth: 'max-content'
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>
                            <div style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary-deep)', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem', fontWeight: 700 }}>
                                {selectedInvoiceIds.size}
                            </div>
                            <span style={{ fontSize: '0.95rem' }}>Invoices Selected</span>
                        </div>
                        
                        <div style={{ width: '1px', height: '24px', backgroundColor: 'var(--line)' }}></div>
                        
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            {isCurrentPageSelected && selectedInvoiceIds.size < filteredInvoices.length && (
                                <button 
                                    onClick={handleSelectAllFiltered}
                                    style={{ background: 'transparent', border: 'none', color: 'var(--primary)', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', padding: '0.5rem 1rem', borderRadius: '20px', transition: 'background-color 0.2s', textDecoration: 'underline' }}
                                    onMouseOver={(e) => e.target.style.backgroundColor = 'var(--primary-soft)'}
                                    onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
                                >
                                    Select all {filteredInvoices.length}
                                </button>
                            )}
                            <button 
                                onClick={triggerBulkPrint}
                                disabled={isBulkPrinting}
                                style={{ background: 'transparent', border: '1px solid var(--line)', color: 'var(--ink)', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', padding: '0.4rem 0.8rem', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                            >
                                {isBulkPrinting ? <Loader2 size={16} className="spin" /> : <Printer size={16} />} Print
                            </button>
                            <button 
                                onClick={triggerBulkDelete}
                                disabled={isBulkDeleting}
                                style={{ background: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', padding: '0.4rem 0.8rem', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                            >
                                {isBulkDeleting ? <Loader2 size={16} className="spin" /> : <Trash2 size={16} />} Delete
                            </button>
                            <button 
                                onClick={() => setSelectedInvoiceIds(new Set())}
                                style={{ background: 'transparent', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem', padding: '0.5rem 1rem', borderRadius: '20px', transition: 'background-color 0.2s' }}
                                onMouseOver={(e) => e.target.style.backgroundColor = 'var(--primary-soft)'}
                                onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
                            >
                                Clear
                            </button>
                            <button 
                                onClick={exportToExcel}
                                className="btn btn-primary"
                                style={{ borderRadius: '20px', padding: '0.4rem 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem' }}
                            >
                                <FileDown size={16} /> Export Selected
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <ExportModal 
                isOpen={isExportModalOpen}
                onClose={() => setIsExportModalOpen(false)}
                allInvoices={invoices}
                filteredInvoices={filteredInvoices}
                selectedInvoices={invoices.filter(inv => selectedInvoiceIds.has(inv.invoiceNo))}
            />

            {/* Hidden container for Bulk printing */}
            <div style={{ display: 'none' }}>
                <div ref={bulkPrintRef}>
                    {invoices.filter(inv => selectedInvoiceIds.has(inv.invoiceNo)).map((inv, index, arr) => (
                        <div key={inv.invoiceNo} style={{ pageBreakAfter: index === arr.length - 1 ? 'auto' : 'always' }}>
                            <InvoicePreview data={inv} />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default InvoiceHistory;
