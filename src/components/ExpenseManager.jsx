import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Wallet,
    Plus,
    Search,
    Download,
    Printer,
    Edit3,
    Trash2,
    Calendar,
    Filter,
    X,
    Check,
    Loader2,
    FileSpreadsheet,
    ArrowUpDown,
    CreditCard,
    DollarSign,
    TrendingDown,
    Building2,
    Tag,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    RefreshCw,
    Eye
} from 'lucide-react';
import { format, isToday, isThisWeek, isThisMonth, subMonths, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { useReactToPrint } from 'react-to-print';
import {
    getExpenses,
    saveExpense,
    deleteExpense,
    formatCurrency,
    EXPENSE_CATEGORIES,
    PAYMENT_METHODS,
    getIndianIndexSummary
} from '../utils/helpers';
import { exportExpensesReport } from '../utils/exportHelpers';
import AlertModal from './AlertModal';
import CustomSelect from './CustomSelect';

const emptyExpenseForm = {
    id: null,
    date: new Date().toISOString().split('T')[0],
    title: '',
    category: 'materials',
    otherCategoryText: '',
    amount: '',
    paidTo: '',
    paymentMethod: 'UPI / GPay / PhonePe',
    referenceNo: '',
    projectOrCustomer: '',
    notes: ''
};

const ITEMS_PER_PAGE = 10;

const ExpenseManager = () => {
    const [expenses, setExpenses] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [viewingExpense, setViewingExpense] = useState(null);
    const [formData, setFormData] = useState(emptyExpenseForm);
    const [formErrors, setFormErrors] = useState({});
    const [currentPage, setCurrentPage] = useState(1);

    // Filter states
    const [searchTerm, setSearchTerm] = useState('');
    const [dateFilter, setDateFilter] = useState('all'); // 'all', 'today', 'thisWeek', 'thisMonth', 'lastMonth', 'custom'
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('all');
    const [sortBy, setSortBy] = useState('date-desc'); // 'date-desc', 'date-asc', 'amount-desc', 'amount-asc'

    // Export dropdown state
    const [showExportMenu, setShowExportMenu] = useState(false);

    // Delete alert state
    const [deleteAlert, setDeleteAlert] = useState({ isOpen: false, item: null });

    // Custom Select Options
    const categoryFilterOptions = useMemo(() => [
        { value: 'all', label: 'All Categories' },
        ...EXPENSE_CATEGORIES.map(cat => ({
            value: cat.id,
            label: cat.label,
            icon: cat.icon
        }))
    ], []);

    const paymentMethodFilterOptions = useMemo(() => [
        { value: 'all', label: 'All Payment Modes' },
        ...PAYMENT_METHODS.map(m => ({
            value: m,
            label: m
        }))
    ], []);

    const sortByOptions = useMemo(() => [
        { value: 'date-desc', label: 'Date (Newest First)' },
        { value: 'date-asc', label: 'Date (Oldest First)' },
        { value: 'amount-desc', label: 'Amount (High to Low)' },
        { value: 'amount-asc', label: 'Amount (Low to High)' }
    ], []);

    const modalCategoryOptions = useMemo(() => EXPENSE_CATEGORIES.map(cat => ({
        value: cat.id,
        label: cat.label,
        icon: cat.icon
    })), []);

    const modalPaymentOptions = useMemo(() => PAYMENT_METHODS.map(m => ({
        value: m,
        label: m
    })), []);

    // Print ref
    const printRef = useRef(null);
    const handlePrint = useReactToPrint({
        contentRef: printRef,
        documentTitle: `SGS_Expense_Report_${format(new Date(), 'yyyy-MM-dd')}`,
    });

    // Fetch expenses from Firestore
    const fetchExpenses = async () => {
        setIsLoading(true);
        const data = await getExpenses();
        setExpenses(data);
        setIsLoading(false);
    };

    useEffect(() => {
        fetchExpenses();
    }, []);

    // Filter & sort logic
    const filteredExpenses = useMemo(() => {
        return expenses.filter(item => {
            // Text Search
            if (searchTerm.trim()) {
                const term = searchTerm.toLowerCase();
                const titleMatch = (item.title || '').toLowerCase().includes(term);
                const vendorMatch = (item.paidTo || '').toLowerCase().includes(term);
                const refMatch = (item.referenceNo || '').toLowerCase().includes(term);
                const projectMatch = (item.projectOrCustomer || '').toLowerCase().includes(term);
                const notesMatch = (item.notes || '').toLowerCase().includes(term);
                if (!titleMatch && !vendorMatch && !refMatch && !projectMatch && !notesMatch) {
                    return false;
                }
            }

            // Category filter
            if (selectedCategory !== 'all' && item.category !== selectedCategory) {
                return false;
            }

            // Payment method filter
            if (selectedPaymentMethod !== 'all' && item.paymentMethod !== selectedPaymentMethod) {
                return false;
            }

            // Date filtering
            if (!item.date) return true;
            try {
                const itemDate = parseISO(item.date);
                if (dateFilter === 'today') {
                    if (!isToday(itemDate)) return false;
                } else if (dateFilter === 'thisWeek') {
                    if (!isThisWeek(itemDate, { weekStartsOn: 1 })) return false;
                } else if (dateFilter === 'thisMonth') {
                    if (!isThisMonth(itemDate)) return false;
                } else if (dateFilter === 'lastMonth') {
                    const prevMonth = subMonths(new Date(), 1);
                    const startOfPrev = startOfMonth(prevMonth);
                    const endOfPrev = endOfMonth(prevMonth);
                    if (!isWithinInterval(itemDate, { start: startOfPrev, end: endOfPrev })) return false;
                } else if (dateFilter === 'custom') {
                    if (customStartDate && customEndDate) {
                        const start = new Date(customStartDate);
                        const end = new Date(customEndDate);
                        end.setHours(23, 59, 59, 999);
                        if (!isWithinInterval(itemDate, { start, end })) return false;
                    }
                }
            } catch (e) {
                console.error("Date parse error", e);
            }

            return true;
        }).sort((a, b) => {
            if (sortBy === 'date-desc') {
                return new Date(b.date || 0) - new Date(a.date || 0);
            } else if (sortBy === 'date-asc') {
                return new Date(a.date || 0) - new Date(b.date || 0);
            } else if (sortBy === 'amount-desc') {
                return (Number(b.amount) || 0) - (Number(a.amount) || 0);
            } else if (sortBy === 'amount-asc') {
                return (Number(a.amount) || 0) - (Number(b.amount) || 0);
            }
            return 0;
        });
    }, [expenses, searchTerm, selectedCategory, selectedPaymentMethod, dateFilter, customStartDate, customEndDate, sortBy]);

    // Reset page to 1 on filter or search changes
    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedCategory, selectedPaymentMethod, dateFilter, customStartDate, customEndDate, sortBy]);

    // Pagination calculations (10 transactions per page)
    const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE) || 1;
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const paginatedExpenses = useMemo(() => {
        return filteredExpenses.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredExpenses, startIndex]);

    useEffect(() => {
        if (currentPage > totalPages && totalPages > 0) {
            setCurrentPage(totalPages);
        }
    }, [totalPages, currentPage]);

    const getPageNumbers = () => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        if (currentPage <= 4) {
            return [1, 2, 3, 4, 5, '...', totalPages];
        }
        if (currentPage >= totalPages - 3) {
            return [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
        }
        return [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
    };

    // Statistics calculations
    const stats = useMemo(() => {
        const totalAmount = filteredExpenses.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

        // Calculate this month overall
        const thisMonthAmount = expenses.reduce((acc, curr) => {
            if (!curr.date) return acc;
            try {
                if (isThisMonth(parseISO(curr.date))) {
                    return acc + (Number(curr.amount) || 0);
                }
            } catch { }
            return acc;
        }, 0);

        // Calculate today's overall
        const todayAmount = expenses.reduce((acc, curr) => {
            if (!curr.date) return acc;
            try {
                if (isToday(parseISO(curr.date))) {
                    return acc + (Number(curr.amount) || 0);
                }
            } catch { }
            return acc;
        }, 0);

        // Category breakdown
        const categoryMap = {};
        filteredExpenses.forEach(exp => {
            const cat = exp.category || 'other';
            categoryMap[cat] = (categoryMap[cat] || 0) + (Number(exp.amount) || 0);
        });

        let topCategory = null;
        let maxCategoryAmount = 0;
        Object.entries(categoryMap).forEach(([catId, amount]) => {
            if (amount > maxCategoryAmount) {
                maxCategoryAmount = amount;
                topCategory = EXPENSE_CATEGORIES.find(c => c.id === catId)?.label || catId;
            }
        });

        // Payment method breakdown
        const paymentMap = {};
        filteredExpenses.forEach(exp => {
            const method = exp.paymentMethod || 'Cash';
            paymentMap[method] = (paymentMap[method] || 0) + (Number(exp.amount) || 0);
        });

        return {
            totalAmount,
            thisMonthAmount,
            todayAmount,
            count: filteredExpenses.length,
            topCategory: topCategory || 'None',
            maxCategoryAmount,
            categoryMap,
            paymentMap
        };
    }, [filteredExpenses, expenses]);

    // Form Handlers
    const handleOpenAddModal = () => {
        setFormData(emptyExpenseForm);
        setFormErrors({});
        setIsModalOpen(true);
    };

    const handleOpenEditModal = (item) => {
        let dateVal = item.date;
        if (dateVal && dateVal.includes('T')) {
            dateVal = dateVal.split('T')[0];
        }
        setFormData({
            id: item.id,
            date: dateVal || new Date().toISOString().split('T')[0],
            title: item.title || '',
            category: item.category || 'materials',
            otherCategoryText: item.otherCategoryText || (item.category === 'other' ? item.categoryLabel : '') || '',
            amount: item.amount || '',
            paidTo: item.paidTo || '',
            paymentMethod: item.paymentMethod || 'Cash',
            referenceNo: item.referenceNo || '',
            projectOrCustomer: item.projectOrCustomer || '',
            notes: item.notes || ''
        });
        setFormErrors({});
        setIsModalOpen(true);
    };

    const indianIndex = useMemo(() => {
        return getIndianIndexSummary(formData.amount);
    }, [formData.amount]);

    const validateForm = () => {
        const errors = {};
        if (!formData.title || !formData.title.trim()) {
            errors.title = 'Title / Description is required';
        }
        const cleanAmount = String(formData.amount || '').replace(/,/g, '').trim();
        if (!cleanAmount || isNaN(Number(cleanAmount)) || Number(cleanAmount) <= 0) {
            errors.amount = 'Please enter a valid positive amount';
        }
        if (!formData.date) {
            errors.date = 'Date is required';
        }
        if (formData.category === 'other' && (!formData.otherCategoryText || !formData.otherCategoryText.trim())) {
            errors.otherCategoryText = 'Please specify the expense category name';
        }
        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSaveExpense = async (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        setIsSaving(true);
        const categoryObj = EXPENSE_CATEGORIES.find(c => c.id === formData.category);
        const cleanAmount = Number(String(formData.amount || '').replace(/,/g, '').trim());
        const customCategory = formData.category === 'other' && formData.otherCategoryText?.trim()
            ? formData.otherCategoryText.trim()
            : null;
        const categoryLabel = customCategory || categoryObj?.label || formData.category;

        const payload = {
            ...formData,
            amount: cleanAmount,
            otherCategoryText: customCategory || '',
            categoryLabel
        };

        const result = await saveExpense(payload);
        // Visual delay for smooth animation matching invoice saving
        await new Promise(resolve => setTimeout(resolve, 800));
        setIsSaving(false);

        if (result.success) {
            setIsModalOpen(false);
            setFormData(emptyExpenseForm);
            fetchExpenses();
        } else {
            alert('Failed to save expense. Please try again.');
        }
    };

    const handleDeleteClick = (item) => {
        setDeleteAlert({ isOpen: true, item });
    };

    const confirmDeleteExpense = async () => {
        if (!deleteAlert.item) return;
        const idToDelete = deleteAlert.item.id;
        setDeleteAlert({ isOpen: false, item: null });
        setIsDeleting(true);

        const success = await deleteExpense(idToDelete);
        // Visual delay for smooth animation matching invoice deletion
        await new Promise(resolve => setTimeout(resolve, 800));
        setIsDeleting(false);

        if (success) {
            setExpenses(prev => prev.filter(e => e.id !== idToDelete));
        } else {
            alert('Failed to delete expense.');
        }
    };

    const handleExport = (formatType) => {
        setShowExportMenu(false);
        exportExpensesReport(filteredExpenses, formatType);
    };

    const resetFilters = () => {
        setSearchTerm('');
        setDateFilter('all');
        setCustomStartDate('');
        setCustomEndDate('');
        setSelectedCategory('all');
        setSelectedPaymentMethod('all');
        setSortBy('date-desc');
    };

    const activeFilterCount = (searchTerm ? 1 : 0) +
        (dateFilter !== 'all' ? 1 : 0) +
        (selectedCategory !== 'all' ? 1 : 0) +
        (selectedPaymentMethod !== 'all' ? 1 : 0);

    return (
        <div className="expense-manager-container" style={{ maxWidth: '1600px', margin: '0 auto', padding: '1rem' }}>
            {/* Header Section */}
            <div className="expense-header no-print">
                <div className="expense-title-area">
                    <div className="expense-title-badge">
                        <Wallet size={28} className="text-emerald" />
                        <div>
                            <h1 className="expense-main-heading">Expense Manager</h1>
                            <p className="expense-sub-heading">
                                Track, monitor, and categorize company cash flow & project expenditures
                            </p>
                        </div>
                    </div>
                </div>

                <div className="expense-action-buttons">
                    <div style={{ position: 'relative' }}>
                        <button
                            className="btn btn-secondary"
                            onClick={() => setShowExportMenu(!showExportMenu)}
                            disabled={filteredExpenses.length === 0}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                        >
                            <Download size={18} />
                            <span>Export Report</span>
                            <ChevronDown size={14} />
                        </button>
                        {showExportMenu && (
                            <div className="expense-export-dropdown">
                                <button onClick={() => handleExport('xlsx')} className="export-drop-item">
                                    <FileSpreadsheet size={16} className="text-emerald" />
                                    <span>Export as Excel (.xlsx)</span>
                                </button>
                                <button onClick={() => handleExport('csv')} className="export-drop-item">
                                    <Download size={16} />
                                    <span>Export as CSV (.csv)</span>
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        className="btn btn-secondary hide-on-mobile"
                        onClick={handlePrint}
                        disabled={filteredExpenses.length === 0}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                        <Printer size={18} />
                        <span>Print Statement</span>
                    </button>

                    <button
                        className="btn btn-emerald"
                        onClick={handleOpenAddModal}
                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}
                    >
                        <Plus size={20} />
                        <span>Add New Expense</span>
                    </button>
                </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="expense-kpi-grid no-print">
                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="expense-kpi-card kpi-total"
                >
                    <div className="kpi-header">
                        <span className="kpi-label">Filtered Expenses</span>
                        <div className="kpi-icon-pill bg-emerald-light text-emerald">
                            <Wallet size={15} />
                        </div>
                    </div>
                    <div className="kpi-value">{formatCurrency(stats.totalAmount)}</div>
                    <div className="kpi-footer">
                        <span>Showing {stats.count} transaction{stats.count !== 1 ? 's' : ''}</span>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 }}
                    className="expense-kpi-card"
                >
                    <div className="kpi-header">
                        <span className="kpi-label">This Month's Total</span>
                        <div className="kpi-icon-pill bg-blue-light text-blue">
                            <Calendar size={15} />
                        </div>
                    </div>
                    <div className="kpi-value">{formatCurrency(stats.thisMonthAmount)}</div>
                    <div className="kpi-footer">
                        <span>Current month billing cycle</span>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    className="expense-kpi-card"
                >
                    <div className="kpi-header">
                        <span className="kpi-label">Today's Expenses</span>
                        <div className="kpi-icon-pill bg-amber-light text-amber">
                            <DollarSign size={15} />
                        </div>
                    </div>
                    <div className="kpi-value">{formatCurrency(stats.todayAmount)}</div>
                    <div className="kpi-footer">
                        <span>Recorded today</span>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.15 }}
                    className="expense-kpi-card"
                >
                    <div className="kpi-header">
                        <span className="kpi-label">Top Category</span>
                        <div className="kpi-icon-pill bg-purple-light text-purple">
                            <Tag size={15} />
                        </div>
                    </div>
                    <div className="kpi-value" style={{ fontSize: '1.05rem', lineHeight: '1.25', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {stats.topCategory}
                    </div>
                    <div className="kpi-footer">
                        <span>{stats.maxCategoryAmount > 0 ? formatCurrency(stats.maxCategoryAmount) : 'No data'}</span>
                    </div>
                </motion.div>
            </div>

            {/* Filter and Search Bar */}
            <div className="expense-filters-card no-print card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
                <div className="filters-main-row">
                    {/* Search */}
                    <div className="filter-search-input" style={{ flex: '1 1 300px', position: 'relative' }}>
                        <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                            type="text"
                            placeholder="Search by title, vendor, reference, notes..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ width: '100%', height: '42px', paddingLeft: '38px', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '0.9rem' }}
                        />
                        {searchTerm && (
                            <button
                                onClick={() => setSearchTerm('')}
                                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>

                    {/* Category Filter */}
                    <div className="filter-select-wrapper" style={{ minWidth: '220px', flex: '1 1 210px' }}>
                        <CustomSelect
                            value={selectedCategory}
                            onChange={(val) => setSelectedCategory(val)}
                            options={categoryFilterOptions}
                            placeholder="All Categories"
                        />
                    </div>

                    {/* Payment Method Filter */}
                    <div className="filter-select-wrapper" style={{ minWidth: '220px', flex: '1 1 210px' }}>
                        <CustomSelect
                            value={selectedPaymentMethod}
                            onChange={(val) => setSelectedPaymentMethod(val)}
                            options={paymentMethodFilterOptions}
                            placeholder="All Payment Modes"
                        />
                    </div>

                    {/* Sort By */}
                    <div className="filter-select-wrapper" style={{ minWidth: '190px', flex: '1 1 180px' }}>
                        <CustomSelect
                            value={sortBy}
                            onChange={(val) => setSortBy(val)}
                            options={sortByOptions}
                            placeholder="Sort By..."
                        />
                    </div>

                    {activeFilterCount > 0 && (
                        <button
                            onClick={resetFilters}
                            className="btn btn-secondary"
                            style={{ height: '42px', padding: '0 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#dc2626', borderColor: '#fca5a5' }}
                        >
                            <X size={16} />
                            <span>Reset ({activeFilterCount})</span>
                        </button>
                    )}
                </div>

                {/* Date Quick Tabs */}
                <div className="filter-date-tabs" style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', marginRight: '0.25rem' }}>Time Range:</span>
                    {[
                        { id: 'all', label: 'All Time' },
                        { id: 'today', label: 'Today' },
                        { id: 'thisWeek', label: 'This Week' },
                        { id: 'thisMonth', label: 'This Month' },
                        { id: 'lastMonth', label: 'Last Month' },
                        { id: 'custom', label: 'Custom Range' }
                    ].map(tab => (
                        <button
                            key={tab.id}
                            className={`date-tab-pill ${dateFilter === tab.id ? 'active' : ''}`}
                            onClick={() => setDateFilter(tab.id)}
                        >
                            {tab.label}
                        </button>
                    ))}

                    {dateFilter === 'custom' && (
                        <div style={{ display: 'inline-flex', gap: '0.5rem', alignItems: 'center', marginLeft: '0.5rem' }}>
                            <input
                                type="date"
                                value={customStartDate}
                                onChange={(e) => setCustomStartDate(e.target.value)}
                                style={{ height: '34px', fontSize: '0.85rem', borderRadius: '6px', border: '1px solid var(--border-color)', padding: '0 0.5rem' }}
                            />
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>to</span>
                            <input
                                type="date"
                                value={customEndDate}
                                onChange={(e) => setCustomEndDate(e.target.value)}
                                style={{ height: '34px', fontSize: '0.85rem', borderRadius: '6px', border: '1px solid var(--border-color)', padding: '0 0.5rem' }}
                            />
                        </div>
                    )}
                </div>
            </div>

            {/* Expenses List / Table */}
            <div className="expense-table-card card no-print" style={{ overflow: 'hidden', padding: 0 }}>
                {isLoading ? (
                    <div style={{ padding: '4rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
                        <Loader2 size={36} className="animate-spin text-emerald" />
                        <p style={{ margin: 0, fontSize: '1rem' }}>Loading expenses from database...</p>
                    </div>
                ) : filteredExpenses.length === 0 ? (
                    <div style={{ padding: '4rem 2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--primary-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                            <Wallet size={32} />
                        </div>
                        <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.2rem' }}>No expenses found</h3>
                        <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: '400px', fontSize: '0.9rem' }}>
                            {activeFilterCount > 0
                                ? 'No expense records matched your current filters. Try resetting the filters or modifying your search.'
                                : 'You have not added any expenses yet. Click the button below to record your first operational or project cost.'}
                        </p>
                        {activeFilterCount > 0 ? (
                            <button className="btn btn-secondary" onClick={resetFilters} style={{ marginTop: '0.5rem' }}>
                                Clear All Filters
                            </button>
                        ) : (
                            <button className="btn btn-emerald" onClick={handleOpenAddModal} style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Plus size={18} />
                                <span>Add First Expense</span>
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="table-responsive">
                        <table className="expense-data-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '105px' }}>Date</th>
                                    <th style={{ width: '280px', maxWidth: '300px' }}>Expense Description</th>
                                    <th>Category</th>
                                    <th>Vendor / Paid To</th>
                                    <th>Payment Mode</th>
                                    <th>Ref / Bill No</th>
                                    <th style={{ textAlign: 'right' }}>Amount</th>
                                    <th style={{ textAlign: 'center', width: '125px' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedExpenses.map((item) => {
                                    const catInfo = EXPENSE_CATEGORIES.find(c => c.id === item.category) || {
                                        label: item.categoryLabel || item.category || 'Other',
                                        icon: '📦',
                                        color: '#64748b'
                                    };

                                    let formattedDate = 'N/A';
                                    try {
                                        if (item.date) {
                                            formattedDate = format(parseISO(item.date), 'dd MMM yyyy');
                                        }
                                    } catch {
                                        formattedDate = item.date;
                                    }

                                    return (
                                        <tr key={item.id} className="expense-row">
                                            <td style={{ whiteSpace: 'nowrap', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                                                {formattedDate}
                                            </td>
                                            <td style={{ maxWidth: '280px', overflow: 'hidden' }}>
                                                <div
                                                    title="Click to view all details in popup"
                                                    onClick={() => setViewingExpense(item)}
                                                    className="expense-title-cell"
                                                    style={{
                                                        fontWeight: 600,
                                                        color: 'var(--text-main)',
                                                        fontSize: '0.93rem',
                                                        whiteSpace: 'nowrap',
                                                        overflow: 'hidden',
                                                        textOverflow: 'ellipsis',
                                                        cursor: 'pointer'
                                                    }}
                                                >
                                                    {item.title}
                                                </div>
                                                {item.projectOrCustomer && (
                                                    <div style={{ fontSize: '0.78rem', color: 'var(--primary)', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                        <Building2 size={12} style={{ flexShrink: 0 }} />
                                                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>Project: {item.projectOrCustomer}</span>
                                                    </div>
                                                )}
                                            </td>
                                            <td>
                                                <span
                                                    className="expense-category-badge"
                                                    style={{
                                                        backgroundColor: `${catInfo.color}15`,
                                                        color: catInfo.color,
                                                        borderColor: `${catInfo.color}35`
                                                    }}
                                                >
                                                    <span>{catInfo.icon}</span>
                                                    <span>{item.category === 'other' && item.categoryLabel ? item.categoryLabel : catInfo.label}</span>
                                                </span>
                                            </td>
                                            <td style={{ color: 'var(--text-main)', fontSize: '0.9rem' }}>
                                                {item.paidTo ? (
                                                    <span>{item.paidTo}</span>
                                                ) : (
                                                    <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>-</span>
                                                )}
                                            </td>
                                            <td>
                                                <span className="payment-mode-pill">
                                                    {item.paymentMethod || 'Cash'}
                                                </span>
                                            </td>
                                            <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                                {item.referenceNo || '-'}
                                            </td>
                                            <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                                                <span className="expense-amount-tag">
                                                    {formatCurrency(item.amount)}
                                                </span>
                                            </td>
                                            <td>
                                                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.45rem' }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => setViewingExpense(item)}
                                                        className="btn-action-view"
                                                        title="View Complete Details in Popup"
                                                    >
                                                        <Eye size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEditModal(item)}
                                                        className="btn-action-edit"
                                                        title="Edit Expense"
                                                    >
                                                        <Edit3 size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteClick(item)}
                                                        className="btn-action-delete"
                                                        title="Delete Expense"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                            <tfoot>
                                <tr className="expense-table-footer">
                                    <td colSpan={6} style={{ textAlign: 'right', fontWeight: 600, padding: '1rem', color: 'var(--text-main)' }}>
                                        Total ({filteredExpenses.length} Records):
                                    </td>
                                    <td style={{ textAlign: 'right', padding: '1rem', fontWeight: 700, fontSize: '1.1rem', color: '#059669' }}>
                                        {formatCurrency(stats.totalAmount)}
                                    </td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {/* Pagination Controls - show after 10 transactions */}
                    {totalPages > 1 && (
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            padding: '0.9rem 1.25rem',
                            borderTop: '1px solid var(--border-color)',
                            backgroundColor: '#ffffff',
                            flexWrap: 'wrap',
                            gap: '0.75rem'
                        }}>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                                Showing <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{startIndex + 1}</span> to{' '}
                                <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                                    {Math.min(startIndex + ITEMS_PER_PAGE, filteredExpenses.length)}
                                </span>{' '}
                                of <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{filteredExpenses.length}</span> transactions
                            </div>

                            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                                <button
                                    type="button"
                                    className="btn"
                                    disabled={currentPage === 1}
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    style={{
                                        padding: '0.4rem 0.75rem',
                                        fontSize: '0.85rem',
                                        fontWeight: 500,
                                        opacity: currentPage === 1 ? 0.45 : 1,
                                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                                        backgroundColor: 'white',
                                        color: 'var(--text-main)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        minHeight: 'auto',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.3rem'
                                    }}
                                >
                                    <ChevronLeft size={16} />
                                    <span>Previous</span>
                                </button>

                                {getPageNumbers().map((item, idx) => {
                                    if (item === '...') {
                                        return (
                                            <span
                                                key={`dots-${idx}`}
                                                style={{
                                                    padding: '0.4rem 0.35rem',
                                                    color: 'var(--text-muted)',
                                                    fontSize: '0.88rem',
                                                    userSelect: 'none'
                                                }}
                                            >
                                                ...
                                            </span>
                                        );
                                    }

                                    const pageNum = Number(item);
                                    const isCurrent = currentPage === pageNum;

                                    return (
                                        <button
                                            key={pageNum}
                                            type="button"
                                            onClick={() => setCurrentPage(pageNum)}
                                            style={{
                                                padding: '0.4rem 0.75rem',
                                                fontSize: '0.85rem',
                                                fontWeight: isCurrent ? 700 : 500,
                                                backgroundColor: isCurrent ? 'var(--primary)' : 'var(--surface)',
                                                color: isCurrent ? 'var(--on-primary)' : 'var(--ink)',
                                                border: isCurrent ? '1px solid var(--primary)' : '1px solid var(--line)',
                                                borderRadius: '6px',
                                                cursor: 'pointer',
                                                minWidth: '34px',
                                                display: 'flex',
                                                justifyContent: 'center',
                                                alignItems: 'center',
                                                minHeight: 'auto',
                                                transition: 'all 0.15s ease'
                                            }}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}

                                <button
                                    type="button"
                                    className="btn"
                                    disabled={currentPage === totalPages}
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    style={{
                                        padding: '0.4rem 0.75rem',
                                        fontSize: '0.85rem',
                                        fontWeight: 500,
                                        opacity: currentPage === totalPages ? 0.45 : 1,
                                        cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                                        backgroundColor: 'white',
                                        color: 'var(--text-main)',
                                        border: '1px solid var(--border-color)',
                                        borderRadius: '6px',
                                        minHeight: 'auto',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.3rem'
                                    }}
                                >
                                    <span>Next</span>
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    )}
                    </>
                )}
            </div>

            {/* Add / Edit Expense Modal */}
            <AnimatePresence>
                {isModalOpen && (
                    <div className="modal-overlay" style={{ zIndex: 99999, overflowY: 'auto' }}>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98, y: 15 }}
                            transition={{ duration: 0.18 }}
                            className="expense-modal-card card"
                            style={{
                                width: '740px',
                                maxWidth: 'calc(100vw - 2rem)',
                                margin: 'auto',
                                overflow: 'visible',
                                padding: '1.25rem 1.6rem',
                                boxSizing: 'border-box'
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.55rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                    <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#ecfdf5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <Wallet size={18} />
                                    </div>
                                    <div>
                                        <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 600, color: 'var(--text-main)', lineHeight: '1.2' }}>
                                            {formData.id ? 'Edit Expense Record' : 'Add New Expense'}
                                        </h2>
                                        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                            Record expenditure details for company accounts
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsModalOpen(false)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            <form onSubmit={handleSaveExpense}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.55rem' }}>
                                    {/* Date */}
                                    <div>
                                        <label className="form-label required">Date</label>
                                        <input
                                            type="date"
                                            value={formData.date}
                                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                            className={`form-input ${formErrors.date ? 'input-error' : ''}`}
                                            required
                                        />
                                        {formErrors.date && <span className="error-text">{formErrors.date}</span>}
                                    </div>

                                    {/* Amount with Indian Index & No Scrolling */}
                                    <div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                                            <label className="form-label required" style={{ margin: 0 }}>Amount (₹)</label>
                                            {indianIndex && indianIndex.unitIndex && (
                                                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#059669', backgroundColor: '#ecfdf5', padding: '1px 6px', borderRadius: '4px', border: '1px solid #a7f3d0' }}>
                                                    {indianIndex.unitIndex}
                                                </span>
                                            )}
                                        </div>
                                        <input
                                            type="text"
                                            inputMode="decimal"
                                            placeholder="Enter amount (e.g. 4500)"
                                            value={formData.amount}
                                            onChange={(e) => {
                                                const val = e.target.value.replace(/[^0-9.]/g, '');
                                                const parts = val.split('.');
                                                const sanitized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : val;
                                                setFormData({ ...formData, amount: sanitized });
                                            }}
                                            onWheel={(e) => e.target.blur()}
                                            className={`form-input ${formErrors.amount ? 'input-error' : ''}`}
                                            autoComplete="off"
                                            required
                                        />
                                        {indianIndex ? (
                                            <div style={{ marginTop: '0.2rem', fontSize: '0.74rem', color: '#059669', lineHeight: '1.2' }}>
                                                <span style={{ fontWeight: 700 }}>{indianIndex.formatted}</span>
                                                {indianIndex.words && (
                                                    <span style={{ color: '#475569', marginLeft: '0.3rem' }}>
                                                        ({indianIndex.words})
                                                    </span>
                                                )}
                                            </div>
                                        ) : formErrors.amount ? (
                                            <span className="error-text">{formErrors.amount}</span>
                                        ) : (
                                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem', display: 'block' }}>
                                                Enter value in ₹ (e.g. 150000)
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Title */}
                                <div style={{ marginBottom: '0.55rem' }}>
                                    <label className="form-label required">Expense Description / Title</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Solar panel mounting rails transport to site"
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        className={`form-input ${formErrors.title ? 'input-error' : ''}`}
                                        required
                                    />
                                    {formErrors.title && <span className="error-text">{formErrors.title}</span>}
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.55rem' }}>
                                    {/* Category */}
                                    <div>
                                        <label className="form-label">Category</label>
                                        <CustomSelect
                                            value={formData.category}
                                            onChange={(val) => setFormData({ ...formData, category: val })}
                                            options={modalCategoryOptions}
                                            buttonStyle={{ height: '36px', borderRadius: '8px', fontSize: '0.88rem' }}
                                        />
                                    </div>

                                    {/* Payment Method */}
                                    <div>
                                        <label className="form-label">Payment Mode</label>
                                        <CustomSelect
                                            value={formData.paymentMethod}
                                            onChange={(val) => setFormData({ ...formData, paymentMethod: val })}
                                            options={modalPaymentOptions}
                                            buttonStyle={{ height: '36px', borderRadius: '8px', fontSize: '0.88rem' }}
                                        />
                                    </div>
                                </div>

                                {/* Custom Text for Other Expense Category */}
                                {formData.category === 'other' && (
                                    <div style={{ marginBottom: '0.55rem', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.5rem 0.75rem' }}>
                                        <label className="form-label required" style={{ color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                                            <span>📦 Enter Other Expense Category / Name</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Municipal Tax, Safety Gear, Generator Fuel, etc."
                                            value={formData.otherCategoryText}
                                            onChange={(e) => setFormData({ ...formData, otherCategoryText: e.target.value })}
                                            className={`form-input ${formErrors.otherCategoryText ? 'input-error' : ''}`}
                                            required
                                            autoFocus
                                        />
                                        {formErrors.otherCategoryText ? (
                                            <span className="error-text">{formErrors.otherCategoryText}</span>
                                        ) : (
                                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem', display: 'block' }}>
                                                Specify the custom name for this expense category
                                            </span>
                                        )}
                                    </div>
                                )}

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.55rem' }}>
                                    {/* Vendor / Paid To */}
                                    <div>
                                        <label className="form-label">Paid To / Vendor</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Sri Balaji Hardware"
                                            value={formData.paidTo}
                                            onChange={(e) => setFormData({ ...formData, paidTo: e.target.value })}
                                            className="form-input"
                                        />
                                    </div>

                                    {/* Reference / Bill No */}
                                    <div>
                                        <label className="form-label">Bill / Ref / UPI Txn No</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. UPI-92837482, Inv #104"
                                            value={formData.referenceNo}
                                            onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                                            className="form-input"
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
                                    {/* Project or PMSG App No */}
                                    <div>
                                        <label className="form-label">Project / PMSG App No</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. NP-APSPD-XXXXXX"
                                            value={formData.projectOrCustomer}
                                            onChange={(e) => setFormData({ ...formData, projectOrCustomer: e.target.value })}
                                            className="form-input"
                                        />
                                    </div>

                                    {/* Notes */}
                                    <div>
                                        <label className="form-label">Additional Notes</label>
                                        <input
                                            type="text"
                                            placeholder="Remarks, warranty info, etc."
                                            value={formData.notes}
                                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                            className="form-input"
                                        />
                                    </div>
                                </div>

                                {/* Modal Actions */}
                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                                    <button
                                        type="button"
                                        onClick={() => setIsModalOpen(false)}
                                        className="btn btn-secondary"
                                        disabled={isSaving}
                                        style={{ padding: '0.45rem 1rem', fontSize: '0.86rem', minHeight: '36px' }}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className="btn btn-emerald"
                                        disabled={isSaving}
                                        style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '120px', justifyContent: 'center', padding: '0.45rem 1.15rem', fontSize: '0.86rem', minHeight: '36px' }}
                                    >
                                        {isSaving ? (
                                            <>
                                                <Loader2 size={16} className="animate-spin" />
                                                <span>Saving...</span>
                                            </>
                                        ) : (
                                            <>
                                                <Check size={16} />
                                                <span>{formData.id ? 'Update Expense' : 'Save Expense'}</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* View Full Expense Details Modal */}
            <AnimatePresence>
                {viewingExpense && (
                    <div className="modal-overlay" style={{ zIndex: 99999, overflowY: 'auto' }}>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98, y: 15 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.98, y: 15 }}
                            transition={{ duration: 0.18 }}
                            className="expense-modal-card card"
                            style={{
                                width: '740px',
                                maxWidth: 'calc(100vw - 2rem)',
                                margin: 'auto',
                                overflow: 'hidden',
                                padding: '1.25rem 1.6rem',
                                boxSizing: 'border-box'
                            }}
                        >
                            {/* Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.55rem' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                                    <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#eff6ff', color: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <Eye size={18} />
                                    </div>
                                    <div>
                                        <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 600, color: 'var(--text-main)', lineHeight: '1.2' }}>
                                            Expense Details
                                        </h2>
                                        <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                            Complete transaction and vendor information
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setViewingExpense(null)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '4px' }}
                                >
                                    <X size={18} />
                                </button>
                            </div>

                            {/* Amount Banner */}
                            <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '0.7rem 1rem', marginBottom: '0.75rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                                    <div>
                                        <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                            Amount
                                        </span>
                                        <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#059669', lineHeight: '1.2' }}>
                                            {formatCurrency(viewingExpense.amount)}
                                        </div>
                                    </div>
                                    {getIndianIndexSummary(viewingExpense.amount)?.unitIndex && (
                                        <span style={{ backgroundColor: '#059669', color: 'white', fontWeight: 700, fontSize: '0.78rem', padding: '0.2rem 0.65rem', borderRadius: '16px' }}>
                                            {getIndianIndexSummary(viewingExpense.amount).unitIndex}
                                        </span>
                                    )}
                                </div>
                                {getIndianIndexSummary(viewingExpense.amount)?.words && (
                                    <div style={{ fontSize: '0.78rem', color: '#15803d', marginTop: '0.2rem', fontStyle: 'italic', fontWeight: 500 }}>
                                        {getIndianIndexSummary(viewingExpense.amount).words}
                                    </div>
                                )}
                            </div>

                            {/* Full Description Box */}
                            <div style={{ marginBottom: '0.75rem' }}>
                                <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '0.25rem' }}>
                                    Full Description
                                </span>
                                <div style={{
                                    backgroundColor: '#f8fafc',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '8px',
                                    padding: '0.6rem 0.8rem',
                                    fontSize: '0.88rem',
                                    color: 'var(--text-main)',
                                    maxHeight: '90px',
                                    overflowY: 'auto',
                                    whiteSpace: 'pre-wrap',
                                    wordBreak: 'break-word',
                                    lineHeight: '1.45'
                                }}>
                                    {viewingExpense.title}
                                </div>
                            </div>

                            {/* Details Grid */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.65rem 0.9rem', marginBottom: '0.75rem', backgroundColor: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '0.7rem 0.9rem' }}>
                                <div>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Date</span>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                                        {viewingExpense.date ? format(parseISO(viewingExpense.date), 'dd MMM yyyy') : 'N/A'}
                                    </div>
                                </div>

                                <div>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Category</span>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                                        {EXPENSE_CATEGORIES.find(c => c.id === viewingExpense.category)?.icon}{' '}
                                        {EXPENSE_CATEGORIES.find(c => c.id === viewingExpense.category)?.label || viewingExpense.categoryLabel || viewingExpense.category}
                                    </div>
                                </div>

                                <div>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Payment Mode</span>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                                        {viewingExpense.paymentMethod || 'Cash'}
                                    </div>
                                </div>

                                <div>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Vendor / Paid To</span>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                                        {viewingExpense.paidTo || '-'}
                                    </div>
                                </div>

                                <div>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Bill / Ref No</span>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)', marginTop: '2px' }}>
                                        {viewingExpense.referenceNo || '-'}
                                    </div>
                                </div>

                                <div>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase' }}>Project / PMSG</span>
                                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2563eb', marginTop: '2px' }}>
                                        {viewingExpense.projectOrCustomer || '-'}
                                    </div>
                                </div>
                            </div>

                            {viewingExpense.notes && (
                                <div style={{ marginBottom: '0.75rem', backgroundColor: '#f8fafc', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block', textTransform: 'uppercase', marginBottom: '2px' }}>Additional Remarks / Notes:</span>
                                    <div style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
                                        {viewingExpense.notes}
                                    </div>
                                </div>
                            )}

                            {/* Footer Actions */}
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', borderTop: '1px solid var(--border-color)', paddingTop: '0.75rem' }}>
                                <button
                                    onClick={() => {
                                        const exp = viewingExpense;
                                        setViewingExpense(null);
                                        handleOpenEditModal(exp);
                                    }}
                                    className="btn btn-secondary"
                                    style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 1rem', fontSize: '0.86rem', minHeight: '36px' }}
                                >
                                    <Edit3 size={16} />
                                    <span>Edit</span>
                                </button>
                                <button
                                    onClick={() => setViewingExpense(null)}
                                    className="btn btn-emerald"
                                    style={{ padding: '0.45rem 1.15rem', fontSize: '0.86rem', minHeight: '36px' }}
                                >
                                    Close
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Printable Statement (Hidden on screen, shown in print dialog) */}
            <div style={{ display: 'none' }}>
                <div ref={printRef} className="print-expense-sheet" style={{ padding: '30px', fontFamily: 'Inter, sans-serif', color: '#1e293b' }}>
                    {/* Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #059669', paddingBottom: '15px', marginBottom: '20px' }}>
                        <div>
                            <h1 style={{ margin: 0, color: '#059669', fontSize: '24px', fontWeight: 'bold' }}>
                                SURYODHAYA GREEN SOLAR
                            </h1>
                            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                                D.No 6-61, S Kothapalli, Sri Sathya Sai Dist, Andhra Pradesh - 515601
                            </p>
                            <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: '#64748b' }}>
                                GSTIN: 37AQMPR7063E1ZF | PAN: AQMPR7063E
                            </p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>EXPENSE STATEMENT</h2>
                            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#64748b' }}>
                                Generated: {format(new Date(), 'dd MMM yyyy, hh:mm a')}
                            </p>
                            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                                Total Records: {filteredExpenses.length}
                            </p>
                        </div>
                    </div>

                    {/* Summary row */}
                    <div style={{ display: 'flex', gap: '20px', marginBottom: '20px', backgroundColor: '#f8fafc', padding: '12px 16px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                        <div>
                            <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Filtered Period Total</span>
                            <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#059669' }}>
                                {formatCurrency(stats.totalAmount)}
                            </div>
                        </div>
                        <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: '20px' }}>
                            <span style={{ fontSize: '11px', color: '#64748b', textTransform: 'uppercase' }}>Top Category</span>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>
                                {stats.topCategory} ({formatCurrency(stats.maxCategoryAmount)})
                            </div>
                        </div>
                    </div>

                    {/* Table */}
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#059669', color: 'white' }}>
                                <th style={{ padding: '8px 6px', textAlign: 'center', width: '35px' }}>#</th>
                                <th style={{ padding: '8px 8px', textAlign: 'left', width: '80px' }}>Date</th>
                                <th style={{ padding: '8px 8px', textAlign: 'left' }}>Description</th>
                                <th style={{ padding: '8px 8px', textAlign: 'left', width: '120px' }}>Category</th>
                                <th style={{ padding: '8px 8px', textAlign: 'left', width: '120px' }}>Paid To</th>
                                <th style={{ padding: '8px 8px', textAlign: 'center', width: '90px' }}>Mode</th>
                                <th style={{ padding: '8px 8px', textAlign: 'left', width: '90px' }}>Ref / Bill No</th>
                                <th style={{ padding: '8px 8px', textAlign: 'right', width: '100px' }}>Amount (₹)</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredExpenses.map((item, idx) => {
                                let dt = 'N/A';
                                try {
                                    if (item.date) dt = format(parseISO(item.date), 'dd/MM/yyyy');
                                } catch { }
                                return (
                                    <tr key={item.id} style={{ borderBottom: '1px solid #e2e8f0', backgroundColor: idx % 2 === 0 ? 'white' : '#f8fafc' }}>
                                        <td style={{ padding: '6px', textAlign: 'center' }}>{idx + 1}</td>
                                        <td style={{ padding: '6px 8px' }}>{dt}</td>
                                        <td style={{ padding: '6px 8px' }}>
                                            <div style={{ fontWeight: 600 }}>{item.title}</div>
                                            {item.projectOrCustomer && (
                                                <div style={{ color: '#2563eb', fontSize: '10px' }}>Ref: {item.projectOrCustomer}</div>
                                            )}
                                        </td>
                                        <td style={{ padding: '6px 8px' }}>{item.categoryLabel || item.category}</td>
                                        <td style={{ padding: '6px 8px' }}>{item.paidTo || '-'}</td>
                                        <td style={{ padding: '6px 8px', textAlign: 'center' }}>{item.paymentMethod || 'Cash'}</td>
                                        <td style={{ padding: '6px 8px' }}>{item.referenceNo || '-'}</td>
                                        <td style={{ padding: '6px 8px', textAlign: 'right', fontWeight: 600 }}>
                                            {formatCurrency(item.amount)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr style={{ borderTop: '2px solid #059669', backgroundColor: '#ecfdf5' }}>
                                <td colSpan={7} style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: '12px' }}>
                                    GRAND TOTAL:
                                </td>
                                <td style={{ padding: '10px 8px', textAlign: 'right', fontWeight: 'bold', fontSize: '13px', color: '#059669' }}>
                                    {formatCurrency(stats.totalAmount)}
                                </td>
                            </tr>
                        </tfoot>
                    </table>

                    {/* Signatures */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '50px', paddingTop: '20px' }}>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ borderTop: '1px solid #94a3b8', width: '180px', paddingTop: '6px', fontSize: '12px', fontWeight: 600 }}>
                                Manager (B Ramesh)
                            </div>
                        </div>
                        <div style={{ textAlign: 'center' }}>
                            <div style={{ borderTop: '1px solid #94a3b8', width: '180px', paddingTop: '6px', fontSize: '12px', fontWeight: 600 }}>
                                Authorized Signatory
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Delete Alert Modal */}
            <AlertModal
                isOpen={deleteAlert.isOpen}
                title="Delete Expense"
                message={
                    deleteAlert.item ? (
                        <div style={{ textAlign: 'center' }}>
                            <p style={{ margin: '0 0 0.85rem 0', color: '#475569', fontSize: '0.92rem', lineHeight: '1.45' }}>
                                Are you sure you want to delete this expense? This action cannot be undone.
                            </p>
                            <div style={{
                                backgroundColor: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: '10px',
                                padding: '0.75rem 0.9rem',
                                textAlign: 'left',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '0.35rem',
                                margin: '0 auto',
                                width: '100%',
                                boxSizing: 'border-box'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                        Expense Amount
                                    </span>
                                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#dc2626' }}>
                                        {formatCurrency(deleteAlert.item.amount || 0)}
                                    </span>
                                </div>
                                <div
                                    title={deleteAlert.item.title}
                                    style={{
                                        fontSize: '0.88rem',
                                        fontWeight: 600,
                                        color: '#1e293b',
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        width: '100%'
                                    }}
                                >
                                    {deleteAlert.item.title || 'Untitled Expense'}
                                </div>
                                {(deleteAlert.item.categoryLabel || deleteAlert.item.category) && (
                                    <div style={{ fontSize: '0.78rem', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px dashed #e2e8f0', paddingTop: '0.35rem', marginTop: '0.2rem' }}>
                                        <span style={{ color: '#94a3b8' }}>Category</span>
                                        <span style={{ fontWeight: 600, color: '#334155' }}>
                                            {deleteAlert.item.categoryLabel || deleteAlert.item.category}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : 'Are you sure you want to delete this expense? This action cannot be undone.'
                }
                type="warning"
                showCancel={true}
                cancelText="Cancel"
                confirmText="Delete"
                confirmStyle="btn-danger"
                onCancel={() => setDeleteAlert({ isOpen: false, item: null })}
                onConfirm={confirmDeleteExpense}
            />

            {/* Saving Animation Overlay */}
            {isSaving && (
                <div className="modal-overlay" style={{ zIndex: 9999 }}>
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', padding: '3rem', minWidth: '350px' }}>
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                            style={{
                                width: '60px',
                                height: '60px',
                                border: '4px solid rgba(34, 197, 94, 0.2)',
                                borderTop: '4px solid #22c55e',
                                borderRadius: '50%'
                            }}
                        />
                        <motion.h2
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{ margin: 0, fontWeight: 500, fontSize: '1.1rem', color: 'var(--text-main)', textAlign: 'center', lineHeight: '1.5' }}
                        >
                            Saving Expense...<br />Please wait while your expense is saved.
                        </motion.h2>
                    </div>
                </div>
            )}

            {/* Deleting Animation Overlay */}
            {isDeleting && (
                <div className="modal-overlay" style={{ zIndex: 9999 }}>
                    <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem', padding: '3rem', minWidth: '350px' }}>
                        <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                            style={{
                                width: '60px',
                                height: '60px',
                                border: '4px solid rgba(239, 68, 68, 0.2)',
                                borderTop: '4px solid #ef4444',
                                borderRadius: '50%'
                            }}
                        />
                        <motion.h2
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            style={{ margin: 0, fontWeight: 500, fontSize: '1.1rem', color: 'var(--text-main)', textAlign: 'center', lineHeight: '1.5' }}
                        >
                            Deleting Expense...<br />Please wait.
                        </motion.h2>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ExpenseManager;
