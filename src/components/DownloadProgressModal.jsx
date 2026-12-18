import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const DownloadProgressModal = ({
    isOpen,
    status = 'downloading',
    fileName = '',
    loadingTitle = 'Downloading...',
    loadingSubtitle,
    successTitle = 'Downloaded!',
    successSubtitle
}) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="modal-overlay"
                    style={{ zIndex: 10050 }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <motion.div
                        className="modal-content card"
                        initial={{ scale: 0.9, opacity: 0, y: 12 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 12 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                        style={{
                            maxWidth: '340px',
                            width: '90%',
                            padding: '2rem 1.5rem',
                            textAlign: 'center',
                            borderRadius: '16px'
                        }}
                    >
                        {status === 'downloading' ? (
                            <>
                                <div
                                    style={{
                                        width: '60px',
                                        height: '60px',
                                        borderRadius: '50%',
                                        backgroundColor: 'var(--primary-soft, #e8f5e9)',
                                        color: 'var(--primary, #16a34a)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        margin: '0 auto 1.1rem auto'
                                    }}
                                >
                                    <Loader2 size={30} className="animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
                                </div>
                                <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '18px', fontWeight: 700, color: 'var(--primary-deep, #14532d)' }}>
                                    {loadingTitle}
                                </h3>
                                <p style={{ margin: 0, color: 'var(--muted, #64748b)', fontSize: '14px', lineHeight: 1.5 }}>
                                    {loadingSubtitle || (fileName ? `Generating ${fileName}` : 'Generating your invoice PDF...')}
                                </p>
                            </>
                        ) : (
                            <>
                                <motion.div
                                    initial={{ scale: 0.5, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    transition={{ type: 'spring', stiffness: 350, damping: 20 }}
                                    style={{
                                        width: '60px',
                                        height: '60px',
                                        borderRadius: '50%',
                                        backgroundColor: '#dcfce7',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        margin: '0 auto 1.1rem auto'
                                    }}
                                >
                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                                        <motion.path
                                            d="M5 13l4 4L19 7"
                                            stroke="#16a34a"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            initial={{ pathLength: 0 }}
                                            animate={{ pathLength: 1 }}
                                            transition={{ duration: 0.4, ease: 'easeOut', delay: 0.1 }}
                                        />
                                    </svg>
                                </motion.div>
                                <h3 style={{ margin: '0 0 0.4rem 0', fontSize: '18px', fontWeight: 700, color: '#15803d' }}>
                                    {successTitle}
                                </h3>
                                <p style={{ margin: 0, color: 'var(--muted, #64748b)', fontSize: '14px', lineHeight: 1.5 }}>
                                    {successSubtitle || (fileName ? `${fileName} saved.` : 'Your invoice PDF has been saved.')}
                                </p>
                            </>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default DownloadProgressModal;
