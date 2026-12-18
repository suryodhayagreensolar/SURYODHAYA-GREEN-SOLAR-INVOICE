import React from 'react';

const STRIP_COUNT = 160;

const AnimatedSolarLogo = () => {
    return (
        <>
            <style>{`
                .animated-solar-logo {
                    --img: url("/dashboard-logo.png");
                    position: relative;
                    width: min(72vw, 290px);
                    aspect-ratio: 1535 / 1024;
                    margin: 0 auto 1.25rem auto;
                    animation: solarEnter 0.9s cubic-bezier(0.2, 0.9, 0.3, 1.2) both, solarGlow 2.6s ease-in-out 0.9s infinite;
                }
                .animated-solar-logo .solar-top {
                    position: absolute;
                    inset: 0;
                    background: var(--img) center/100% 100% no-repeat;
                    clip-path: inset(0 0 36% 0);
                    animation: solarBreathe 2.6s ease-in-out infinite;
                    transform-origin: 50% 60%;
                }
                .animated-solar-logo .solar-strip {
                    position: absolute;
                    top: 60%;
                    height: 40%;
                    background-image: var(--img);
                    animation: solarWave 2.2s ease-in-out infinite;
                }
                @keyframes solarEnter {
                    from { opacity: 0; transform: scale(0.8) translateY(20px); }
                    to { opacity: 1; transform: none; }
                }
                @keyframes solarGlow {
                    0%, 100% { filter: drop-shadow(0 0 6px rgba(255, 170, 0, 0.25)); }
                    50% { filter: drop-shadow(0 0 26px rgba(255, 160, 0, 0.85)); }
                }
                @keyframes solarBreathe {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.015); }
                }
                @keyframes solarWave {
                    0%, 100% { transform: translateY(-4%); }
                    50% { transform: translateY(4%); }
                }
                @media (prefers-reduced-motion: reduce) {
                    .animated-solar-logo, .animated-solar-logo .solar-top, .animated-solar-logo .solar-strip {
                        animation: none;
                    }
                }
            `}</style>
            <div className="animated-solar-logo" role="img" aria-label="Suryodhaya Green Solar Logo">
                <div className="solar-top" />
                {Array.from({ length: STRIP_COUNT }, (_, i) => (
                    <div
                        key={i}
                        className="solar-strip"
                        style={{
                            left: `${(i / STRIP_COUNT) * 100}%`,
                            width: `calc(${100 / STRIP_COUNT}% + 1px)`,
                            backgroundSize: `${STRIP_COUNT * 100}% 250%`,
                            backgroundPosition: `${(i / (STRIP_COUNT - 1)) * 100}% 100%`,
                            animationDelay: `${-i * 0.0125}s`
                        }}
                    />
                ))}
            </div>
        </>
    );
};

export default AnimatedSolarLogo;
