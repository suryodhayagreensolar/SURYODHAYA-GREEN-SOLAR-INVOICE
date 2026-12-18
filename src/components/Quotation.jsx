import React, { useState, useRef, useEffect } from 'react';
import { useReactToPrint } from 'react-to-print';
import html2pdf from 'html2pdf.js';
import { FileDown, Printer, FileText, Loader2, Save, FileCheck } from 'lucide-react';
import DownloadProgressModal from './DownloadProgressModal';
import { saveQuotation } from '../utils/helpers';

const defaultQuotation = {
    bannerTitle: '3KW ONGRID SOLAR SYSTEM UNDER NET METERING ADANI, WAAREE, TATA, BIFACIAL OR TOPCON 540-580 wp SOLAR PANELS',
    clientName: 'Mr/Mrs. B BUDEVI GARU',
    address: 'MOHAMMADABAD',
    mobile: '+91 8096687858',
    contactPerson: 'B BUDEVI Garu',
    projectRef: '3Kw Rooftop Solar On grid system',
    date: '06/06/2026',
    systemPower: '3KW (With ADANI, TATA or WAAREE BIFACIAL OR TOPCON PANELS)',
    monthlyGen: '360,Kwh / Units Minimum Per Month',
    yearlyGen: '4320 Kwh/Units Per Year',
    moduleSpecs: '3KW (MICROTEC OR WAAREE BIFACIAL OR TOPCON MODULES 540*6=3240wp)',
    inverterTitle: '3KVA Inverter (GROWATT,POLYCAB OR WAAREE)',
    priceBanner: '3KW under SolarOnGrid System with ADANI, OR WAAREE BIFACIAL OR TOPCON PANELS Net',
    priceItemA: '3Kw On Grid Solar System Price with 3kva Inverter with ACDB & DCDB',
    totalCost: '2,22,000',
    totalInWords: 'Two Lakhs Twenty Two Thousand Rupees Only',
    validityDate: '31/12/2026'
};

const Quotation = ({ initialQuotation = null, previewOnly = false, onDirtyChange, saveRef }) => {
    const [q, setQ] = useState(initialQuotation || defaultQuotation);
    const [isSaving, setIsSaving] = useState(false);
    const [saveSuccess, setSaveSuccess] = useState(false);
    const [saveModal, setSaveModal] = useState({ isOpen: false, status: 'downloading' });
    const [isDownloading, setIsDownloading] = useState(false);
    const [isPrinting, setIsPrinting] = useState(false);
    const [downloadModal, setDownloadModal] = useState({ isOpen: false, status: 'downloading', fileName: '' });
    const printRef = useRef();

    useEffect(() => {
        if (initialQuotation) {
            setQ(initialQuotation);
            onDirtyChange?.(false);
        }
    }, [initialQuotation, onDirtyChange]);

    useEffect(() => {
        if (saveRef) {
            saveRef.current = async () => {
                const res = await saveQuotation(q);
                if (res.success) {
                    setQ(prev => ({ ...prev, id: res.id }));
                    onDirtyChange?.(false);
                    return true;
                }
                return false;
            };
        }
    }, [saveRef, q, onDirtyChange]);

    const handleChange = (field, value) => {
        setQ((prev) => ({ ...prev, [field]: value }));
        onDirtyChange?.(true);
    };

    const handleSaveQuotation = async () => {
        setIsSaving(true);
        setSaveModal({ isOpen: true, status: 'downloading' });
        const res = await saveQuotation(q);
        setIsSaving(false);
        if (res.success) {
            setQ(prev => ({ ...prev, id: res.id }));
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

    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `Solar_Quotation_${q.clientName || 'Client'}`,
        onAfterPrint: () => setIsPrinting(false)
    });

    const handleDirectDownload = async () => {
        const fileName = `Solar_Quotation_${(q.clientName || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
        setIsDownloading(true);
        setDownloadModal({ isOpen: true, status: 'downloading', fileName });
        await new Promise((r) => setTimeout(r, 60));

        const opt = {
            margin: 0,
            filename: fileName,
            image: { type: 'jpeg', quality: 0.9 },
            html2canvas: { scale: 2, useCORS: true, logging: false },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
            pagebreak: { mode: ['css', 'legacy'] }
        };

        try {
            const res = await saveQuotation(q);
            if (res.success && !q.id) {
                setQ(prev => ({ ...prev, id: res.id }));
            }
            onDirtyChange?.(false);
            await html2pdf().from(printRef.current).set(opt).save();
            setIsDownloading(false);
            setDownloadModal({ isOpen: true, status: 'success', fileName });
            setTimeout(() => setDownloadModal((prev) => ({ ...prev, isOpen: false })), 1400);
        } catch {
            setIsDownloading(false);
            setDownloadModal((prev) => ({ ...prev, isOpen: false }));
        }
    };

    const cellStyle = { borderBottom: '1px solid #e2e8f0', padding: '3px 6px', verticalAlign: 'top', fontSize: '10px', lineHeight: '1.3' };
    const sectionHeaderStyle = {
        backgroundColor: '#14532d',
        color: '#ffffff',
        fontWeight: 700,
        padding: '3.5px 8px',
        fontSize: '10px',
        letterSpacing: '0.5px',
        textTransform: 'uppercase'
    };

    return (
        <div style={{ maxWidth: '1600px', margin: '0 auto', padding: '0' }}>
            {!previewOnly && (
                <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '0.6rem', marginTop: '-2.85rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                        className="btn btn-secondary"
                        onClick={handleSaveQuotation}
                        disabled={isSaving || isDownloading || isPrinting}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}
                    >
                        {isSaving ? (
                            <><Loader2 size={16} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} /> Saving...</>
                        ) : saveSuccess ? (
                            <><FileCheck size={16} /> Saved!</>
                        ) : (
                            <><Save size={16} /> Save Quotation</>
                        )}
                    </button>
                    <button
                        className="btn btn-secondary"
                        onClick={handleDirectDownload}
                        disabled={isDownloading || isPrinting}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}
                    >
                        {isDownloading ? <><Loader2 size={16} className="animate-spin" /> Downloading...</> : <><FileDown size={16} /> Download PDF</>}
                    </button>
                    <button
                        className="btn btn-primary hide-on-mobile"
                        onClick={() => {
                            setIsPrinting(true);
                            handlePrint();
                        }}
                        disabled={isDownloading || isPrinting}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1.1rem', fontSize: '0.9rem', fontWeight: 600 }}
                    >
                        {isPrinting ? <><Loader2 size={16} className="animate-spin" /> Printing...</> : <><Printer size={16} /> Print (PDF)</>}
                    </button>
                </div>
            )}

            <div className={previewOnly ? '' : 'create-invoice-layout'}>
                {/* Editable Form */}
                {!previewOnly && (
                <div className="form-panel no-print">
                    <div className="card">
                        <h3 className="section-title"><FileText size={20} /> Solar Quotation Details</h3>
                        <div className="grid-2" style={{ marginTop: '0.75rem' }}>
                            <div className="input-group">
                                <label>Client Name</label>
                                <input type="text" value={q.clientName} onChange={(e) => handleChange('clientName', e.target.value)} />
                            </div>
                            <div className="input-group">
                                <label>Contact Person</label>
                                <input type="text" value={q.contactPerson} onChange={(e) => handleChange('contactPerson', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2">
                            <div className="input-group">
                                <label>Address</label>
                                <input type="text" value={q.address} onChange={(e) => handleChange('address', e.target.value)} />
                            </div>
                            <div className="input-group">
                                <label>Mobile No</label>
                                <input type="text" value={q.mobile} onChange={(e) => handleChange('mobile', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2">
                            <div className="input-group">
                                <label>Project Ref No</label>
                                <input type="text" value={q.projectRef} onChange={(e) => handleChange('projectRef', e.target.value)} />
                            </div>
                            <div className="input-group">
                                <label>Date</label>
                                <input type="text" value={q.date} onChange={(e) => handleChange('date', e.target.value)} />
                            </div>
                        </div>
                        <div className="input-group">
                            <label>System Power in DC</label>
                            <input type="text" value={q.systemPower} onChange={(e) => handleChange('systemPower', e.target.value)} />
                        </div>
                        <div className="grid-2">
                            <div className="input-group">
                                <label>Est. Monthly Generation</label>
                                <input type="text" value={q.monthlyGen} onChange={(e) => handleChange('monthlyGen', e.target.value)} />
                            </div>
                            <div className="input-group">
                                <label>Est. Yearly Generation</label>
                                <input type="text" value={q.yearlyGen} onChange={(e) => handleChange('yearlyGen', e.target.value)} />
                            </div>
                        </div>
                        <div className="grid-2">
                            <div className="input-group">
                                <label>Total Cost (₹)</label>
                                <input type="text" value={q.totalCost} onChange={(e) => handleChange('totalCost', e.target.value)} />
                            </div>
                            <div className="input-group">
                                <label>Validity Date</label>
                                <input type="text" value={q.validityDate} onChange={(e) => handleChange('validityDate', e.target.value)} />
                            </div>
                        </div>
                        <div className="input-group">
                            <label>Amount in Words</label>
                            <input type="text" value={q.totalInWords} onChange={(e) => handleChange('totalInWords', e.target.value)} />
                        </div>
                    </div>
                </div>
                )}

                {/* Live 2-Page A4 Preview */}
                <div className={previewOnly ? '' : 'preview-panel'}>
                    <div className="preview-scale-wrapper" style={{ height: 'auto' }}>
                        <div ref={printRef}>
                            {/* PAGE 1 */}
                            <div
                                style={{
                                    width: '100%',
                                    maxWidth: '210mm',
                                    minHeight: '296mm',
                                    padding: '8mm 10mm',
                                    boxSizing: 'border-box',
                                    background: '#fff',
                                    color: '#000',
                                    fontFamily: 'Arial, Helvetica, sans-serif',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between'
                                }}
                            >
                                <div>
                                    {/* Header */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(90deg, #f0fdf4 0%, #ffffff 100%)', borderBottom: '3px solid #14532d', padding: '10px 12px', marginBottom: '10px', borderRadius: '6px 6px 0 0', gap: '12px' }}>
                                        <img src="/logo.png" alt="Suryodhaya Green Solar" style={{ height: '105px', width: 'auto', flexShrink: 0 }} />
                                        <div style={{ borderLeft: '2px solid #16a34a', paddingLeft: '14px', flex: 1 }}>
                                            <div style={{ fontFamily: "'Lexend', 'Plus Jakarta Sans', sans-serif", fontSize: '21px', fontWeight: 700, color: '#14532d', letterSpacing: '0.8px', lineHeight: 1.15 }}>SURYODHAYA GREEN SOLAR</div>
                                            <div style={{ fontFamily: "'Nunito', 'Plus Jakarta Sans', sans-serif", fontSize: '12px', color: '#15803d', fontWeight: 600, fontStyle: 'italic', marginTop: '3px', letterSpacing: '0.2px' }}>
                                                power your homes with natural power
                                            </div>
                                        </div>
                                        <div style={{ textAlign: 'right', fontSize: '10px', color: '#334155', lineHeight: 1.5, flexShrink: 0 }}>
                                            <div style={{ fontWeight: 700, color: '#14532d' }}>GSTIN: 37DHFPG5434K1Z5</div>
                                            <div>+91 9701864622 / 6305256408</div>
                                            <div>suryodhayagreensolar@gmail.com</div>
                                        </div>
                                    </div>

                                    {/* Title Banner */}
                                    <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderLeft: '4px solid #16a34a', padding: '6px 10px', textAlign: 'center', marginBottom: '8px', fontWeight: 700, fontSize: '11.5px', color: '#14532d', borderRadius: '4px' }}>
                                        {q.bannerTitle}
                                    </div>

                                    <div style={{ borderRadius: '6px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <tbody>
                                            <tr><td colSpan="2" style={sectionHeaderStyle}>1. CLIENT DETAILS</td></tr>
                                            <tr style={{ backgroundColor: '#f8fafc' }}><td style={{ ...cellStyle, width: '36%', fontWeight: 600, color: '#475569' }}>Client Name</td><td style={{ ...cellStyle, fontWeight: 700, color: '#0f172a' }}>{q.clientName}</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 600, color: '#475569' }}>Address</td><td style={{ ...cellStyle, fontWeight: 600 }}>{q.address}</td></tr>
                                            <tr style={{ backgroundColor: '#f8fafc' }}><td style={{ ...cellStyle, fontWeight: 600, color: '#475569' }}>Mobile No</td><td style={{ ...cellStyle, fontWeight: 600 }}>{q.mobile}</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 600, color: '#475569' }}>Contact Person</td><td style={{ ...cellStyle, fontWeight: 700, color: '#14532d' }}>{q.contactPerson}</td></tr>
                                            <tr style={{ backgroundColor: '#f8fafc' }}><td style={{ ...cellStyle, fontWeight: 600, color: '#475569' }}>Project Ref No</td><td style={{ ...cellStyle, fontWeight: 600 }}>{q.projectRef}</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 600, color: '#475569' }}>Date</td><td style={{ ...cellStyle, fontWeight: 600 }}>{q.date}</td></tr>

                                            <tr><td colSpan="2" style={sectionHeaderStyle}>2. COMPANY DETAILS</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>Contact Person</td><td style={{ ...cellStyle, fontWeight: 700 }}>Mr. B RAMESH (MANAGER)</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>Address</td><td style={{ ...cellStyle, fontWeight: 700 }}>Kodur, Chilamathur, Sri Sathya Sai [Dist.]</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>Mobile No</td><td style={{ ...cellStyle, fontWeight: 700 }}>9701864622, 6305256408</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>Email id</td><td style={{ ...cellStyle, color: '#1d4ed8', textDecoration: 'underline' }}>suryodhayagreensolar@gmail.com</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>GST No</td><td style={{ ...cellStyle, fontWeight: 700 }}>37DHFPG5434K1Z5</td></tr>

                                            <tr><td colSpan="2" style={sectionHeaderStyle}>3. PROJECT DATA</td></tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>System Power in DC</td>
                                                <td style={{ ...cellStyle, fontWeight: 700, color: '#14532d', backgroundColor: '#f0fdf4' }}>{q.systemPower}</td>
                                            </tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>Est. Power Generation in Kwh per month</td><td style={{ ...cellStyle, fontWeight: 700 }}>{q.monthlyGen}</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>Est. Power Generation in Kwh per year</td><td style={{ ...cellStyle, fontWeight: 700 }}>{q.yearlyGen}</td></tr>

                                            <tr><td colSpan="2" style={sectionHeaderStyle}>4. COMPONENTS</td></tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>SOLAR MODULES</td>
                                                <td style={cellStyle}>
                                                    <div style={{ fontWeight: 700 }}>{q.moduleSpecs}</div>
                                                    <div style={{ textDecoration: 'underline', fontWeight: 700, marginTop: '2px' }}>Module Make &amp; Specifications</div>
                                                    <div>&gt; <strong>ADANI, WAAREE OR TATA BIFACIAL OR TOPCON PANELS</strong></div>
                                                    <div>&gt; High efficiency and very good low light performance</div>
                                                    <div>&gt; Product Warranty: 10 years</div>
                                                    <div><strong>Performance Warranty:</strong> 95% for 5 years, 90% for 10 years, &amp; 80% for 27 years</div>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>MOUNTING SYSTEM @ STRUCTURE</td>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>Sheet roof Aluminum extrusion</td>
                                            </tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>INVERTER</td>
                                                <td style={cellStyle}>
                                                    <div style={{ fontWeight: 700, color: '#14532d' }}>{q.inverterTitle}</div>
                                                    <div>&gt; String Inverter</div>
                                                    <div>&gt; Maximum efficiency of 98%</div>
                                                    <div>&gt; Extensive DC and AC side protection</div>
                                                    <div>&gt; Complete Range of industrial-type data communication options, including remote monitoring</div>
                                                    <div>&gt; <strong>Product Warranty: 10 years</strong></div>
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>CABLES</td>
                                                <td style={cellStyle}>
                                                    <div>&gt; <strong>Required DC&amp;AC cables. Make: Polycab</strong></div>
                                                    <div>&gt; AC cabling of Solar ACDB to Customer LT panel is considered in the offer. If Cable length is more than 15 Meters then the same will be Charged Extra.</div>
                                                </td>
                                            </tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>ACDB/DCDB JUNCTION BOX</td><td style={{ ...cellStyle, fontWeight: 700 }}>SIEMENS / Schneider/ Ashok / Oblum</td></tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>EARTHING PROTECTIONS</td>
                                                <td style={cellStyle}>Suitable Earth rod and earth powder will be provided to protect the system <strong>(3 Earth Rods)</strong></td>
                                            </tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>LIGHTNING AND SURGE PROTECTION</td>
                                                <td style={cellStyle}><strong style={{ color: '#15803d' }}>A Lightning Arrestor</strong> will be provided with a separate earth pit to protect the system</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right', fontWeight: 700, fontSize: '12.5px', paddingTop: '8px' }}>Customer Signature</div>
                            </div>

                            <div className="html2pdf__page-break" />

                            {/* PAGE 2 */}
                            <div
                                style={{
                                    width: '100%',
                                    maxWidth: '210mm',
                                    minHeight: '296mm',
                                    padding: '8mm 10mm',
                                    boxSizing: 'border-box',
                                    background: '#fff',
                                    color: '#000',
                                    fontFamily: 'Arial, Helvetica, sans-serif',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'space-between'
                                }}
                            >
                                <div>
                                    <div style={{ backgroundColor: '#14532d', color: '#ffffff', textAlign: 'center', marginBottom: '10px', padding: '6px 10px', fontWeight: 700, fontSize: '12.5px', borderRadius: '4px' }}>
                                        {q.priceBanner}
                                    </div>

                                    <div style={{ borderRadius: '6px', overflow: 'hidden', border: '1px solid #e2e8f0', marginBottom: '8px' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <thead>
                                            <tr>
                                                <th colSpan="4" style={{ ...cellStyle, textAlign: 'center', backgroundColor: '#f1f5f9', fontWeight: 700 }}>SBSE&apos;s Price</th>
                                            </tr>
                                            <tr>
                                                <th style={{ ...cellStyle, width: '50px', textAlign: 'center' }}>S. No.</th>
                                                <th style={{ ...cellStyle, textAlign: 'center' }}>Description</th>
                                                <th style={{ ...cellStyle, width: '55px', textAlign: 'center' }}></th>
                                                <th style={{ ...cellStyle, width: '140px', textAlign: 'center' }}>Total Cost in RS/-</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>A.</td><td style={{ ...cellStyle, fontWeight: 700 }}>{q.priceItemA}</td><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>INR</td><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>{q.totalCost} /-</td></tr>
                                            <tr><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>B.</td><td style={cellStyle}></td><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>INR</td><td style={cellStyle}></td></tr>
                                            <tr><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>C.</td><td style={cellStyle}></td><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>INR</td><td style={cellStyle}></td></tr>
                                            <tr><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>D.</td><td style={{ ...cellStyle, fontWeight: 700 }}>Installation, Transportation &amp; Wiring</td><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>INR</td><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>Included</td></tr>
                                            <tr><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>E.</td><td style={{ ...cellStyle, fontWeight: 700 }}>structure minimum 6.5 ft Height</td><td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>INR</td><td style={cellStyle}></td></tr>
                                            <tr>
                                                <td colSpan="2" style={{ ...cellStyle, textAlign: 'right', fontWeight: 700 }}>Total System Cost (Incl 8.9% Gst )</td>
                                                <td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>INR</td>
                                                <td style={{ ...cellStyle, textAlign: 'center', fontWeight: 700 }}>₹ {q.totalCost}.00 /-</td>
                                            </tr>
                                        </tbody>
                                    </table>
                                    </div>

                                    <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '12.5px', marginBottom: '8px' }}>
                                        In Words (&ldquo;{q.totalInWords}&rdquo;)
                                    </div>
                                    <div style={{ textAlign: 'center', marginBottom: '10px', fontSize: '11.5px', fontWeight: 700, color: '#92400e', backgroundColor: '#fef3c7', border: '1px solid #fcd34d', padding: '5px 8px', borderRadius: '4px' }}>
                                        EXCLUDING: Civil Work for 4 Legs &amp; 3 Earth Pits Customer Scope Only not included in above offer.
                                    </div>

                                    <div style={{ borderRadius: '6px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                        <tbody>
                                            <tr><td colSpan="2" style={sectionHeaderStyle}>6. PAYMENT TERMS:</td></tr>
                                            <tr><td style={{ ...cellStyle, width: '36%', fontWeight: 700 }}>PLANT ACCEPTANCE/COMMISSIONING</td><td style={cellStyle}>Commissioning means installation of contracted capacity and evacuation of power into customer LT panel. In case the system cannot be commissioned due to any act/inaction on the part of customer or due to unavailability of customer grid, then the project shall be deemed to be Commissioned.</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>PAYMENT TERMS AND CONDITION</td><td style={{ ...cellStyle, fontWeight: 700 }}>10% Advance &amp; 80% at the time of Installation &amp; 10% at the time of Net Meter Fitting</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>PAYMENT MODE</td><td style={{ ...cellStyle, fontWeight: 700 }}>Online Transfer / DD / Cheque</td></tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>BANKING DETAILS</td>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>
                                                    A/c Name: SURYODHAYA GREEN SOLAR.<br />
                                                    A/C No: 44768792085<br />
                                                    IFSC: SBIN0011989<br />
                                                    Bank &amp; Branch: STATEBANK OF INDIA, CHILAMATHUR.
                                                </td>
                                            </tr>
                                            <tr>
                                                <td style={{ ...cellStyle, fontWeight: 700 }}>TAXES AND DUTIES</td>
                                                <td style={cellStyle}>
                                                    <div>• Inclusive</div>
                                                    <div>• GST@5% on Solar Panels and invertor</div>
                                                    <div>• GST 18% on Installation &amp; Commissioning &amp; others</div>
                                                    <div style={{ fontStyle: 'italic', marginTop: '2px' }}>In case of any change in applicable taxes, duties and/or rates, or incidence of new taxes, duties and/or rates, the impact of such change shall be payable by Customer.</div>
                                                </td>
                                            </tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>TRANSPORTATION</td><td style={{ ...cellStyle, fontWeight: 700 }}>Included in the offer</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>INSTALLATION &amp; COMMISSIONING</td><td style={{ ...cellStyle, fontWeight: 700 }}>Included in the offer (Legs Height 5.5ft minimum)</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>CIVIL WORK &amp; Load Enhancement</td><td style={{ ...cellStyle, fontWeight: 700 }}>Civil work, earth pits customer scope if applicable Load Enhancement also</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>MODULE CLEANING</td><td style={{ ...cellStyle, fontWeight: 700 }}>Customer Scope</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>DATA CONNECTIVITY</td><td style={{ ...cellStyle, fontWeight: 700 }}>Un interrupted Internet connectivity to be provided to the inverter location by the customer</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>DELIVERY</td><td style={{ ...cellStyle, fontWeight: 700 }}>Within 10 to 15 Day from the date of acceptance</td></tr>
                                            <tr><td style={{ ...cellStyle, fontWeight: 700 }}>VALIDITY</td><td style={{ ...cellStyle, fontWeight: 700, color: '#14532d' }}>This offer is valid upto {q.validityDate} Only</td></tr>
                                        </tbody>
                                    </table>
                                    </div>
                                </div>

                                <div>
                                    <div style={{ textAlign: 'right', fontWeight: 700, fontSize: '12.5px', marginBottom: '8px' }}>Customer Signature</div>
                                    <div style={{ backgroundColor: '#14532d', color: '#ffffff', textAlign: 'center', padding: '8px 10px', fontWeight: 600, fontSize: '11.5px', borderRadius: '4px' }}>
                                        # 11-35,MAIN ROAD, KOTLOPALLI , KODURU (p),CHILAMATHUR (mandal) Sri Sathya Sai [Dist.] Andhra Pradesh 515601.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <DownloadProgressModal
                isOpen={downloadModal.isOpen}
                status={downloadModal.status}
                fileName={downloadModal.fileName}
            />

            <DownloadProgressModal
                isOpen={saveModal.isOpen}
                status={saveModal.status}
                loadingTitle="Saving..."
                loadingSubtitle="Saving solar quotation..."
                successTitle="Saved!"
                successSubtitle="Solar quotation saved successfully."
            />
        </div>
    );
};

export default Quotation;
