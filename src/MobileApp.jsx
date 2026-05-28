import React, { useState } from "react";
import { supabase } from "./base/supabaseClient";
import "./App.css";

function MobileApp() {
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userData, setUserData] = useState(null);
  const inputRefs = [];

  const handleCodeChange = (index, value) => {
    if (value.length > 1) return;
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError("");
    if (value && index < 5) {
      inputRefs[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !code[index] && index > 0) {
      inputRefs[index - 1]?.focus();
    }
  };

  const handleSubmit = async () => {
    const accessCode = code.join("");
    if (accessCode.length !== 6) {
      setError("Введите полный 6-значный код");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('access_code', accessCode)
        .single();

      if (profileError || !profile) {
        setError("Неверный код доступа");
        setLoading(false);
        return;
      }

      setUserData(profile);
      setIsAuthenticated(true);

    } catch (error) {
      setError("Ошибка входа");
    } finally {
      setLoading(false);
    }
  };

  if (isAuthenticated) {
    return (
      <div className="dashboard">
        <div className="welcome-card">
          <h1>Добро пожаловать, {userData?.full_name}!</h1>
          <p className="role">
            {userData?.role === "waiter" && "👨‍🍳 Официант"}
            {userData?.role === "kitchen" && "🍳 Повар"}
            {userData?.role === "manager" && "📊 Менеджер"}
          </p>
        </div>
        <button onClick={() => setIsAuthenticated(false)} className="logout-btn">
          Выйти
        </button>
      </div>
    );
  }

  return (
    <div className="code-login-container">
      <div className="code-login-card">
        <div className="logo">🍽️ RestoManager</div>
        <h2>Вход для сотрудников</h2>
        <p className="subtitle">Введите 6-значный код доступа</p>

        <div className="code-inputs">
          {code.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs[index] = el)}
              type="text"
              maxLength="1"
              value={digit}
              onChange={(e) => handleCodeChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              className="code-input"
              inputMode="numeric"
            />
          ))}
        </div>

        {error && <div className="error-message">{error}</div>}

        <button onClick={handleSubmit} disabled={loading} className="login-btn">
          {loading ? "Проверка..." : "Войти"}
        </button>

        <div className="info-text">
          <p>Код доступа выдан администратором</p>
        </div>
      </div>
    </div>
  );
}

export default MobileApp;