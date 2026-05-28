import { useState, useEffect } from 'react';
import { supabase } from '../base/supabaseClient';

export const useNotifications = (userRole) => {
    const [permission, setPermission] = useState('default');
    const [lastNotification, setLastNotification] = useState(null);

    useEffect(() => {
        // Запрос разрешения на уведомления
        if ('Notification' in window) {
            setPermission(Notification.permission);
        }

        // Подписка на новые заказы
        if (userRole === 'kitchen' || userRole === 'manager') {
            const subscription = supabase
                .channel('order-notifications')
                .on('postgres_changes',
                    { event: 'INSERT', schema: 'public', table: 'orders' },
                    (payload) => {
                        sendOrderNotification(payload.new);
                    }
                )
                .subscribe();

            return () => subscription.unsubscribe();
        }
    }, [userRole]);

    const requestPermission = async () => {
        if ('Notification' in window) {
            const perm = await Notification.requestPermission();
            setPermission(perm);
            return perm === 'granted';
        }
        return false;
    };

    const sendOrderNotification = async (order) => {
        if (permission !== 'granted') return;

        // Получаем информацию о столе
        const { data: table } = await supabase
            .from('tables')
            .select('number')
            .eq('id', order.table_id)
            .single();

        const notification = new Notification('🆕 Новый заказ!', {
            body: `Стол ${table?.number || '?'} | Сумма: ${order.total_amount?.toLocaleString()} so'm`,
            icon: '/logo.png',
            tag: `order-${order.id}`,
            vibrate: [200, 100, 200],
            badge: '/badge.png'
        });

        notification.onclick = () => {
            window.focus();
            // Перенаправление на KDS
            window.location.hash = '#kitchen';
        };

        setLastNotification(order);

        // Воспроизводим звук
        const audio = new Audio('/notification.mp3');
        audio.play().catch(e => console.log('Audio play failed:', e));
    };

    const sendStatusNotification = (orderId, status, tableNumber) => {
        if (permission !== 'granted') return;

        const statusText = {
            'preparing': '🔪 Начали готовить',
            'ready': '✅ Готово!',
            'completed': '📦 Завершён'
        };

        new Notification(statusText[status] || 'Статус заказа обновлён', {
            body: `Заказ стола ${tableNumber} | Статус: ${statusText[status]}`,
            icon: '/logo.png',
            tag: `order-${orderId}`
        });
    };

    return {
        permission,
        requestPermission,
        sendOrderNotification,
        sendStatusNotification,
        lastNotification
    };
};