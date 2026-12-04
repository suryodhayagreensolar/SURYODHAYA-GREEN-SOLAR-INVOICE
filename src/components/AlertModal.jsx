import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle } from 'lucide-react';

const AlertModal = ({
    isOpen, title, message, type = 'success',
    onConfirm, confirmText = "OK", confirmStyle = "btn-primary",
    onCancel, showCancel = false, cancelText = "Cancel",
    onSave, showSave = false, saveText = "Save"
}) => {
    if (!isOpen) return null;

    const getIconStyle = () => {
        if (type === 'success') return { color: 'var(--primary)', bg: 'var(--primary-soft)' };
        if (type === 'warning') return { color: 'var(--sun-ink)', bg: 'var(--sun-soft)' };
        return { color: 'var(--danger)', bg: 'var(--danger-soft)' };
    };

    const { color, bg } = getIconStyle();

    const hasThreeButtons = showCancel && showSave;

    return (
        <div className="modal-overlay">
            <div
                className="modal-content card"
                style={{
                    animation: 'modalPopup 0.2s ease-out',
                    maxWidth: hasThreeButtons ? '460px' : '380px',
                    width: '92%',
                    padding: '1.75rem 1.5rem 1.5rem',
                    textAlign: 'center',
                    borderRadius: '16px'
                }}
            >
                <div style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    backgroundColor: bg,
                    color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1rem auto'
                }}>
                    {type === 'success' && <CheckCircle2 size={28} />}
                    {type === 'warning' && <AlertTriangle size={28} />}
                    {type === 'error' && <AlertCircle size={28} />}
                </div>
                <h2 style={{ margin: '0 0 0.4rem 0', fontSize: '18px', fontWeight: 700, color: 'var(--primary-deep)' }}>{title}</h2>
                <div style={{ color: 'var(--muted)', fontSize: '15px', marginBottom: '1.5rem', lineHeight: '1.5', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>{message}</div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.65rem', flexWrap: hasThreeButtons ? 'wrap' : 'nowrap' }}>
                    {showCancel && (
                        <button className="btn btn-secondary" onClick={onCancel} style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap', padding: '0.6rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}>{cancelText}</button>
                    )}
                    {showSave && (
                        <button className="btn btn-primary" onClick={onSave} style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap', padding: '0.6rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}>{saveText}</button>
                    )}
                    <button className={`btn ${confirmStyle}`} onClick={onConfirm} style={{ flex: 1, justifyContent: 'center', whiteSpace: 'nowrap', padding: '0.6rem 1rem', fontSize: '0.9rem', fontWeight: 600 }}>{confirmText}</button>
                </div>
            </div>
        </div>
    );
};

export default AlertModal;
