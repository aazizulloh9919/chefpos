import React, { useState, useEffect, useRef } from "react";
import "./KDS.css";
import { supabase } from "../../base/supabaseClient";
import { useTranslation } from "react-i18next";
import { FaBell, FaCheck, FaFire, FaUtensils, FaClock } from "react-icons/fa";

const KDS = () => {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState("yangi");
    const [orders, setOrders] = useState({
        yangi: [],
        tayyorlanmoqda: [],
        tayyor: []
    });
    const [loading, setLoading] = useState(true);
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const audioRef = useRef(null);
    const hasPlayedForCurrentOrders = useRef(new Set());

    useEffect(() => {
        // Создаем аудио элемент
        audioRef.current = new Audio('/sounds/notification.mp3');
        audioRef.current.load();
        
        fetchOrders();

        const subscription = supabase
            .channel('kds_changes')
            .on('postgres_changes',
                { event: '*', schema: 'public', table: 'orders' },
                () => fetchOrders()
            )
            .subscribe();

        return () => subscription.unsubscribe();
    }, []);

    const playSound = () => {
        if (audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(e => console.log('Audio play failed:', e));
        }
    };

    const vibrate = () => {
        if (window.navigator && window.navigator.vibrate) {
            window.navigator.vibrate(200);
        }
    };

    const fetchOrders = async () => {
        try {
            setLoading(true);

            const { data, error } = await supabase
                .from('orders')
                .select(`
                    id,
                    status,
                    total_amount,
                    created_at,
                    tables:table_id (number),
                    order_items (
                        quantity,
                        menu_items (name, price)
                    )
                `)
                .in('status', ['active', 'new', 'preparing', 'ready'])
                .order('created_at', { ascending: false });

            if (error) throw error;

            const categorized = {
                yangi: [],
                tayyorlanmoqda: [],
                tayyor: []
            };

            data?.forEach(order => {
                const status = order.status;

                if (status === 'active' || status === 'new') {
                    categorized.yangi.push(order);
                } else if (status === 'preparing') {
                    categorized.tayyorlanmoqda.push(order);
                } else if (status === 'ready') {
                    categorized.tayyor.push(order);
                }
            });

            // Проверяем новые заказы для уведомления
            const currentOrderIds = new Set(data?.map(o => o.id));
            const oldOrderIds = new Set([
                ...orders.yangi.map(o => o.id),
                ...orders.tayyorlanmoqda.map(o => o.id),
                ...orders.tayyor.map(o => o.id)
            ]);
            
            const newOrders = data?.filter(o => !oldOrderIds.has(o.id));
            
            if (newOrders?.length > 0 && !hasPlayedForCurrentOrders.current.has('new_orders')) {
                hasPlayedForCurrentOrders.current.add('new_orders');
                playSound();
                vibrate();
                showNotification(`Yangi buyurtmalar qabul qilindi! (${newOrders.length} ta)`, 'new');
                // Сбрасываем флаг через 10 секунд
                setTimeout(() => {
                    hasPlayedForCurrentOrders.current.delete('new_orders');
                }, 10000);
            }

            setOrders(categorized);
        } catch (error) {
            console.error('Error fetching orders:', error);
        } finally {
            setLoading(false);
        }
    };

    const showNotification = (message, type = 'default') => {
        const newNotification = {
            id: Date.now(),
            message,
            type,
            read: false,
            timestamp: new Date()
        };
        setNotifications(prev => [newNotification, ...prev]);
        
        // Браузерное уведомление
        if (Notification.permission === 'granted') {
            new Notification('RestoManager - KDS', {
                body: message,
                icon: '/icon-192.png',
                vibrate: [200, 100, 200]
            });
        }
        
        // Всплывающее уведомление
        const toast = document.createElement('div');
        toast.className = `order-toast ${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <span class="toast-icon">🔔</span>
                <div>
                    <strong>Yangi buyurtma!</strong>
                    <p>${message}</p>
                </div>
            </div>
        `;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.classList.add('hide');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };

    const requestNotificationPermission = () => {
        if (Notification && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    };

    const markNotificationRead = (notificationId) => {
        setNotifications(prev => 
            prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
        );
    };

    const updateOrderStatus = async (orderId, newStatus) => {
        if (!orderId) return;

        try {
            const { error } = await supabase
                .from('orders')
                .update({ status: newStatus })
                .eq('id', orderId);

            if (error) throw error;
            fetchOrders();
        } catch (error) {
            console.error('Error updating order:', error);
            alert(t('kds.errorStatus'));
        }
    };

    const getShortId = (id) => {
        if (!id) return "????";
        const str = String(id);
        return str.length > 8 ? str.slice(0, 8) : str;
    };

    const getOrderTitle = (order) => {
        const shortId = getShortId(order.id);
        const tableNumber = order.tables?.number || "?";
        return `${t('kds.orderNumber')} ${shortId} | ${t('kds.table')} ${tableNumber}`;
    };

    const handleMarkAll = () => {
        const allActive = [...orders.yangi, ...orders.tayyorlanmoqda];
        if (allActive.length === 0) return alert(t('kds.noActiveOrders'));
        if (window.confirm(t('kds.confirmMarkAll', { count: allActive.length }))) {
            allActive.forEach(order => updateOrderStatus(order.id, 'ready'));
            playSound();
            showNotification(`Barcha buyurtmalar tayyor deb belgilandi! (${allActive.length} ta)`, 'all');
        }
    };

    const renderOrderCard = (order, status) => {
        if (!order?.id) return null;

        return (
            <div key={order.id} className="kds-card">
                <div className="card-header">
                    <span className="order-number">{getOrderTitle(order)}</span>
                    <span className="order-time">
                        <FaClock style={{ marginRight: '5px' }} />
                        {new Date(order.created_at).toLocaleTimeString()}
                    </span>
                </div>

                <div className="card-items">
                    {order.order_items && order.order_items.length > 0 ? (
                        order.order_items.map((item, idx) => (
                            <div key={idx} className="order-item">
                                <span className="item-qty">{item.quantity}×</span>
                                <span className="item-name">
                                    {item.menu_items?.name || t('kds.unknownDish')}
                                </span>
                                <span className="item-price">
                                    {(item.menu_items?.price || 0).toLocaleString()} {t('kds.sum')}
                                </span>
                            </div>
                        ))
                    ) : (
                        <p style={{ color: '#888', fontStyle: 'italic' }}>{t('kds.noItems')}</p>
                    )}
                </div>

                <div className="card-footer">
                    {status === 'yangi' && (
                        <button
                            className="status-btn start-btn"
                            onClick={() => updateOrderStatus(order.id, 'preparing')}
                        >
                            <FaFire style={{ marginRight: '5px' }} /> {t('kds.startCooking')}
                        </button>
                    )}

                    {status === 'tayyorlanmoqda' && (
                        <button
                            className="status-btn ready-btn"
                            onClick={() => updateOrderStatus(order.id, 'ready')}
                        >
                            <FaCheck style={{ marginRight: '5px' }} /> {t('kds.ready')}
                        </button>
                    )}

                    {status === 'tayyor' && (
                        <button
                            className="status-btn complete-btn"
                            onClick={() => updateOrderStatus(order.id, 'completed')}
                        >
                            <FaUtensils style={{ marginRight: '5px' }} /> {t('kds.completed')}
                        </button>
                    )}
                </div>
            </div>
        );
    };

    useEffect(() => {
        requestNotificationPermission();
    }, []);

    if (loading) {
        return (
            <div className="kds-loading">
                <div className="spinner"></div>
                <p>{t('kds.loading')}</p>
            </div>
        );
    }

    return (
        <div className="kds-container">
            <div className="kds-header">
                <h1>{t('kds.title')}</h1>
                <div className="header-buttons">
                    <div className="notifications-belll" onClick={() => setShowNotifications(!showNotifications)}>
                        <FaBell className="bell-icon" />
                        {notifications.filter(n => !n.read).length > 0 && (
                            <span className="badge">{notifications.filter(n => !n.read).length}</span>
                        )}
                    </div>
                    <button className="mark-all-btn" onClick={handleMarkAll}>
                        {t('kds.markAllReady')}
                    </button>
                </div>
            </div>

            {showNotifications && (
                <div className="notifications-panel">
                    <div className="notifications-header">
                        <h3>Bildirishnomalar</h3>
                        <button onClick={() => setShowNotifications(false)}>✕</button>
                    </div>
                    <div className="notifications-list">
                        {notifications.length === 0 ? (
                            <p className="no-notifications">Bildirishnomalar yo'q</p>
                        ) : (
                            notifications.map(notif => (
                                <div 
                                    key={notif.id} 
                                    className={`notification-item ${notif.read ? 'read' : 'unread'}`}
                                    onClick={() => markNotificationRead(notif.id)}
                                >
                                    <div className="notification-icon">🔔</div>
                                    <div className="notification-content">
                                        <p>{notif.message}</p>
                                        <small>{new Date(notif.timestamp).toLocaleTimeString()}</small>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}

            <div className="kds-tabs">
                <button className={`tabb ${activeTab === 'yangi' ? 'active' : ''}`} onClick={() => setActiveTab('yangi')}>
                    {t('kds.new')} ({orders.yangi.length})
                </button>
                <button className={`tabb ${activeTab === 'tayyorlanmoqda' ? 'active' : ''}`} onClick={() => setActiveTab('tayyorlanmoqda')}>
                    {t('kds.cooking')} ({orders.tayyorlanmoqda.length})
                </button>
                <button className={`tabb ${activeTab === 'tayyor' ? 'active' : ''}`} onClick={() => setActiveTab('tayyor')}>
                    {t('kds.ready')} ({orders.tayyor.length})
                </button>
            </div>

            <div className="kds-content">
                {activeTab === 'yangi' && (
                    <div className="orders-grid">
                        {orders.yangi.length === 0 ? (
                            <div className="empty-state">{t('kds.noNewOrders')}</div>
                        ) : (
                            orders.yangi.map(order => renderOrderCard(order, 'yangi'))
                        )}
                    </div>
                )}

                {activeTab === 'tayyorlanmoqda' && (
                    <div className="orders-grid">
                        {orders.tayyorlanmoqda.length === 0 ? (
                            <div className="empty-state">{t('kds.noCookingOrders')}</div>
                        ) : (
                            orders.tayyorlanmoqda.map(order => renderOrderCard(order, 'tayyorlanmoqda'))
                        )}
                    </div>
                )}

                {activeTab === 'tayyor' && (
                    <div className="orders-grid">
                        {orders.tayyor.length === 0 ? (
                            <div className="empty-state">{t('kds.noReadyOrders')}</div>
                        ) : (
                            orders.tayyor.map(order => renderOrderCard(order, 'tayyor'))
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default KDS;