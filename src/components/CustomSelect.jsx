import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';

const CustomSelect = ({
    value,
    onChange,
    options = [],
    placeholder = 'Select option...',
    style = {},
    buttonStyle = {},
    menuStyle = {},
    className = '',
    id
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    // Normalize options
    const normalizedOptions = options.map(opt => {
        if (typeof opt === 'string') {
            return { value: opt, label: opt };
        }
        return opt;
    });

    const selectedOption = normalizedOptions.find(opt => opt.value === value);

    // Click outside handler
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('touchstart', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
        };
    }, [isOpen]);

    // Handle key press (Escape to close)
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    const handleSelect = (val) => {
        onChange(val);
        setIsOpen(false);
    };

    return (
        <div
            ref={containerRef}
            className={`custom-select-wrapper ${className}`}
            style={{ position: 'relative', width: '100%', ...style }}
        >
            <button
                type="button"
                id={id}
                onClick={() => setIsOpen(prev => !prev)}
                className={`custom-select-trigger ${isOpen ? 'active' : ''}`}
                style={buttonStyle}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
            >
                <div className="custom-select-selected-content">
                    {selectedOption?.icon && (
                        <span className="custom-select-icon">{selectedOption.icon}</span>
                    )}
                    <span className="custom-select-text">
                        {selectedOption ? selectedOption.label : placeholder}
                    </span>
                </div>
                <ChevronDown
                    size={15}
                    className="custom-select-chevron"
                    style={{
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                        color: 'var(--text-muted)',
                        flexShrink: 0
                    }}
                />
            </button>

            {isOpen && (
                <div className="custom-select-dropdown" style={menuStyle} role="listbox">
                    {normalizedOptions.map((opt) => {
                        const isSelected = opt.value === value;
                        return (
                            <div
                                key={opt.value}
                                onClick={() => handleSelect(opt.value)}
                                className={`custom-select-option ${isSelected ? 'selected' : ''}`}
                                role="option"
                                aria-selected={isSelected}
                            >
                                <div className="custom-select-option-left">
                                    {opt.icon && (
                                        <span className="custom-select-icon">{opt.icon}</span>
                                    )}
                                    <span className="custom-select-option-label">{opt.label}</span>
                                </div>
                                {isSelected && (
                                    <Check size={15} className="custom-select-check" />
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default CustomSelect;
