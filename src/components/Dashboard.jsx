import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { PlusCircle, History, FileText, Trash2, Wallet, Home, Menu, X, Sun, Moon, FileCheck } from 'lucide-react';
import './Sidebar.css';

const Dashboard = ({ activeTab, setActiveTab, onCreateNewInvoice, onBackToDashboard, topActions, children }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(activeTab === 'home');
    const [theme, setTheme] = useState(() => localStorage.getItem('sgs_theme') || 'light');

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('sgs_theme', theme);
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
    };

    useEffect(() => {
        // Open sidebar on Dashboard home, auto-close when opening any sub-page
        setIsSidebarOpen(activeTab === 'home');
    }, [activeTab]);

    const handleNavClick = (tab) => {
        if (tab !== 'home') {
            setIsSidebarOpen(false);
        }
        if (tab === 'home' && onBackToDashboard && (activeTab === 'create' || activeTab === 'template')) {
            onBackToDashboard();
            return;
        }
        setActiveTab(tab);
    };

    const handleCreateClick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsSidebarOpen(false);
        if (onCreateNewInvoice) {
            onCreateNewInvoice();
        }
    };

    const navSections = [
        {
            title: 'Overview',
            items: [
                { id: 'home', label: 'Dashboard', icon: Home, onClick: () => handleNavClick('home') }
            ]
        },
        {
            title: 'Billing',
            items: [
                { id: 'create', label: 'Create Invoice', icon: PlusCircle, onClick: handleCreateClick },
                { id: 'history', label: 'Invoice History', icon: History, onClick: () => handleNavClick('history') },
                { id: 'completion', label: 'Completion Report', icon: FileCheck, onClick: () => handleNavClick('completion') }
            ]
        },
        {
            title: 'Money',
            items: [
                { id: 'expenses', label: 'Expense Manager', icon: Wallet, onClick: () => handleNavClick('expenses') }
            ]
        },
        {
            title: 'Settings',
            items: [
                { id: 'template', label: 'Edit Template', icon: FileText, onClick: () => handleNavClick('template') },
                { id: 'recyclebin', label: 'Recycle Bin', icon: Trash2, onClick: () => handleNavClick('recyclebin'), danger: true }
            ]
        }
    ];

    const showSidebar = activeTab !== 'create' && activeTab !== 'history';

    const handleAnimatedBack = (e) => {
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

        setTimeout(() => {
            if (onBackToDashboard) {
                onBackToDashboard();
            } else {
                setActiveTab('home');
            }
        }, 180);
    };

    const pageTitles = {
        home: 'Dashboard',
        create: 'Create & Preview Invoice',
        history: 'Invoice History',
        completion: 'Completion Report',
        expenses: 'Expense Manager',
        template: 'Default Invoice Template',
        recyclebin: 'Recycle Bin'
    };

    const isSubpage = activeTab !== 'home';

    return (
        <div className="app-shell">
            {/* Backdrop when drawer is open */}
            <div
                className={`sidebar-backdrop no-print ${isSubpage ? 'subpage-backdrop' : ''} ${isSidebarOpen ? 'open' : ''}`}
                onClick={() => setIsSidebarOpen(false)}
            />

            {/* Sidebar */}
            <aside className={`app-sidebar no-print ${isSubpage ? 'drawer-mode' : ''} ${isSidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-header">
                    <div className="sidebar-brand" onClick={() => handleNavClick('home')}>
                        <img src="/logo.png" alt="Suryodhaya Green Solar Logo" className="sidebar-logo" />
                        <div className="sidebar-brand-text">
                            <span className="sidebar-title">Suryodhaya</span>
                            <span className="sidebar-subtitle">Green Solar</span>
                        </div>
                    </div>
                    <button
                        className={`sidebar-close-btn ${isSubpage ? 'show-close' : ''}`}
                        onClick={() => setIsSidebarOpen(false)}
                        aria-label="Close menu"
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {navSections.map((section) => (
                        <div key={section.title} className="sidebar-section">
                            <div className="sidebar-section-title">{section.title}</div>
                            <div className="sidebar-section-items">
                                {section.items.map((item) => {
                                    const Icon = item.icon;
                                    const isActive = activeTab === item.id;
                                    return (
                                        <button
                                            key={item.id}
                                            onClick={item.onClick}
                                            className={`sidebar-nav-item ${isActive ? 'active' : ''} ${item.danger ? 'danger' : ''}`}
                                        >
                                            <Icon size={19} />
                                            <span>{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="sidebar-theme-btn"
                        aria-label={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                    >
                        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                        <span>{theme === 'light' ? 'Dark Mode' : 'Light Mode'}</span>
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <div className="app-main-area">
                <div className="app-topbar no-print">
                    <div className="app-topbar-left">
                        <button
                            className={`sidebar-toggle-btn ${!isSubpage ? 'mobile-only-toggle' : ''}`}
                            onClick={() => setIsSidebarOpen(prev => !prev)}
                            aria-label="Open sidebar"
                            title="Open Menu"
                        >
                            <Menu size={20} />
                        </button>
                        <h2 className="app-topbar-title">{pageTitles[activeTab] || 'Dashboard'}</h2>
                    </div>
                    <div className="app-topbar-right">
                        <img src="/logo.png" alt="Suryodhaya Green Solar Logo" className="app-topbar-logo" />
                        <span className="app-topbar-brand">Suryodhaya Green Solar</span>
                    </div>
                </div>

                {activeTab === 'home' ? (
                    <main className="landing-main">
                        <div className="landing-content">
                            <motion.h1
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="landing-title"
                            >
                                Welcome to Suryodhaya Green Solar
                            </motion.h1>
                            <motion.p
                                initial={{ opacity: 0, y: -20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.1 }}
                                className="landing-subtitle"
                            >
                                Manage your invoicing and expenses quickly and efficiently.
                            </motion.p>
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.15 }}
                                style={{ display: 'flex', justifyContent: 'center', gap: '1.5rem', marginBottom: '2.5rem', flexWrap: 'wrap' }}
                            >
                                <div style={{ minWidth: '220px', textAlign: 'center', backgroundColor: 'var(--surface)', padding: '1rem 2rem', borderRadius: '16px', border: '1px solid var(--line)', boxShadow: '0 1px 2px rgba(20,35,26,.06), 0 6px 18px rgba(20,35,26,.05)' }}>
                                    <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>Owner</p>
                                    <p style={{ fontSize: '18px', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>Doranala Gowthami</p>
                                </div>
                                <div style={{ minWidth: '220px', textAlign: 'center', backgroundColor: 'var(--surface)', padding: '1rem 2rem', borderRadius: '16px', border: '1px solid var(--line)', boxShadow: '0 1px 2px rgba(20,35,26,.06), 0 6px 18px rgba(20,35,26,.05)' }}>
                                    <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>Manager</p>
                                    <p style={{ fontSize: '18px', fontWeight: 700, color: 'var(--ink)', margin: 0 }}>B Ramesh</p>
                                </div>
                            </motion.div>

                            <div className="landing-grid">
                                <motion.button
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 0.2 }}
                                    onClick={handleCreateClick}
                                    className="landing-card create-card"
                                >
                                    <div className="card-icon-wrapper">
                                        <PlusCircle size={48} />
                                    </div>
                                    <h2>Create New Invoice</h2>
                                    <p>Generate a new GST invoice with custom details and items.</p>
                                </motion.button>

                                <motion.button
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 0.3 }}
                                    onClick={() => setActiveTab('history')}
                                    className="landing-card history-card"
                                >
                                    <div className="card-icon-wrapper">
                                        <History size={48} />
                                    </div>
                                    <h2>View History</h2>
                                    <p>Access, view, and redownload your previously saved invoices.</p>
                                </motion.button>
                            </div>
                        </div>
                    </main>
                ) : (
                    <main className="subpage-main">
                        {activeTab !== 'history' && activeTab !== 'recyclebin' && (
                            <div
                                className="no-print"
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '0.75rem',
                                    marginTop: '0.5rem',
                                    marginBottom: '0.75rem'
                                }}
                            >
                                <button
                                    onClick={handleAnimatedBack}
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
                                {topActions}
                            </div>
                        )}
                        {children}
                    </main>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
