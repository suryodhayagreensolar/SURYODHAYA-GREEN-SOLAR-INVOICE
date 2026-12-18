import React, { useState, useEffect, useRef } from 'react';
import { getQuotations, deleteQuotation } from '../utils/helpers';
import { Eye, Edit, FileDown, Printer, Trash2, Plus, Search, X, FileText } from 'lucide-react';
import { motion } from 'framer-motion';
import { useReactToPrint } from 'react-to-print';
import { isSameDay, getMonth, getYear } from 'date-fns';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import html2pdf from 'html2pdf.js';
import AlertModal from './AlertModal';
import DownloadProgressModal from './DownloadProgressModal';
import NoResultsSolar from './NoResultsSolar';
import Quotation from './Quotation';

const QuotationHistory = ({ onEditQuotation, onNewQuotation }) => {
    const [quotations, setQuotations] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDay, setFilterDay] = useState(null);
    const [filterMonth, setFilterMonth] = useState('');
    const [filterYear, setFilterYear] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const [isLoading, setIsLoading] = useState(true);
    const [deleteAlert, setDeleteAlert] = useState({ isOpen: false, quotation: null });
    const [isDeleting, setIsDeleting] = useState(false);
    const [previewQuotationModal, setPreviewQuotationModal] = useState(null);
    const [selectedActionQuotation, setSelectedActionQuotation] = useState(null);
    const [downloadModal, setDownloadModal] = useState({ isOpen: false, status: 'downloading', fileName: '' });
    const [deleteProgressModal, setDeleteProgressModal] = useState({ isOpen: false, status: 'downloading', name: '' });
    const hiddenPrintRef = useRef();

    const handlePrint = useReactToPrint({
        contentRef: hiddenPrintRef,
        documentTitle: selectedActionQuotation ? `Solar_Quotation_${selectedActionQuotation.clientName || 'Client'}` : 'Solar_Quotation',
        onAfterPrint: () => setSelectedActionQuotation(null)
    });

    const printQuotation = (quotation) => {
        setSelectedActionQuotation(quotation);
        setTimeout(() => {
            handlePrint();
        }, 120);
    };

    const downloadQuotation = (quotation) => {
        const fileName = `Solar_Quotation_${(quotation.clientName || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
        setSelectedActionQuotation(quotation);
        setDownloadModal({ isOpen: true, status: 'downloading', fileName });

        setTimeout(async () => {
            const opt = {
                margin: 0,
                filename: fileName,
                image: { type: 'jpeg', quality: 0.9 },
                html2canvas: { scale: 2, useCORS: true, logging: false },
                jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
                pagebreak: { mode: ['css', 'legacy'] }
            };
            try {
                await html2pdf().from(hiddenPrintRef.current).set(opt).save();
                setSelectedActionQuotation(null);
                setDownloadModal({ isOpen: true, status: 'success', fileName });
                setTimeout(() => {
                    setDownloadModal(prev => ({ ...prev, isOpen: false }));
                }, 1400);
            } catch {
                setSelectedActionQuotation(null);
                setDownloadModal(prev => ({ ...prev, isOpen: false }));
            }
        }, 150);
    };

    const fetchQuotations = async () => {
        setIsLoading(true);
        const data = await getQuotations();
        setQuotations(data);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchQuotations();
    }, []);

    const filteredQuotations = quotations.filter((q) => {
        const s = searchTerm.toLowerCase();
        const matchesSearch =
            (q.clientName || '').toLowerCase().includes(s) ||
            (q.projectRef || '').toLowerCase().includes(s) ||
            (q.address || '').toLowerCase().includes(s);

        if (!matchesSearch) return false;

        if (!filterDay && filterMonth === '' && filterYear === '') return true;
        const rawDate = q.updatedAt || q.createdAt;
        if (!rawDate) return false;
        const d = new Date(rawDate);
        if (filterDay && !isSameDay(d, filterDay)) return false;
        if (filterMonth !== '' && getMonth(d) !== Number(filterMonth)) return false;
        if (filterYear !== '' && getYear(d) !== Number(filterYear)) return false;
        return true;
    });

    const availableYears = Array.from(
        new Set(quotations.map(q => q.updatedAt || q.createdAt).filter(Boolean).map(d => getYear(new Date(d))))
    ).sort((a, b) => b - a);

    const totalPages = Math.max(1, Math.ceil(filteredQuotations.length / itemsPerPage));
    const paginatedQuotations = filteredQuotations.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const toggleSelectAll = () => {
        if (selectedIds.length === paginatedQuotations.length && paginatedQuotations.length > 0) {
            setSelectedIds([]);
        } else {
            setSelectedIds(paginatedQuotations.map(q => q.id));
        }
    };

    const toggleSelectOne = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        const count = selectedIds.length;
        setDeleteProgressModal({ isOpen: true, status: 'downloading', name: `${count} quotations` });
        await Promise.all(selectedIds.map(id => deleteQuotation(id)));
        setSelectedIds([]);
        await fetchQuotations();
        setDeleteProgressModal({ isOpen: true, status: 'success', name: `${count} quotations` });
        setTimeout(() => {
            setDeleteProgressModal(prev => ({ ...prev, isOpen: false }));
        }, 1400);
    };

    const confirmDelete = async () => {
        if (!deleteAlert.quotation) return;
        const target = deleteAlert.quotation;
        const targetName = target.clientName || 'Quotation';
        setDeleteAlert({ isOpen: false, quotation: null });
        setIsDeleting(true);
        setDeleteProgressModal({ isOpen: true, status: 'downloading', name: targetName });
        await deleteQuotation(target.id);
        await fetchQuotations();
        setIsDeleting(false);
        setDeleteProgressModal({ isOpen: true, status: 'success', name: targetName });
        setTimeout(() => {
            setDeleteProgressModal(prev => ({ ...prev, isOpen: false }));
        }, 1400);
    };

    return (
        <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '0' }}>
            {/* Top Bar */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '-3.1rem', marginBottom: '0.85rem', gap: '0.75rem', flexWrap: 'wrap', paddingLeft: '7.2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 700, color: '#0f172a', letterSpacing: '-0.02em' }}>
                        Quotation History
                    </h2>
                    <span style={{
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        padding: '0.25rem 0.65rem',
                        borderRadius: '999px',
                        backgroundColor: 'var(--primary-soft, #dcfce7)',
                        color: 'var(--primary-deep, #14532d)'
                    }}>
                        {quotations.length} Total
                    </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {selectedIds.length > 0 && (
                        <button
                            className="btn btn-danger"
                            onClick={handleBulkDelete}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.45rem 0.85rem', fontSize: '0.85rem' }}
                        >
                            <Trash2 size={15} /> Delete ({selectedIds.length})
                        </button>
                    )}
                    <button className="btn btn-primary" onClick={onNewQuotation} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Plus size={16} /> New Quotation
                    </button>
                    <div style={{ position: 'relative', minWidth: '230px' }}>
                        <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                        <input
                            type="text"
                            placeholder="Search by client or ref.."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setCurrentPage(1);
                            }}
                            style={{ paddingLeft: '36px', width: '100%' }}
                        />
                    </div>
                </div>
            </div>

            {/* Filter Card */}
            <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '1rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', alignItems: 'end' }}>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--primary-deep)' }}>
                            Filter by Day
                        </label>
                        <DatePicker
                            selected={filterDay}
                            onChange={(date) => {
                                setFilterDay(date);
                                setCurrentPage(1);
                            }}
                            placeholderText="Select Date"
                            dateFormat="dd/MM/yyyy"
                            className="date-picker-input"
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--primary-deep)' }}>
                            Filter by Month
                        </label>
                        <select
                            value={filterMonth}
                            onChange={(e) => {
                                setFilterMonth(e.target.value);
                                setCurrentPage(1);
                            }}
                            style={{ width: '100%' }}
                        >
                            <option value="">All Months</option>
                            {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                                <option key={m} value={i}>{m}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 600, marginBottom: '0.4rem', color: 'var(--primary-deep)' }}>
                            Filter by Year
                        </label>
                        <select
                            value={filterYear}
                            onChange={(e) => {
                                setFilterYear(e.target.value);
                                setCurrentPage(1);
                            }}
                            style={{ width: '100%' }}
                        >
                            <option value="">All Years</option>
                            {availableYears.map((y) => (
                                <option key={y} value={y}>{y}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <button
                            className="btn btn-secondary"
                            onClick={() => {
                                setSearchTerm('');
                                setFilterDay(null);
                                setFilterMonth('');
                                setFilterYear('');
                                setCurrentPage(1);
                            }}
                            style={{ width: '100%', justifyContent: 'center', fontWeight: 600 }}
                        >
                            Reset Filters
                        </button>
                    </div>
                </div>
            </div>

            {/* Table Card */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {isLoading ? (
                    <div style={{ padding: '4.5rem 1.5rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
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
                                Loading quotation history...
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--muted, #64748b)', marginTop: '0.25rem' }}>
                                Fetching saved quotations from database
                            </div>
                        </div>
                    </div>
                ) : filteredQuotations.length === 0 ? (
                    <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                        <NoResultsSolar message={searchTerm ? 'No matching quotations found.' : 'No quotations saved yet.'} />
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg)' }}>
                                    <th style={{ padding: '0.9rem 0.75rem', width: '40px', textAlign: 'center' }}>
                                        <input
                                            type="checkbox"
                                            checked={paginatedQuotations.length > 0 && selectedIds.length === paginatedQuotations.length}
                                            onChange={toggleSelectAll}
                                        />
                                    </th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)', width: '60px' }}>S.No</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Client Name</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Project Ref</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Total Cost</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Date</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)', textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedQuotations.map((quotation, index) => (
                                    <tr key={quotation.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '0.9rem 0.75rem', textAlign: 'center' }}>
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.includes(quotation.id)}
                                                onChange={() => toggleSelectOne(quotation.id)}
                                            />
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', color: 'var(--muted)', fontWeight: 600 }}>
                                            {(currentPage - 1) * itemsPerPage + index + 1}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: 'var(--primary-deep)' }}>
                                            {quotation.clientName || 'Unnamed'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', color: 'var(--muted)' }}>
                                            {quotation.projectRef || '—'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', fontWeight: 600 }}>
                                            ₹ {quotation.totalCost || '0'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', color: 'var(--muted)' }}>
                                            {quotation.date || '—'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                <button className="btn-icon" title="View Quotation" onClick={() => setPreviewQuotationModal(quotation)}>
                                                    <Eye size={17} />
                                                </button>
                                                <button className="btn-icon" title="Edit Quotation" onClick={() => onEditQuotation(quotation)}>
                                                    <Edit size={17} />
                                                </button>
                                                <button className="btn-icon" title="Download PDF" onClick={() => downloadQuotation(quotation)} style={{ color: 'var(--primary)' }}>
                                                    <FileDown size={17} />
                                                </button>
                                                <button className="btn-icon" title="Print Quotation" onClick={() => printQuotation(quotation)}>
                                                    <Printer size={17} />
                                                </button>
                                                <button className="btn-icon" title="Delete Quotation" onClick={() => setDeleteAlert({ isOpen: true, quotation })} style={{ color: 'var(--danger)' }}>
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredQuotations.length > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.9rem 1rem', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap', gap: '0.75rem' }}>
                                <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                                    Showing <strong>{(currentPage - 1) * itemsPerPage + 1}</strong> to <strong>{Math.min(currentPage * itemsPerPage, filteredQuotations.length)}</strong> of <strong>{filteredQuotations.length}</strong> entries
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                    <button className="btn btn-secondary" disabled={currentPage === 1} onClick={() => setCurrentPage(p => Math.max(1, p - 1))} style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}>
                                        Previous
                                    </button>
                                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                                        .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                                        .reduce((acc, p, idx, arr) => {
                                            if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
                                            acc.push(p);
                                            return acc;
                                        }, [])
                                        .map((item, idx) =>
                                            item === '...' ? (
                                                <span key={`dots-${idx}`} style={{ padding: '0 0.35rem', color: 'var(--muted)' }}>...</span>
                                            ) : (
                                                <button
                                                    key={item}
                                                    className={`btn ${currentPage === item ? 'btn-primary' : 'btn-secondary'}`}
                                                    onClick={() => setCurrentPage(item)}
                                                    style={{ minWidth: '34px', padding: '0.35rem 0.6rem', fontSize: '0.85rem', justifyContent: 'center' }}
                                                >
                                                    {item}
                                                </button>
                                            )
                                        )}
                                    <button className="btn btn-secondary" disabled={currentPage === totalPages} onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}>
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <DownloadProgressModal isOpen={downloadModal.isOpen} status={downloadModal.status} fileName={downloadModal.fileName} />

            <DownloadProgressModal
                isOpen={deleteProgressModal.isOpen}
                status={deleteProgressModal.status}
                loadingTitle="Deleting..."
                loadingSubtitle={`Removing quotation for "${deleteProgressModal.name}"...`}
                successTitle="Deleted!"
                successSubtitle={`Quotation for "${deleteProgressModal.name}" has been deleted.`}
            />

            {selectedActionQuotation && (
                <div style={{ position: 'fixed', left: '-9999px', top: 0, width: '210mm', pointerEvents: 'none' }}>
                    <div ref={hiddenPrintRef}>
                        <Quotation initialQuotation={selectedActionQuotation} previewOnly={true} />
                    </div>
                </div>
            )}

            <AlertModal
                isOpen={deleteAlert.isOpen}
                type="warning"
                title="Delete Quotation"
                message={`Are you sure you want to delete the quotation for "${deleteAlert.quotation?.clientName || 'this client'}"?`}
                confirmText={isDeleting ? 'Deleting...' : 'Delete'}
                confirmStyle="btn-danger"
                onConfirm={confirmDelete}
                showCancel={true}
                cancelText="Cancel"
                onCancel={() => setDeleteAlert({ isOpen: false, quotation: null })}
            />

            {previewQuotationModal && (
                <div className="modal-overlay" onClick={() => setPreviewQuotationModal(null)} style={{ zIndex: 9999, padding: '1.25rem', backdropFilter: 'blur(4px)' }}>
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
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', padding: '0.9rem 1.25rem', borderBottom: '1px solid var(--border-color, #e2e8f0)', backgroundColor: 'var(--bg-card, #ffffff)', flexWrap: 'wrap' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
                                <span style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--primary-deep, #14532d)' }}>Solar Quotation</span>
                                {previewQuotationModal.clientName && (
                                    <span style={{ fontSize: '0.85rem', color: 'var(--muted, #64748b)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '260px' }}>
                                        • {previewQuotationModal.clientName}
                                    </span>
                                )}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => printQuotation(previewQuotationModal)} style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <Printer size={15} /> Print
                                </button>
                                <button type="button" className="btn btn-primary" onClick={() => downloadQuotation(previewQuotationModal)} style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                    <FileDown size={15} /> Download PDF
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => {
                                        const qt = previewQuotationModal;
                                        setPreviewQuotationModal(null);
                                        onEditQuotation(qt);
                                    }}
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                >
                                    <Edit size={15} /> Edit
                                </button>
                                <button type="button" onClick={() => setPreviewQuotationModal(null)} className="btn-icon" style={{ padding: '0.45rem', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)', background: 'transparent', marginLeft: '0.25rem' }} title="Close Preview">
                                    <X size={18} />
                                </button>
                            </div>
                        </div>
                        <div style={{ overflowY: 'auto', padding: '1.5rem', backgroundColor: '#f1f5f9', flex: 1 }}>
                            <div style={{ margin: '0 auto', width: '100%', maxWidth: '1050px', backgroundColor: '#ffffff', boxShadow: '0 10px 25px rgba(0,0,0,0.12)', borderRadius: '4px' }}>
                                <Quotation initialQuotation={previewQuotationModal} previewOnly={true} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default QuotationHistory;
