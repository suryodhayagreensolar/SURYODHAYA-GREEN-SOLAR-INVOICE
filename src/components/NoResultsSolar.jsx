import React from 'react';

const NoResultsSolar = ({ searchTerm }) => {
    const trimmed = searchTerm?.trim();

    return (
        <div className="empty-state solar-empty">
            <svg viewBox="0 0 240 190" role="img" aria-label="A solar panel being scanned by a magnifying glass while a cloud drifts across the sun">
                <defs>
                    <clipPath id="panelClip"><polygon points="62,104 172,104 202,152 32,152" /></clipPath>
                    <linearGradient id="glint" x1="0" x2="1">
                        <stop offset="0" stopColor="#fff" stopOpacity="0" />
                        <stop offset=".5" stopColor="#fff" stopOpacity=".55" />
                        <stop offset="1" stopColor="#fff" stopOpacity="0" />
                    </linearGradient>
                </defs>

                {/* sun */}
                <circle className="solar-rays" cx="170" cy="50" r="36" fill="none" stroke="var(--sun)" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 14" opacity=".8" />
                <circle className="solar-core" cx="170" cy="50" r="23" fill="var(--sun)" />

                {/* cloud */}
                <g className="solar-cloud" fill="var(--cloud)">
                    <circle cx="150" cy="58" r="13" /><circle cx="168" cy="52" r="16" /><circle cx="188" cy="58" r="12" />
                    <rect x="140" y="58" width="58" height="13" rx="6.5" />
                </g>

                {/* panel */}
                <line x1="117" y1="152" x2="117" y2="172" stroke="var(--muted)" strokeWidth="5" strokeLinecap="round" />
                <line x1="92" y1="174" x2="142" y2="174" stroke="var(--muted)" strokeWidth="5" strokeLinecap="round" />
                <polygon points="62,104 172,104 202,152 32,152" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth="2.5" strokeLinejoin="round" />
                <g clipPath="url(#panelClip)">
                    <rect className="solar-sweep" x="30" y="100" width="46" height="56" fill="url(#glint)" transform="skewX(-20)" />
                </g>
                <g stroke="var(--primary)" strokeWidth="1.5" opacity=".55">
                    <line x1="98.7" y1="104" x2="88" y2="152" /><line x1="135.3" y1="104" x2="146" y2="152" />
                    <line x1="47" y1="128" x2="187" y2="128" />
                </g>

                {/* magnifying glass */}
                <g className="solar-lens">
                    <circle r="13" fill="var(--bg)" fillOpacity=".35" stroke="var(--ink)" strokeWidth="3.5" />
                    <line x1="9.5" y1="9.5" x2="22" y2="22" stroke="var(--ink)" strokeWidth="4.5" strokeLinecap="round" />
                </g>
            </svg>

            <div className="solar-copy">
                <h2>
                    {trimmed ? (
                        <>No results found for “<b>{trimmed}</b>”.</>
                    ) : (
                        'No matching invoices found.'
                    )}
                </h2>
                <p>Check the invoice number, customer name, or filters and try again.</p>
            </div>
        </div>
    );
};

export default NoResultsSolar;
