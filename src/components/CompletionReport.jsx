import React, { useState, useRef, useEffect } from 'react';
import { useReactToPrint } from 'react-to-print';
import html2pdf from 'html2pdf.js';
import { FileDown, Printer, Plus, Trash2, FileCheck, Loader2, Save, History } from 'lucide-react';
import AlertModal from './AlertModal';
import DownloadProgressModal from './DownloadProgressModal';
import { saveCompletionReport } from '../utils/helpers';

const defaultReport = {
    division: '',
    beneficiaryName: '',
    serviceNo: '',
    systemCapacity: '',
    panelBrand: '',
    inverterBrand: '',
    inverterSerialNo: '',
    moduleCapacity: '',
    serialNumbers: ['', '', '', '', '', '']
};

const CompletionReport = ({ initialReport = null, onOpenHistory, previewOnly = false, onDirtyChange, saveRef }) => {
    const [report, setReport] = useState(initialReport || defaultReport);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [saveModal, setSaveModal] = useState({ isOpen: false, status: 'downloading' });
    const [isDownloading, setIsDownloading] = useState(false);

    useEffect(() => {
        if (initialReport) {
            setReport(initialReport);
            onDirtyChange?.(false);
        }
    }, [initialReport, onDirtyChange]);

    useEffect(() => {
        if (saveRef) {
            saveRef.current = async () => {
                const res = await saveCompletionReport(report);
                if (res.success) {
                    setReport(prev => ({ ...prev, id: res.id }));
                    onDirtyChange?.(false);
                    return true;
                }
                return false;
            };
        }
    }, [saveRef, report, onDirtyChange]);

    const handleSaveReport = async () => {
        if (!isReportValid()) {
            setShowValidation(true);
            return;
        }
        setShowValidation(false);
        setIsSaving(true);
        setSaveModal({ isOpen: true, status: 'downloading' });
        const res = await saveCompletionReport(report);
        setIsSaving(false);
        if (res.success) {
            setReport(prev => ({ ...prev, id: res.id }));
            onDirtyChange?.(false);
            setSaveSuccess(true);
            setSaveModal({ isOpen: true, status: 'success' });
            setTimeout(() => {
                setSaveSuccess(false);
                setSaveModal(prev => ({ ...prev, isOpen: false }));
            }, 1400);
        } else {
            setSaveModal(prev => ({ ...prev, isOpen: false }));
        }
    };
    const [isPrinting, setIsPrinting] = useState(false);
    const [showValidation, setShowValidation] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, index: null });
    const [isDeletingField, setIsDeletingField] = useState(false);
    const [deleteSuccess, setDeleteSuccess] = useState({ isOpen: false, message: '' });
    const printRef = useRef();

    const isReportValid = () => {
        const requiredFields = [
            report.division,
            report.serviceNo,
            report.beneficiaryName,
            report.systemCapacity,
            report.moduleCapacity,
            report.panelBrand,
            report.inverterBrand,
            report.inverterSerialNo
        ];
        if (requiredFields.some((v) => !String(v || '').trim())) return false;
        if (report.serialNumbers.length === 0 || report.serialNumbers.some((s) => !String(s || '').trim())) return false;
        return true;
    };

    const handleChange = (field, value) => {
        setReport((prev) => ({ ...prev, [field]: typeof value === 'string' ? value.toUpperCase() : value }));
        onDirtyChange?.(true);
    };

    const handleSerialChange = (index, value) => {
        const updated = [...report.serialNumbers];
        updated[index] = value;
        setReport((prev) => ({ ...prev, serialNumbers: updated }));
        onDirtyChange?.(true);
    };

    const addSerial = () => {
        setReport((prev) => ({ ...prev, serialNumbers: [...prev.serialNumbers, ''] }));
    };

    const removeSerial = (index) => {
        setDeleteConfirm({ isOpen: true, index });
    };

    const confirmDeleteSerial = async () => {
        const idx = deleteConfirm.index;
        if (idx === null) return;
        setDeleteConfirm({ isOpen: false, index: null });
        setIsDeletingField(true);

        await new Promise((resolve) => setTimeout(resolve, 600));

        setReport((prev) => ({
            ...prev,
            serialNumbers: prev.serialNumbers.filter((_, i) => i !== idx)
        }));
        setIsDeletingField(false);
        setDeleteSuccess({
            isOpen: true,
            message: `Module Serial #${idx + 1} deleted successfully!`
        });
    };

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `Completion_Report_${report.serviceNo || 'Report'}`,
        onAfterPrint: () => setIsPrinting(false),
        onPrintError: () => setIsPrinting(false)
    });

    const handleDirectDownload = async () => {
        if (!isReportValid()) {
            setShowValidation(true);
            return;
        }
        setShowValidation(false);
        setIsDownloading(true);
        const opt = {
            margin: 0,
            filename: `Completion_Report_${report.serviceNo || 'Report'}.pdf`,
            image: { type: 'jpeg', quality: 1.0 },
            html2canvas: {
                scale: 3,
                useCORS: true,
                letterRendering: true,
                logging: false,
                windowWidth: 1050,
                scrollX: 0,
                scrollY: 0
            },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
            pagebreak: { mode: ['css', 'legacy'] }
        };
        try {
            const res = await saveCompletionReport(report);
            if (res.success && !report.id) {
                setReport(prev => ({ ...prev, id: res.id }));
            }
            await html2pdf().from(printRef.current).set(opt).save();
        } finally {
            setIsDownloading(false);
        }
    };

    const half = Math.ceil(report.serialNumbers.length / 2);
    const leftSerials = report.serialNumbers.slice(0, half);
    const rightSerials = report.serialNumbers.slice(half);

    return (
        <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '0' }}>
            {!previewOnly && (
                <>
                    <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginTop: '-2.85rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                        <button
                            className="btn btn-secondary"
                            onClick={handleSaveReport}
                            disabled={isSaving || isDownloading || isPrinting}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}
                        >
                            {isSaving ? (
                                <><Loader2 size={16} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} /> Saving...</>
                            ) : saveSuccess ? (
                                <><FileCheck size={16} /> Saved!</>
                            ) : (
                                <><Save size={16} /> Save Report</>
                            )}
                        </button>
                        <button
                            className="btn btn-secondary"
                            onClick={handleDirectDownload}
                            disabled={isDownloading || isPrinting}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}
                        >
                            {isDownloading ? (
                                <><Loader2 size={16} className="animate-spin" /> Downloading...</>
                            ) : (
                                <><FileDown size={16} /> Download PDF</>
                            )}
                        </button>
                        <button
                            className="btn btn-primary hide-on-mobile"
                            onClick={() => {
                                if (!isReportValid()) {
                                    setShowValidation(true);
                                    return;
                                }
                                setShowValidation(false);
                                setIsPrinting(true);
                                handlePrint();
                            }}
                            disabled={isDownloading || isPrinting}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1.1rem', fontSize: '0.9rem', fontWeight: 600 }}
                        >
                            {isPrinting ? (
                                <><Loader2 size={16} className="animate-spin" /> Printing...</>
                            ) : (
                                <><Printer size={16} /> Print (PDF)</>
                            )}
                        </button>
                    </div>
                </>
            )}

            {!previewOnly && showValidation && !isReportValid() && (
                <div className="no-print" style={{ marginBottom: '0.75rem', padding: '0.65rem 1rem', borderRadius: '12px', background: 'var(--danger-soft)', color: 'var(--danger)', border: '1px solid var(--danger)', fontSize: '14px', fontWeight: 600 }}>
                    Please fill in all required fields and module serial numbers before downloading or printing.
                </div>
            )}

            <div className={previewOnly ? '' : 'create-invoice-layout'}>
                {/* Editable Form */}
                {!previewOnly && (
                <div className="card no-print form-panel">
                    <div className="invoice-form">
                        <div className="form-section">
                            <h3 className="section-title"><FileCheck size={20} /> Completion Report Details</h3>

                            <div className="grid-2">
                                <div className="input-group">
                                    <label>APSPDCL Place / Division <span style={{ color: 'var(--danger)' }}>*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={report.division}
                                        onChange={(e) => handleChange('division', e.target.value)}
                                        placeholder="e.g. HINDUPUR"
                                        style={showValidation && !report.division.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                    />
                                </div>
                                <div className="input-group">
                                    <label>Service No (SC) <span style={{ color: 'var(--danger)' }}>*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={report.serviceNo}
                                        onChange={(e) => handleChange('serviceNo', e.target.value)}
                                        placeholder="e.g. 7311311002941"
                                        style={showValidation && !report.serviceNo.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                    />
                                </div>
                            </div>

                            <div className="input-group">
                                <label>Beneficiary Name <span style={{ color: 'var(--danger)' }}>*</span></label>
                                <input
                                    type="text"
                                    required
                                    value={report.beneficiaryName}
                                    onChange={(e) => handleChange('beneficiaryName', e.target.value)}
                                    placeholder="e.g. DUDEKULA SHAHINA"
                                    style={showValidation && !report.beneficiaryName.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                />
                            </div>

                            <div className="grid-2">
                                <div className="input-group">
                                    <label>System Capacity <span style={{ color: 'var(--danger)' }}>*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={report.systemCapacity}
                                        onChange={(e) => handleChange('systemCapacity', e.target.value)}
                                        placeholder="e.g. 3KW"
                                        style={showValidation && !report.systemCapacity.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                    />
                                </div>
                                <div className="input-group">
                                    <label>Module Capacity <span style={{ color: 'var(--danger)' }}>*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={report.moduleCapacity}
                                        onChange={(e) => handleChange('moduleCapacity', e.target.value)}
                                        placeholder="e.g. 540wp"
                                        style={showValidation && !report.moduleCapacity.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                    />
                                </div>
                            </div>

                            <div className="input-group">
                                <label>Panel / System Brand <span style={{ color: 'var(--danger)' }}>*</span></label>
                                <input
                                    type="text"
                                    required
                                    value={report.panelBrand}
                                    onChange={(e) => handleChange('panelBrand', e.target.value)}
                                    placeholder="e.g. WAAREE ENERGIES LIMITED"
                                    style={showValidation && !report.panelBrand.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                />
                            </div>

                            <div className="grid-2">
                                <div className="input-group">
                                    <label>Inverter Brand <span style={{ color: 'var(--danger)' }}>*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={report.inverterBrand}
                                        onChange={(e) => handleChange('inverterBrand', e.target.value)}
                                        placeholder="e.g. POLYCAB"
                                        style={showValidation && !report.inverterBrand.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                    />
                                </div>
                                <div className="input-group">
                                    <label>Inverter S.No <span style={{ color: 'var(--danger)' }}>*</span></label>
                                    <input
                                        type="text"
                                        required
                                        value={report.inverterSerialNo}
                                        onChange={(e) => handleChange('inverterSerialNo', e.target.value)}
                                        placeholder="e.g. 3K6060826-2623-403819070P"
                                        style={showValidation && !report.inverterSerialNo.trim() ? { borderColor: 'var(--danger)' } : undefined}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="form-section">
                            <h3 className="section-title">Module Serial Numbers <span style={{ color: 'var(--danger)' }}>*</span></h3>
                            {report.serialNumbers.map((sn, index) => (
                                <div key={index} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.6rem' }}>
                                    <span style={{ minWidth: '26px', fontWeight: 700, color: 'var(--muted)' }}>{index + 1}.</span>
                                    <input
                                        type="text"
                                        required
                                        style={{ flex: 1, ...(showValidation && !sn.trim() ? { borderColor: 'var(--danger)' } : {}) }}
                                        value={sn}
                                        onChange={(e) => handleSerialChange(index, e.target.value)}
                                        placeholder={`Module Serial ${index + 1}`}
                                    />
                                    <button
                                        type="button"
                                        className="btn-icon btn-danger"
                                        onClick={() => removeSerial(index)}
                                        title="Remove serial"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            ))}
                            <button type="button" className="btn btn-secondary" onClick={addSerial} style={{ marginTop: '0.25rem' }}>
                                <Plus size={16} /> Add Module Serial
                            </button>
                        </div>
                    </div>
                </div>
                )}

                {/* Live A4 Preview (2 Plain Pages for Pre-printed Letterhead) */}
                <div className={previewOnly ? '' : 'preview-panel'}>
                    <div className="preview-scale-wrapper" style={{ height: 'auto' }}>
                        <div ref={printRef}>
                            {/* Page 1: Letter */}
                            <div
                                className="invoice-preview-container completion-page"
                                style={{
                                    padding: '95mm 18mm 18mm 18mm',
                                    height: '296mm',
                                    boxSizing: 'border-box',
                                    fontFamily: "'Nunito', 'Lexend', 'Rubik', sans-serif",
                                    fontSize: '15px',
                                    lineHeight: '1.5',
                                    color: '#000',
                                    background: '#fff',
                                    pageBreakAfter: 'always',
                                    marginBottom: '16px'
                                }}
                            >
                                <div>
                                    <div>TO</div>
                                    <div>Dy Executive Engineer,</div>
                                    <div>APSPDCL</div>
                                    <div><strong>{report.division}</strong></div>

                                    <div style={{ marginTop: '28px', marginLeft: '28px' }}>Sir,</div>

                                    <div style={{ marginTop: '4px' }}>
                                        Sub: Completion Report <strong>{report.beneficiaryName}</strong> of &nbsp;<strong>SC. {report.serviceNo}</strong>
                                    </div>

                                    <p style={{ marginTop: '24px', textIndent: '10px', marginBottom: '14px' }}>
                                        Sri <strong>{report.beneficiaryName}</strong> as approached and taken <strong>{report.systemCapacity}</strong> system from <strong>{report.panelBrand}</strong> in which we have completed the erection of Solar Net Metering System with completion of <strong>{report.systemCapacity}</strong>. The System is ready to connect to grid.
                                    </p>

                                    <p style={{ textIndent: '40px', marginBottom: '24px' }}>
                                        Hence you are requested to connect the system to grid dually supply the Bi-Directional meter to the beneficiary,
                                    </p>

                                    <div style={{ marginTop: '24px', marginBottom: '28px', textAlign: 'center' }}>Thanking you Sir,</div>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '56px' }}>
                                    <div style={{ textAlign: 'center', minWidth: '240px', lineHeight: '1.35' }}>
                                        <div>With Regards,</div>
                                        <div>For Suryodhaya Green solar</div>
                                        <div style={{ height: '48px' }} />
                                        <div>Proprietor</div>
                                        <div>Authorized Signature</div>
                                    </div>
                                </div>
                            </div>

                            {/* Page 2: Technical Details & Module Serial Numbers */}
                            <div
                                className="invoice-preview-container completion-page"
                                style={{
                                    padding: '95mm 18mm 18mm 18mm',
                                    height: '296mm',
                                    boxSizing: 'border-box',
                                    fontFamily: "'Nunito', 'Lexend', 'Rubik', sans-serif",
                                    fontSize: '14px',
                                    lineHeight: '1.5',
                                    color: '#000',
                                    background: '#fff',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between'
                                }}
                            >
                                <table className="invoice-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px', border: '1px solid #000' }}>
                                    <tbody>
                                        <tr>
                                            <td colSpan="4" style={{ padding: '10px 12px', border: '1px solid #000' }}>
                                                NAME : <strong>{report.beneficiaryName}</strong>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td colSpan="4" style={{ padding: '10px 12px', border: '1px solid #000' }}>
                                                System Capacity – <strong>{report.systemCapacity}</strong> &nbsp;&nbsp;&nbsp; SERVICE NO - <strong>{report.serviceNo}</strong>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td colSpan="4" style={{ padding: '10px 12px', border: '1px solid #000' }}>
                                                Inverter - <strong>{report.inverterBrand}</strong> &nbsp;&nbsp;&nbsp; S.NO - <strong>{report.inverterSerialNo}</strong>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td colSpan="4" style={{ padding: '10px 12px', border: '1px solid #000' }}>
                                                Module Capacity – <strong>{report.moduleCapacity}</strong>
                                            </td>
                                        </tr>
                                        {Array.from({ length: Math.max(leftSerials.length, 3) }).map((_, i) => (
                                            <tr key={i}>
                                                <td style={{ width: '40px', textAlign: 'center', padding: '9px 8px', border: '1px solid #000' }}>{leftSerials[i] !== undefined ? `${i + 1}.` : ''}</td>
                                                <td style={{ width: '42%', padding: '9px 12px', fontWeight: 'bold', border: '1px solid #000' }}>{leftSerials[i] || ''}</td>
                                                <td style={{ width: '40px', textAlign: 'center', padding: '9px 8px', border: '1px solid #000' }}>{rightSerials[i] !== undefined ? `${half + i + 1}.` : ''}</td>
                                                <td style={{ width: '42%', padding: '9px 12px', fontWeight: 'bold', border: '1px solid #000' }}>{rightSerials[i] || ''}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>

                                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '28px' }}>
                                    <div style={{ textAlign: 'center', minWidth: '240px', lineHeight: '1.4' }}>
                                        <div>With Regards,</div>
                                        <div>For Suryodhaya Green Solar</div>
                                        <div style={{ height: '48px' }} />
                                        <div>Proprietor</div>
                                        <div>Authorized Signature</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <DownloadProgressModal
                isOpen={saveModal.isOpen}
                status={saveModal.status}
                loadingTitle="Saving..."
                loadingSubtitle="Saving completion report..."
                successTitle="Saved!"
                successSubtitle="Completion report saved successfully."
            />

            <AlertModal
                isOpen={deleteConfirm.isOpen}
                title="Delete Module Serial"
                message={`Are you sure you want to delete Module Serial #${(deleteConfirm.index ?? 0) + 1}?`}
                type="warning"
                confirmText="Delete"
                confirmStyle="btn-danger"
                onConfirm={confirmDeleteSerial}
                showCancel={true}
                cancelText="Cancel"
                onCancel={() => setDeleteConfirm({ isOpen: false, index: null })}
            />

            <DownloadProgressModal
                isOpen={saveModal.isOpen}
                status={saveModal.status}
                loadingTitle="Saving..."
                loadingSubtitle="Saving completion report..."
                successTitle="Saved!"
                successSubtitle="Completion report saved successfully."
            />

            <AlertModal
                isOpen={deleteSuccess.isOpen}
                title="Deleted"
                message={deleteSuccess.message}
                type="success"
                confirmText="OK"
                onConfirm={() => setDeleteSuccess({ isOpen: false, message: '' })}
            />

            {isDeletingField && (
                <div className="modal-overlay" style={{ zIndex: 9999 }}>
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem', padding: '2.5rem', minWidth: '320px' }}>
                        <Loader2 size={42} className="animate-spin" style={{ color: 'var(--danger)' }} />
                        <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--ink)', textAlign: 'center' }}>
                            Deleting field...<br />Please wait.
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CompletionReport;
