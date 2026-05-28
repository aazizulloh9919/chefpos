import React, { useState, useEffect } from "react";
import { supabase } from "../../base/supabaseClient";
import { useTranslation } from "react-i18next";
import "./Dashboard.css";

const Dashboard = ({ user, userStats }) => {
    const { t } = useTranslation();
    const [todayStats, setTodayStats] = useState({
        orders: [],
        totalRevenue: 0,
        ordersCount: 0
    });
    const [activeTables, setActiveTables] = useState(0);
    const [freeTables, setFreeTables] = useState(0);
    const [reservedTables, setReservedTables] = useState(0);
    const [popularDishes, setPopularDishes] = useState([]);
    const [pendingOrders, setPendingOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
        const interval = setInterval(fetchDashboardData, 30000);
        return () => clearInterval(interval);
    }, []);

    const fetchDashboardData = async () => {
        try {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            let query = supabase
                .from("orders")
                .select("*")
                .gte("created_at", today.toISOString())
                .order("created_at", { ascending: false });

            if (user?.role !== "admin" && user?.role !== "manager") {
                query = query.eq("created_by", user?.id);
            }

            const { data: todayOrders } = await query;

            const { data: tables } = await supabase.from("tables").select("status");
            setActiveTables(tables?.filter(t => t.status === "occupied").length || 0);
            setFreeTables(tables?.filter(t => t.status === "free").length || 0);
            setReservedTables(tables?.filter(t => t.status === "reserved").length || 0);

            if (user?.role === "kitchen" || user?.role === "admin" || user?.role === "manager") {
                const { data: activeOrders } = await supabase
                    .from("orders")
                    .select(`
                        id,
                        table_id,
                        tables (number),
                        status,
                        created_at,
                        order_items (quantity, menu_items (name))
                    `)
                    .in("status", ["active", "preparing"])
                    .order("created_at", { ascending: true });

                setPendingOrders(activeOrders || []);
            }

            const { data: orderItems } = await supabase
                .from("order_items")
                .select("menu_item_id, quantity, menu_items(name)")
                .gte("created_at", today.toISOString());

            const dishStats = {};
            orderItems?.forEach(item => {
                const name = item.menu_items?.name;
                if (name) {
                    dishStats[name] = (dishStats[name] || 0) + item.quantity;
                }
            });

            const topDishes = Object.entries(dishStats)
                .map(([name, count]) => ({ name, count }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 5);

            setPopularDishes(topDishes);

            const filteredOrders = todayOrders || [];
            const totalRevenue = filteredOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);

            setTodayStats({
                orders: filteredOrders.slice(0, 10),
                totalRevenue,
                ordersCount: filteredOrders.length
            });

        } catch (error) {
            console.error("Error fetching dashboard data:", error);
        } finally {
            setLoading(false);
        }
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return t('dashboard.morning');
        if (hour < 18) return t('dashboard.afternoon');
        return t('dashboard.evening');
    };

    const getRoleName = () => {
        switch (user?.role) {
            case "admin": return `👑 ${t('dashboard.admin')}`;
            case "manager": return `📊 ${t('dashboard.manager')}`;
            case "waiter": return `🍽️ ${t('dashboard.waiter')}`;
            case "kitchen": return `🔪 ${t('dashboard.kitchen')}`;
            default: return t('dashboard.employee');
        }
    };

    const getOrderStatusText = (status) => {
        switch(status) {
            case "completed": return `✅ ${t('dashboard.completed')}`;
            case "ready": return `🟢 ${t('dashboard.ready')}`;
            case "preparing": return `🔵 ${t('dashboard.preparing')}`;
            default: return `🆕 ${t('dashboard.new')}`;
        }
    };

    const getOrderStatusBadge = (status) => {
        switch(status) {
            case "active": return `🆕 ${t('dashboard.newOrder')}`;
            case "preparing": return `🔵 ${t('dashboard.cooking')}`;
            default: return status;
        }
    };

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="spinner"></div>
                <p>{t('dashboard.loading')}</p>
            </div>
        );
    }

    return (
        <div className="dashboard-container">
            <div className="welcome-section">
                <div className="welcome-text">
                    <h1>{getGreeting()}, {user?.full_name || t('dashboard.employee')}! 👋</h1>
                    <p>{getRoleName()} • {new Date().toLocaleDateString()}</p>
                </div>
                <div className="time-info">
                    {new Date().toLocaleTimeString()}
                </div>
            </div>

            <div className="stats-grid-dashboard">
                <div className="stat-card-dashboard" style={{ borderLeftColor: "#f59e0b" }}>
                    <div className="stat-icon">💰</div>
                    <div className="stat-info">
                        <h3>{t('dashboard.todayRevenue')}</h3>
                        <div className="stat-number">{todayStats.totalRevenue.toLocaleString()} so'm</div>
                    </div>
                </div>

                <div className="stat-card-dashboard" style={{ borderLeftColor: "#10b981" }}>
                    <div className="stat-icon">📋</div>
                    <div className="stat-info">
                        <h3>{t('dashboard.todayOrders')}</h3>
                        <div className="stat-number">{todayStats.ordersCount}</div>
                    </div>
                </div>

                <div className="stat-card-dashboard" style={{ borderLeftColor: "#3b82f6" }}>
                    <div className="stat-icon">🪑</div>
                    <div className="stat-info">
                        <h3>{t('dashboard.tables')}</h3>
                        <div className="stat-number-group">
                            <span className="stat-number-small occupied">🟠 {t('dashboard.occupied')}: {activeTables}</span>
                            <span className="stat-number-small free">🟢 {t('dashboard.free')}: {freeTables}</span>
                            <span className="stat-number-small reserved">🔵 {t('dashboard.reserved')}: {reservedTables}</span>
                        </div>
                    </div>
                </div>

                <div className="stat-card-dashboard" style={{ borderLeftColor: "#8b5cf6" }}>
                    <div className="stat-icon">⭐</div>
                    <div className="stat-info">
                        <h3>{t('dashboard.completedOrders')}</h3>
                        <div className="stat-number">{userStats?.completedOrders || 0}</div>
                    </div>
                </div>
            </div>

            {(user?.role === "kitchen" || user?.role === "admin") && pendingOrders.length > 0 && (
                <div className="kitchen-queue">
                    <div className="dashboard-card full-width">
                        <div className="card-header">
                            <h3>🍳 {t('dashboard.orderQueue')}</h3>
                            <span className="queue-count">{pendingOrders.length} {t('dashboard.ordersCount')}</span>
                        </div>
                        <div className="pending-orders">
                            {pendingOrders.map(order => (
                                <div key={order.id} className="pending-order-item">
                                    <div className="order-header-info">
                                        <span className="order-id">{t('dashboard.table')} №{order.tables?.number || "?"}</span>
                                        <span className={`order-status-badge ${order.status}`}>
                                            {getOrderStatusBadge(order.status)}
                                        </span>
                                    </div>
                                    <div className="order-items-list">
                                        {order.order_items?.slice(0, 3).map((item, idx) => (
                                            <span key={idx} className="order-item-tag">
                                                {item.quantity} x {item.menu_items?.name}
                                            </span>
                                        ))}
                                        {order.order_items?.length > 3 && (
                                            <span className="order-item-tag">+{order.order_items.length - 3}</span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="dashboard-two-columns">
                <div className="dashboard-card">
                    <div className="card-header">
                        <h3>🏆 {t('dashboard.popularDishes')}</h3>
                    </div>
                    <div className="popular-dishes">
                        {popularDishes.length > 0 ? (
                            popularDishes.map((dish, idx) => (
                                <div key={idx} className="dish-item">
                                    <span className="dish-rank">{idx + 1}</span>
                                    <span className="dish-name">{dish.name}</span>
                                    <span className="dish-count">{dish.count} {t('dashboard.orders')}</span>
                                </div>
                            ))
                        ) : (
                            <div className="empty-state">{t('dashboard.noData')}</div>
                        )}
                    </div>
                </div>

                <div className="dashboard-card">
                    <div className="card-header">
                        <h3>🕐 {t('dashboard.recentOrders')}</h3>
                    </div>
                    <div className="recent-orders">
                        {todayStats.orders.length > 0 ? (
                            todayStats.orders.map(order => (
                                <div key={order.id} className="recent-order-item">
                                    <div className="order-info">
                                        <span className="order-id">#{String(order.id).slice(-6)}</span>
                                        <span className="order-amount">{order.total_amount?.toLocaleString()} so'm</span>
                                    </div>
                                    <span className={`order-status ${order.status}`}>
                                        {getOrderStatusText(order.status)}
                                    </span>
                                </div>
                            ))
                        ) : (
                            <div className="empty-state">{t('dashboard.noOrdersToday')}</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;