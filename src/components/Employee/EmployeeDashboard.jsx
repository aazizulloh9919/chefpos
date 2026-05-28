import React, { useState, useEffect } from 'react';
import { supabase } from '../../base/supabaseClient';
import './EmployeeDashboard.css';

const EmployeeDashboard = ({ userRole, restaurantName }) => {
  const [stats, setStats] = useState({
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    activeTables: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Здесь загрузка статистики из базы
      setStats({
        totalOrders: 0,
        pendingOrders: 0,
        completedOrders: 0,
        activeTables: 0
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  return (
    <div className="employee-dashboard">
      <div className="welcome-card">
        <h1>Добро пожаловать!</h1>
        <p>{restaurantName}</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-info">
            <span className="stat-value">{stats.totalOrders}</span>
            <span className="stat-label">Всего заказов</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">⏳</div>
          <div className="stat-info">
            <span className="stat-value">{stats.pendingOrders}</span>
            <span className="stat-label">В обработке</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-info">
            <span className="stat-value">{stats.completedOrders}</span>
            <span className="stat-label">Выполнено</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🪑</div>
          <div className="stat-info">
            <span className="stat-value">{stats.activeTables}</span>
            <span className="stat-label">Активных столов</span>
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <h3>Быстрые действия</h3>
        <div className="actions-grid">
          {userRole === "waiter" && (
            <>
              <button className="action-btn">Посмотреть столы</button>
              <button className="action-btn">Новый заказ</button>
            </>
          )}
          {userRole === "kitchen" && (
            <button className="action-btn">Просмотр заказов</button>
          )}
          {userRole === "manager" && (
            <>
              <button className="action-btn">Отчет за день</button>
              <button className="action-btn">Сотрудники</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;