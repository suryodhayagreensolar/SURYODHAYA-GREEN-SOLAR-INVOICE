import React, { useState, useEffect, useRef } from 'react';
import { getCompletionReports, deleteCompletionReport } from '../utils/helpers';
import { Eye, Edit, FileDown, Printer, Trash2, Plus, Search, X, FileCheck2, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useReactToPrint } from 'react-to-print';
import { isSameDay, getMonth, getYear } from 'date-fns';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import html2pdf from 'html2pdf.js';
import AlertModal from './AlertModal';
import DownloadProgressModal from './DownloadProgressModal';
import NoResultsSolar from './NoResultsSolar';
import CompletionReport from './CompletionReport';

const CompletionReportHistory = ({ onEditReport, onNewReport, onBack }) => {
    const [reports, setReports] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterDay, setFilterDay] = useState(null);
    const [filterMonth, setFilterMonth] = useState('');
    const [filterYear, setFilterYear] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;
    const [isLoading, setIsLoading] = useState(true);
    const [deleteAlert, setDeleteAlert] = useState({ isOpen: false, report: null });
    const [isDeleting, setIsDeleting] = useState(false);
    const [previewReportModal, setPreviewReportModal] = useState(null);
    const [selectedActionReport, setSelectedActionReport] = useState(null);
    const [downloadModal, setDownloadModal] = useState({ isOpen: false, status: 'downloading', fileName: '' });
    const [deleteProgressModal, setDeleteProgressModal] = useState({ isOpen: false, status: 'downloading', name: '' });
    const hiddenPrintRef = useRef();

    const handlePrint = useReactToPrint({
        contentRef: hiddenPrintRef,
        documentTitle: selectedActionReport ? `Completion_Report_${selectedActionReport.beneficiaryName || 'Report'}` : 'Completion_Report',
        onAfterPrint: () => setSelectedActionReport(null)
    });

    const printReport = (report) => {
        setSelectedActionReport(report);
        setTimeout(() => {
            handlePrint();
        }, 120);
    };

    const downloadReport = (report) => {
        const fileName = `Completion_Report_${report.beneficiaryName || report.serviceNo || 'Report'}.pdf`;
        setSelectedActionReport(report);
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
                setSelectedActionReport(null);
                setDownloadModal({ isOpen: true, status: 'success', fileName });
                setTimeout(() => {
                    setDownloadModal(prev => ({ ...prev, isOpen: false }));
                }, 1400);
            } catch {
                setSelectedActionReport(null);
                setDownloadModal(prev => ({ ...prev, isOpen: false }));
            }
        }, 150);
    };

    const fetchReports = async () => {
        setIsLoading(true);
        const data = await getCompletionReports();
        setReports(data);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchReports();
    }, []);

    const filteredReports = reports.filter((r) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
            (r.beneficiaryName || '').toLowerCase().includes(q) ||
            (r.serviceNo || '').toLowerCase().includes(q) ||
            (r.division || '').toLowerCase().includes(q);

        if (!matchesSearch) return false;

        if (!filterDay && filterMonth === '' && filterYear === '') return true;
        const rawDate = r.updatedAt || r.createdAt;
        if (!rawDate) return false;
        const d = new Date(rawDate);
        if (filterDay && !isSameDay(d, filterDay)) return false;
        if (filterMonth !== '' && getMonth(d) !== Number(filterMonth)) return false;
        if (filterYear !== '' && getYear(d) !== Number(filterYear)) return false;
        return true;
    });

    const availableYears = Array.from(
        new Set(reports.map(r => r.updatedAt || r.createdAt).filter(Boolean).map(d => getYear(new Date(d))))
    ).sort((a, b) => b - a);

    const totalPages = Math.max(1, Math.ceil(filteredReports.length / itemsPerPage));
    const paginatedReports = filteredReports.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const toggleSelectAll = () => {
        if (selectedIds.length === paginatedReports.length && paginatedReports.length > 0) {
            setSelectedIds([]);
        } else {
            setSelectedIds(paginatedReports.map(r => r.id));
        }
    };

    const toggleSelectOne = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    };

    const handleBulkDelete = async () => {
        if (selectedIds.length === 0) return;
        const count = selectedIds.length;
        setDeleteProgressModal({ isOpen: true, status: 'downloading', name: `${count} reports` });
        await Promise.all(selectedIds.map(id => deleteCompletionReport(id)));
        setSelectedIds([]);
        await fetchReports();
        setDeleteProgressModal({ isOpen: true, status: 'success', name: `${count} reports` });
        setTimeout(() => {
            setDeleteProgressModal(prev => ({ ...prev, isOpen: false }));
        }, 1400);
    };

    const confirmDelete = async () => {
        if (!deleteAlert.report) return;
        const target = deleteAlert.report;
        const targetName = target.beneficiaryName || 'Completion Report';
        setDeleteAlert({ isOpen: false, report: null });
        setIsDeleting(true);
        setDeleteProgressModal({ isOpen: true, status: 'downloading', name: targetName });
        await deleteCompletionReport(target.id);
        await fetchReports();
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
                        Completion History
                    </h2>
                    <span style={{
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        padding: '0.25rem 0.65rem',
                        borderRadius: '999px',
                        backgroundColor: 'var(--primary-soft, #dcfce7)',
                        color: 'var(--primary-deep, #14532d)'
                    }}>
                        {reports.length} Total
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
                    <button className="btn btn-primary" onClick={onNewReport} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Plus size={16} /> New Report
                    </button>
                    <div style={{ position: 'relative', minWidth: '230px' }}>
                        <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                        <input
                            type="text"
                            placeholder="Search by name or service no.."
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
                                <FileCheck2 size={20} />
                            </motion.div>
                        </div>
                        <div>
                            <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--primary-deep, #14532d)' }}>
                                Loading completion reports...
                            </div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--muted, #64748b)', marginTop: '0.25rem' }}>
                                Fetching saved records from database
                            </div>
                        </div>
                    </div>
                ) : filteredReports.length === 0 ? (
                    <div style={{ padding: '3rem 1rem', textAlign: 'center' }}>
                        <NoResultsSolar message={searchTerm ? 'No matching completion reports found.' : 'No completion reports saved yet.'} />
                    </div>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-color)', backgroundColor: 'var(--bg)' }}>
                                    <th style={{ padding: '0.9rem 0.75rem', width: '40px', textAlign: 'center' }}>
                                        <input
                                            type="checkbox"
                                            checked={paginatedReports.length > 0 && selectedIds.length === paginatedReports.length}
                                            onChange={toggleSelectAll}
                                        />
                                    </th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)', width: '60px' }}>S.No</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Beneficiary Name</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Service No.</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Capacity</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)' }}>Division</th>
                                    <th style={{ padding: '0.9rem 1rem', fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--muted)', textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedReports.map((report, index) => (
                                    <tr key={report.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                        <td style={{ padding: '0.9rem 0.75rem', textAlign: 'center' }}>
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.includes(report.id)}
                                                onChange={() => toggleSelectOne(report.id)}
                                            />
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', color: 'var(--muted)', fontWeight: 600 }}>
                                            {(currentPage - 1) * itemsPerPage + index + 1}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', fontWeight: 600, color: 'var(--primary-deep)' }}>
                                            {report.beneficiaryName || 'Unnamed'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', color: 'var(--muted)' }}>
                                            {report.serviceNo || '—'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem' }}>
                                            {report.systemCapacity || '—'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', color: 'var(--muted)' }}>
                                            {report.division || '—'}
                                        </td>
                                        <td style={{ padding: '0.9rem 1rem', textAlign: 'right' }}>
                                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                <button
                                                    className="btn-icon"
                                                    title="View Report"
                                                    onClick={() => setPreviewReportModal(report)}
                                                >
                                                    <Eye size={17} />
                                                </button>
                                                <button
                                                    className="btn-icon"
                                                    title="Edit Report"
                                                    onClick={() => onEditReport(report)}
                                                >
                                                    <Edit size={17} />
                                                </button>
                                                <button
                                                    className="btn-icon"
                                                    title="Download PDF"
                                                    onClick={() => downloadReport(report)}
                                                    style={{ color: 'var(--primary)' }}
                                                >
                                                    <FileDown size={17} />
                                                </button>
                                                <button
                                                    className="btn-icon"
                                                    title="Print Report"
                                                    onClick={() => printReport(report)}
                                                >
                                                    <Printer size={17} />
                                                </button>
                                                <button
                                                    className="btn-icon"
                                                    title="Delete Report"
                                                    onClick={() => setDeleteAlert({ isOpen: true, report })}
                                                    style={{ color: 'var(--danger)' }}
                                                >
                                                    <Trash2 size={17} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {filteredReports.length > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.9rem 1rem', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap', gap: '0.75rem' }}>
                                <span style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                                    Showing <strong>{(currentPage - 1) * itemsPerPage + 1}</strong> to <strong>{Math.min(currentPage * itemsPerPage, filteredReports.length)}</strong> of <strong>{filteredReports.length}</strong> entries
                                </span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
                                    <button
                                        className="btn btn-secondary"
                                        disabled={currentPage === 1}
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                                    >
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
                                    <button
                                        className="btn btn-secondary"
                                        disabled={currentPage === totalPages}
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                        style={{ padding: '0.35rem 0.75rem', fontSize: '0.85rem' }}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            <DownloadProgressModal
                isOpen={downloadModal.isOpen}
                status={downloadModal.status}
                fileName={downloadModal.fileName}
            />

            <DownloadProgressModal
                isOpen={deleteProgressModal.isOpen}
                status={deleteProgressModal.status}
                loadingTitle="Deleting..."
                loadingSubtitle={`Removing completion report for "${deleteProgressModal.name}"...`}
                successTitle="Deleted!"
                successSubtitle={`Completion report for "${deleteProgressModal.name}" has been deleted.`}
            />

            {/* Hidden render target for Print & PDF Download */}
            {selectedActionReport && (
                <div style={{ position: 'fixed', left: '-9999px', top: 0, width: '210mm', pointerEvents: 'none' }}>
                    <div ref={hiddenPrintRef}>
                        <CompletionReport initialReport={selectedActionReport} previewOnly={true} />
                    </div>
                </div>
            )}

            <AlertModal
                isOpen={deleteAlert.isOpen}
                type="warning"
                title="Delete Completion Report"
                message={`Are you sure you want to delete the completion report for "${deleteAlert.report?.beneficiaryName || 'this beneficiary'}"?`}
                confirmText={isDeleting ? 'Deleting...' : 'Delete'}
                confirmStyle="btn-danger"
                onConfirm={confirmDelete}
                showCancel={true}
                cancelText="Cancel"
                onCancel={() => setDeleteAlert({ isOpen: false, report: null })}
            />

            {previewReportModal && (
                <div
                    className="modal-overlay"
                    onClick={() => setPreviewReportModal(null)}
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
                                    Completion Report
                                </span>
                                {previewReportModal.beneficiaryName && (
                                    <span style={{
                                        fontSize: '0.85rem',
                                        color: 'var(--muted, #64748b)',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                        maxWidth: '260px'
                                    }}>
                                        • {previewReportModal.beneficiaryName}
                                    </span>
                                )}
                                {previewReportModal.serviceNo && (
                                    <span className="badge badge-success">
                                        SC: {previewReportModal.serviceNo}
                                    </span>
                                )}
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => printReport(previewReportModal)}
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                >
                                    <Printer size={15} />
                                    Print
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-primary"
                                    onClick={() => downloadReport(previewReportModal)}
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                >
                                    <FileDown size={15} />
                                    Download PDF
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    onClick={() => {
                                        const rep = previewReportModal;
                                        setPreviewReportModal(null);
                                        onEditReport(rep);
                                    }}
                                    style={{ padding: '0.45rem 0.85rem', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                                >
                                    <Edit size={15} />
                                    Edit
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewReportModal(null)}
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
                                style={{
                                    margin: '0 auto',
                                    width: '100%',
                                    maxWidth: '1050px',
                                    backgroundColor: '#ffffff',
                                    boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                                    borderRadius: '4px'
                                }}
                            >
                                <CompletionReport initialReport={previewReportModal} previewOnly={true} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CompletionReportHistory;
