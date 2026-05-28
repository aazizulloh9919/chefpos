// src/components/Orders/Orders.jsx
import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../base/supabaseClient';
import './Orders.css';

const Orders = ({ restaurantId, userRole }) => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [notifications, setNotifications] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const audioRef = useRef(null);
    const hasPlayedForCurrentOrders = useRef(new Set());
    const intervalRef = useRef(null);

    useEffect(() => {
        // Создаем аудио элемент только если он еще не создан
        if (!audioRef.current) {
            audioRef.current = new Audio('/sounds/notification.mp3');
            audioRef.current.load();
        }
        
        if (restaurantId) {
            fetchOrders();
            intervalRef.current = setInterval(fetchOrders, 5000);
            return () => {
                if (intervalRef.current) clearInterval(intervalRef.current);
            };
        }
    }, [restaurantId]);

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
            const { data, error } = await supabase
                .from('orders')
                .select('*, tables!inner(number), order_items(*, menu_items(*))')
                .eq('restaurant_id', restaurantId)
                .order('created_at', { ascending: false });

            if (error) throw error;
            
            if (!data) {
                setOrders([]);
                setLoading(false);
                return;
            }
            
            // Проверяем новые заказы (только для поваров)
            if (userRole === 'kitchen') {
                const newOrders = data.filter(o => 
                    !orders.find(old => old.id === o.id) && 
                    !hasPlayedForCurrentOrders.current.has(`new_${o.id}`)
                );
                
                if (newOrders.length > 0) {
                    newOrders.forEach(order => {
                        const key = `new_${order.id}`;
                        if (!hasPlayedForCurrentOrders.current.has(key)) {
                            hasPlayedForCurrentOrders.current.add(key);
                            playSound();
                            vibrate();
                            showNotification(`🆕 Новый заказ для стола ${order.tables?.number}!`, order, 'new');
                        }
                    });
                }
            }
            
            // Проверяем готовые заказы (для официантов и менеджеров)
            if (userRole !== 'kitchen') {
                const completedOrders = data.filter(o => 
                    o.status === 'completed' && 
                    !hasPlayedForCurrentOrders.current.has(`completed_${o.id}`)
                );
                
                if (completedOrders.length > 0) {
                    completedOrders.forEach(order => {
                        const key = `completed_${order.id}`;
                        if (!hasPlayedForCurrentOrders.current.has(key)) {
                            hasPlayedForCurrentOrders.current.add(key);
                            playSound();
                            vibrate();
                            showNotification(`✅ Заказ для стола ${order.tables?.number} готов!`, order, 'completed');
                        }
                    });
                }
            }
            
            setOrders(data);
        } catch (error) {
            console.error('Ошибка загрузки заказов:', error);
        } finally {
            setLoading(false);
        }
    };

    const updateOrderStatus = async (orderId, status) => {
        const { error } = await supabase
            .from('orders')
            .update({ status: status })
            .eq('id', orderId);
        
        if (!error) {
            fetchOrders();
        }
    };

    const showNotification = (message, order, type = 'default') => {
        const newNotification = {
            id: Date.now(),
            message,
            order,
            type,
            read: false,
            timestamp: new Date()
        };
        setNotifications(prev => [newNotification, ...prev]);
        
        // Браузерное уведомление
        if (Notification.permission === 'granted') {
            new Notification('RestoManager', {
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
                <span class="toast-icon">${type === 'new' ? '🆕' : '✅'}</span>
                <div>
                    <strong>${type === 'new' ? 'Новый заказ!' : 'Заказ готов!'}</strong>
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

    const getStatusText = (status) => {
        switch(status) {
            case 'pending': return 'В ожидании';
            case 'active': return 'Готовится';
            case 'completed': return 'Готово';
            case 'served': return 'Подано';
            default: return status;
        }
    };

    const getStatusColor = (status) => {
        switch(status) {
            case 'pending': return '#f39c12';
            case 'active': return '#3498db';
            case 'completed': return '#2ecc71';
            case 'served': return '#95a5a6';
            default: return '#666';
        }
    };

    useEffect(() => {
        requestNotificationPermission();
    }, []);

    if (loading) return <div className="orders-loading">Загрузка заказов...</div>;

    return (
        <div className="orders-page">
            <div className="notifications-bell" onClick={() => setShowNotifications(!showNotifications)}>
                <span className="bell-icon">🔔</span>
                {notifications.filter(n => !n.read).length > 0 && (
                    <span className="badge">{notifications.filter(n => !n.read).length}</span>
                )}
            </div>

            {showNotifications && (
                <div className="notifications-panel">
                    <div className="notifications-header">
                        <h3>Уведомления</h3>
                        <button onClick={() => setShowNotifications(false)}>✕</button>
                    </div>
                    <div className="notifications-list">
                        {notifications.length === 0 ? (
                            <p className="no-notifications">Нет уведомлений</p>
                        ) : (
                            notifications.map(notif => (
                                <div 
                                    key={notif.id} 
                                    className={`notification-item ${notif.read ? 'read' : 'unread'} ${notif.type}`}
                                    onClick={() => markNotificationRead(notif.id)}
                                >
                                    <div className="notification-icon">{notif.type === 'new' ? '🆕' : '✅'}</div>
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

            <h1 className="orders-title">Заказы</h1>

            <div className="orders-stats">
                <div className="stat-card">
                    <span className="stat-value">{orders.filter(o => o.status === 'pending').length}</span>
                    <span className="stat-label">В ожидании</span>
                </div>
                <div className="stat-card">
                    <span className="stat-value">{orders.filter(o => o.status === 'active').length}</span>
                    <span className="stat-label">Готовится</span>
                </div>
                <div className="stat-card">
                    <span className="stat-value">{orders.filter(o => o.status === 'completed').length}</span>
                    <span className="stat-label">Готово</span>
                </div>
                <div className="stat-card">
                    <span className="stat-value">{orders.filter(o => o.status === 'served').length}</span>
                    <span className="stat-label">Подано</span>
                </div>
            </div>

            <div className="orders-list">
                {orders.length === 0 ? (
                    <div className="empty-orders">
                        <div className="empty-icon">📭</div>
                        <p>Нет заказов</p>
                    </div>
                ) : (
                    orders.map(order => (
                        <div key={order.id} className={`order-card ${order.status}`}>
                            <div className="order-header">
                                <div className="order-info">
                                    <span className="order-table">Стол {order.tables?.number}</span>
                                    <span className="order-time">
                                        {new Date(order.created_at).toLocaleTimeString()}
                                    </span>
                                </div>
                                <span 
                                    className="order-status" 
                                    style={{ background: getStatusColor(order.status) }}
                                >
                                    {getStatusText(order.status)}
                                </span>
                            </div>

                            <div className="order-items">
                                {order.order_items?.map((item, idx) => (
                                    <div key={idx} className="order-item">
                                        <span className="item-quantity">{item.quantity}×</span>
                                        <span className="item-name">{item.menu_items?.name_ru}</span>
                                        <span className="item-price">{item.price?.toLocaleString()} сум</span>
                                    </div>
                                ))}
                            </div>

                            <div className="order-footer">
                                <div className="order-total">
                                    <strong>Итого:</strong> {order.total_amount?.toLocaleString()} сум
                                </div>
                                
                                {order.status === 'completed' && userRole !== 'kitchen' && (
                                    <button 
                                        className="serve-btn"
                                        onClick={() => updateOrderStatus(order.id, 'served')}
                                    >
                                        Подать
                                    </button>
                                )}

                                {order.status === 'pending' && userRole === 'kitchen' && (
                                    <button 
                                        className="cook-btn"
                                        onClick={() => updateOrderStatus(order.id, 'active')}
                                    >
                                        Начать готовить
                                    </button>
                                )}

                                {order.status === 'active' && userRole === 'kitchen' && (
                                    <button 
                                        className="complete-btn"
                                        onClick={() => updateOrderStatus(order.id, 'completed')}
                                    >
                                        Готово
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default Orders;