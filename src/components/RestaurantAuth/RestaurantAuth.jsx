import React, { useState } from "react";
import "./RestaurantAuth.css";

const RestaurantAuth = ({ onAuth, error, onSwitchToCodeLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setLocalError("");

    if (isLogin) {
      if (!email || !password) {
        setLocalError("Заполните все поля");
        setLoading(false);
        return;
      }
      const result = await onAuth(email, password, null, true);
      if (!result.success) {
        setLocalError(result.error);
      }
    } else {
      if (!email || !password || !restaurantName) {
        setLocalError("Заполните все поля");
        setLoading(false);
        return;
      }
      const result = await onAuth(email, password, { restaurantName }, false);
      if (!result.success) {
        setLocalError(result.error);
      }
    }
    setLoading(false);
  };

  return (
    <div className="restaurant-auth">
      <div className="auth-container">
        <div className="auth-header">
          <div className="logo">
            <span className="logo-icon">🍽️</span>
            <h1>RestoManager</h1>
          </div>
          <p className="subtitle">
            {isLogin ? "Войдите в систему управления рестораном" : "Зарегистрируйте свой ресторан"}
          </p>
        </div>

        <div className="auth-tabs">
          <button className={`tab ${isLogin ? "active" : ""}`} onClick={() => setIsLogin(true)}>
            Вход
          </button>
          <button className={`tab ${!isLogin ? "active" : ""}`} onClick={() => setIsLogin(false)}>
            Регистрация
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@restaurant.com"
              required
            />
          </div>

          <div className="form-group">
            <label>Пароль</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 6 символов"
              required
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label>Название ресторана</label>
              <input
                type="text"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                placeholder="Например: Уютное кафе"
                required
              />
            </div>
          )}

          {(localError || error) && <div className="error-message">{localError || error}</div>}

          <button type="submit" disabled={loading} className="submit-btn">
            {loading ? "Загрузка..." : isLogin ? "Войти" : "Зарегистрироваться"}
          </button>
        </form>

        <div className="auth-footer">
          <button
            type="button"
            onClick={onSwitchToCodeLogin}
            className="employee-login-btn"
          >
            🔑 Вход для сотрудников по коду
          </button>
        </div>

        <div className="auth-info">
          <p>🔐 Ваши данные защищены</p>
          <p>💼 Управляйте рестораном из любой точки</p>
        </div>
      </div>
    </div>
  );
};

export default RestaurantAuth;