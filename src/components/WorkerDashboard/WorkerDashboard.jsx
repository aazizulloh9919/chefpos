import React, { useState, useEffect } from "react";
import { supabase } from "../../base/supabaseClient";
import { 
    FaUserCircle, 
    FaTrophy, 
    FaClipboardList, 
    FaShoppingCart, 
    FaStar, 
    FaChartLine,
    FaCheckCircle,
    FaHourglassHalf,
    FaUtensils
} from "react-icons/fa";
import "./WorkerDashboard.css";

const levelThresholds = [
    { level: 1, min: 0 },
    { level: 2, min: 10 },
    { level: 3, min: 50 },
    { level: 4, min: 100 },
    { level: 5, min: 200 },
];

const WorkerDashboard = ({ userRole, cart, orders, restaurantName, restaurantId }) => {
    const [loading, setLoading] = useState(true);
    const [profile, setProfile] = useState(null);
    const [completedCount, setCompletedCount] = useState(0);
    const [recentOrders, setRecentOrders] = useState([]);

    useEffect(() => {
        fetchWorkerData();
    }, [restaurantId]);

    const fetchWorkerData = async () => {
        try {
            setLoading(true);
            
            // Получаем все заказы
            const { data: allOrders } = await supabase
                .from("orders")
                .select("*")
                .order("created_at", { ascending: false });

            if (allOrders) {
                setRecentOrders(allOrders.slice(0, 10));
                const completed = allOrders.filter(o => o.status === 'completed').length;
                setCompletedCount(completed);
            }

            // Получаем данные сотрудника
            const { data: employeeData } = await supabase
                .from("employees")
                .select("*")
                .limit(1)
                .maybeSingle();

            if (employeeData) {
                setProfile({
                    full_name: employeeData.full_name || 'Сотрудник',
                    role: employeeData.role || userRole
                });
            } else {
                setProfile({
                    full_name: 'Сотрудник',
                    role: userRole
                });
            }

        } catch (error) {
            console.error("Ошибка:", error);
        } finally {
            setLoading(false);
        }
    };

    const getLevelInfo = (total) => {
        let currentLevel = 1;
        let nextLevel = null;

        for (let i = levelThresholds.length - 1; i >= 0; i--) {
            if (total >= levelThresholds[i].min) {
                currentLevel = levelThresholds[i].level;
                nextLevel = levelThresholds[i + 1] || null;
                break;
            }
        }

        const currentMin = levelThresholds.find(l => l.level === currentLevel).min;
        const progress = nextLevel
            ? ((total - currentMin) / (nextLevel.min - currentMin)) * 100
            : 100;
        const tillNext = nextLevel ? nextLevel.min - total : 0;

        return { level: currentLevel, nextLevelMin: nextLevel?.min || null, progress: Math.min(progress, 100), tillNext };
    };

    const getOrderStatusText = (status) => {
        switch(status) {
            case "completed": return "Завершен";
            case "pending": return "В ожидании";
            case "active": return "Готовится";
            default: return status || "Новый";
        }
    };

    const getOrderStatusIcon = (status) => {
        switch(status) {
            case "completed": return <FaCheckCircle />;
            case "pending": return <FaHourglassHalf />;
            case "active": return <FaUtensils />;
            default: return <FaClipboardList />;
        }
    };

    if (loading) {
        return <div className="wkr_dash_load"><div className="spinner"></div><p>Загрузка...</p></div>;
    }

    const levelInfo = getLevelInfo(completedCount);
    const isEmployee = userRole !== "admin";

    return (
        <div className="wkr_dash">
            <div className="wkr_header">
                <h1 className="wkr_dash_title">
                    <FaChartLine className="title-icon" />
                    Панель управления
                </h1>
                {restaurantName && <span className="restaurant-name">{restaurantName}</span>}
            </div>

            <div className="wkr_prof_card">
                <div className="wkr_prof_avatar">
                    <FaUserCircle className="avatar-default" />
                </div>
                <div className="wkr_prof_details">
                    <h2 className="wkr_prof_name">{profile?.full_name || 'Сотрудник'}</h2>
                    <span className="wkr_prof_role">
                        {userRole === "admin" && "Администратор"}
                        {userRole === "manager" && "Менеджер"}
                        {userRole === "waiter" && "Официант"}
                        {userRole === "kitchen" && "Повар"}
                    </span>
                </div>
            </div>

            <div className="wkr_stats_box">
                <div className="wkr_stat_item">
                    <span className="wkr_stat_label"><FaClipboardList className="stat-icon" /> Выполнено заказов</span>
                    <span className="wkr_stat_value">{completedCount}</span>
                </div>

                {cart && cart.length > 0 && (
                    <div className="wkr_stat_item">
                        <span className="wkr_stat_label"><FaShoppingCart className="stat-icon" /> В корзине</span>
                        <span className="wkr_stat_value">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
                    </div>
                )}

                {isEmployee && (
                    <div className="wkr_level_box">
                        <div className="wkr_level_header">
                            <span><FaTrophy className="level-icon" /> Уровень {levelInfo.level}</span>
                            {levelInfo.nextLevelMin && <span className="wkr_level_next">До {levelInfo.nextLevelMin} заказов</span>}
                        </div>
                        <div className="wkr_progress_bar">
                            <div className="wkr_progress_fill" style={{ width: `${levelInfo.progress}%` }} />
                        </div>
                        {levelInfo.tillNext > 0 && <span className="wkr_level_remaining">Осталось {levelInfo.tillNext} заказов</span>}
                    </div>
                )}
            </div>

            <div className="wkr_orders_box">
                <h3 className="wkr_orders_title"><FaClipboardList className="title-icon" /> Последние заказы</h3>
                {recentOrders.length === 0 ? (
                    <p className="wkr_no_orders">Нет заказов</p>
                ) : (
                    <div className="wkr_orders_list">
                        {recentOrders.map(order => (
                            <div key={order.id} className="wkr_order_item">
                                <span className="wkr_order_id">#{String(order.id).slice(-6)}</span>
                                <span className="wkr_order_date">{new Date(order.created_at).toLocaleString()}</span>
                                <span className="wkr_order_amount">{order.total_amount?.toLocaleString()} сум</span>
                                <span className={`wkr_order_status ${order.status || 'pending'}`}>
                                    {getOrderStatusIcon(order.status || 'pending')}
                                    {getOrderStatusText(order.status || 'pending')}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default WorkerDashboard;