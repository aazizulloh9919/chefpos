import React, { useState, useEffect, useRef } from "react";
import "./report.css";
import { supabase } from "../../base/supabaseClient";
import { FaShoppingCart, FaClipboardList, FaReceipt, FaFilePdf, FaFileExcel } from "react-icons/fa";
import { HiTrendingUp, HiTrendingDown } from "react-icons/hi";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import * as XLSX from "xlsx";
import { useTranslation } from "react-i18next";

const Report = () => {
    const { t } = useTranslation();
    const [period, setPeriod] = useState("week");
    const [stats, setStats] = useState({
        totalSales: 0,
        ordersCount: 0,
        averageCheck: 0,
        salesGrowth: 0,
        ordersGrowth: 0,
        checkGrowth: 0
    });
    const [salesData, setSalesData] = useState([]);
    const [topProducts, setTopProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const reportRef = useRef(null);

    useEffect(() => {
        fetchReportData();
    }, [period]);

    const fetchReportData = async () => {
        setLoading(true);
        try {
            const now = new Date();
            let startDate = new Date();
            let prevStartDate = new Date();

            if (period === "day") {
                startDate.setHours(0, 0, 0, 0);
                prevStartDate = new Date(startDate);
                prevStartDate.setDate(prevStartDate.getDate() - 1);
            } else if (period === "week") {
                startDate.setDate(startDate.getDate() - 7);
                prevStartDate = new Date(startDate);
                prevStartDate.setDate(prevStartDate.getDate() - 7);
            } else if (period === "month") {
                startDate.setMonth(startDate.getMonth() - 1);
                prevStartDate = new Date(startDate);
                prevStartDate.setMonth(prevStartDate.getMonth() - 1);
            } else if (period === "year") {
                startDate.setFullYear(startDate.getFullYear() - 1);
                prevStartDate = new Date(startDate);
                prevStartDate.setFullYear(prevStartDate.getFullYear() - 1);
            }

            const { data: currentOrders, error } = await supabase
                .from('orders')
                .select(`
                    id, total_amount, created_at,
                    order_items (quantity, menu_items(name, price))
                `)
                .eq('status', 'completed')
                .gte('created_at', startDate.toISOString())
                .order('created_at', { ascending: true });

            if (error) throw error;

            const { data: prevOrders } = await supabase
                .from('orders')
                .select('total_amount, created_at')
                .eq('status', 'completed')
                .gte('created_at', prevStartDate.toISOString())
                .lt('created_at', startDate.toISOString());

            const totalSales = currentOrders?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
            const ordersCount = currentOrders?.length || 0;
            const averageCheck = ordersCount > 0 ? totalSales / ordersCount : 0;

            const prevTotal = prevOrders?.reduce((sum, o) => sum + (o.total_amount || 0), 0) || 0;
            const prevCount = prevOrders?.length || 0;
            const prevAvg = prevCount > 0 ? prevTotal / prevCount : 0;

            const salesGrowth = prevTotal > 0 ? ((totalSales - prevTotal) / prevTotal) * 100 : 0;
            const ordersGrowth = prevCount > 0 ? ((ordersCount - prevCount) / prevCount) * 100 : 0;
            const checkGrowth = prevAvg > 0 ? ((averageCheck - prevAvg) / prevAvg) * 100 : 0;

            setStats({
                totalSales,
                ordersCount,
                averageCheck: Math.round(averageCheck),
                salesGrowth,
                ordersGrowth,
                checkGrowth
            });

            const productMap = {};
            currentOrders?.forEach(order => {
                order.order_items?.forEach(item => {
                    const name = item.menu_items?.name;
                    if (name) {
                        productMap[name] = (productMap[name] || 0) + (item.quantity || 0);
                    }
                });
            });

            const topList = Object.entries(productMap)
                .map(([name, quantity]) => ({ name, quantity }))
                .sort((a, b) => b.quantity - a.quantity)
                .slice(0, 5);

            setTopProducts(topList);

            const chartData = prepareChartData(currentOrders, period);
            setSalesData(chartData);

        } catch (error) {
            console.error('Error fetching report:', error);
        } finally {
            setLoading(false);
        }
    };

    const prepareChartData = (orders, period) => {
        if (period === "day") {
            const hours = Array.from({ length: 24 }, (_, i) => i);
            return hours.map(hour => {
                const filtered = orders.filter(order => {
                    const d = new Date(order.created_at);
                    return d.getHours() === hour;
                });
                return {
                    label: `${hour}:00`,
                    value: filtered.reduce((sum, o) => sum + (o.total_amount || 0), 0)
                };
            });
        }

        if (period === "week") {
            const days = [t('report.mon'), t('report.tue'), t('report.wed'), t('report.thu'), t('report.fri'), t('report.sat'), t('report.sun')];
            return days.map((day, index) => {
                const filtered = orders.filter(order => {
                    const d = new Date(order.created_at);
                    return d.getDay() === (index + 1) % 7;
                });
                return {
                    label: day,
                    value: filtered.reduce((sum, o) => sum + (o.total_amount || 0), 0)
                };
            });
        }

        if (period === "month") {
            const daysInMonth = 30;
            return Array.from({ length: daysInMonth }, (_, i) => ({
                label: `${i + 1}`,
                value: orders
                    .filter(o => new Date(o.created_at).getDate() === i + 1)
                    .reduce((sum, o) => sum + (o.total_amount || 0), 0)
            }));
        }

        const months = [t('report.jan'), t('report.feb'), t('report.mar'), t('report.apr'), t('report.may'), t('report.jun'), t('report.jul'), t('report.aug'), t('report.sep'), t('report.oct'), t('report.nov'), t('report.dec')];
        return months.map((month, index) => ({
            label: month,
            value: orders
                .filter(o => new Date(o.created_at).getMonth() === index)
                .reduce((sum, o) => sum + (o.total_amount || 0), 0)
        }));
    };

    const exportToPDF = async () => {
        const element = reportRef.current;
        if (!element) return;

        try {
            const canvas = await html2canvas(element, { scale: 2, backgroundColor: "#fff" });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
            const imgWidth = 280;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
            pdf.save(`${t('report.report')}-${period}-${new Date().toISOString().slice(0,10)}.pdf`);
        } catch (e) {
            alert(t('report.pdfError'));
        }
    };

    const exportToExcel = () => {
        const data = salesData.map(item => ({
            [t('report.period')]: item.label,
            [t('report.salesAmount')]: item.value
        }));

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, t('report.sales'));
        XLSX.writeFile(wb, `${t('report.report')}-${period}-${new Date().toISOString().slice(0,10)}.xlsx`);
    };

    const formatNumber = (num) => new Intl.NumberFormat().format(Math.round(num || 0));

    const maxValue = Math.max(...salesData.map(d => d.value), 1);

    if (loading) return <div className="report-loading"><div className="spinner"></div><p>{t('report.loading')}</p></div>;

    return (
        <div className="report-container" ref={reportRef}>
            <div className="report-header">
                <h1> {t('report.title')}</h1>
                <div className="report-actions">
                    <div className="period-selector">
                        <button className={`period-btn ${period === 'day' ? 'active' : ''}`} onClick={() => setPeriod('day')}>{t('report.today')}</button>
                        <button className={`period-btn ${period === 'week' ? 'active' : ''}`} onClick={() => setPeriod('week')}>{t('report.week')}</button>
                        <button className={`period-btn ${period === 'month' ? 'active' : ''}`} onClick={() => setPeriod('month')}>{t('report.month')}</button>
                        <button className={`period-btn ${period === 'year' ? 'active' : ''}`} onClick={() => setPeriod('year')}>{t('report.year')}</button>
                    </div>
                    <div className="export-buttons">
                        <button className="export-pdf-btn" onClick={exportToPDF}><FaFilePdf /> PDF</button>
                        <button className="export-excel-btn" onClick={exportToExcel}><FaFileExcel /> Excel</button>
                    </div>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon green"><FaShoppingCart /></div>
                    <div className="stat-info">
                        <span className="stat-label">{t('report.totalSales')}</span>
                        <span className="stat-value">{formatNumber(stats.totalSales)} {t('report.sum')}</span>
                        <span className={`stat-growth ${stats.salesGrowth >= 0 ? 'positive' : 'negative'}`}>
                            {stats.salesGrowth >= 0 ? <HiTrendingUp /> : <HiTrendingDown />} {stats.salesGrowth.toFixed(1)}%
                        </span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon blue"><FaClipboardList /></div>
                    <div className="stat-info">
                        <span className="stat-label">{t('report.orders')}</span>
                        <span className="stat-value">{formatNumber(stats.ordersCount)}</span>
                        <span className={`stat-growth ${stats.ordersGrowth >= 0 ? 'positive' : 'negative'}`}>
                            {stats.ordersGrowth >= 0 ? <HiTrendingUp /> : <HiTrendingDown />} {stats.ordersGrowth.toFixed(1)}%
                        </span>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon orange"><FaReceipt /></div>
                    <div className="stat-info">
                        <span className="stat-label">{t('report.averageCheck')}</span>
                        <span className="stat-value">{formatNumber(stats.averageCheck)} {t('report.sum')}</span>
                        <span className={`stat-growth ${stats.checkGrowth >= 0 ? 'positive' : 'negative'}`}>
                            {stats.checkGrowth >= 0 ? <HiTrendingUp /> : <HiTrendingDown />} {stats.checkGrowth.toFixed(1)}%
                        </span>
                    </div>
                </div>
            </div>

            {topProducts.length > 0 && (
                <div className="top-products">
                    <h3> {t('report.topProducts')} ({period === 'day' ? t('report.today') : period === 'week' ? t('report.week') : period === 'month' ? t('report.month') : t('report.year')})</h3>
                    <div className="products-list">
                        {topProducts.map((p, i) => (
                            <div key={i} className="product-item">
                                <span className="product-rank">#{i + 1}</span>
                                <span className="product-name">{p.name}</span>
                                <span className="product-quantity">{p.quantity} {t('report.pcs')}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            <div className="chart-container">
                <h3>{t('report.salesDynamics')}</h3>
                <div className="chart-bars">
                    {salesData.map((item, idx) => (
                        <div key={idx} className="chart-bar-wrapper">
                            <div 
                                className="chart-bar" 
                                style={{ height: `${(item.value / maxValue) * 220}px` }}
                            >
                                <span className="bar-value">{formatNumber(item.value)}</span>
                            </div>
                            <span className="bar-label">{item.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Report;