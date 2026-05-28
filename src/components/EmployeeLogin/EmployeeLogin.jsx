import React, { useState } from "react";
import { supabase } from "../../base/supabaseClient";
import "./EmployeeLogin.css";

const EmployeeLogin = ({ onSuccess, onBack }) => {
  const [code, setCode] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRefs = [];

  const handleChange = (index, value) => {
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
    console.log("Введенный код:", accessCode);
    
    if (accessCode.length !== 6) {
      setError("Введите 6 цифр");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Запрос к таблице employees
      const { data, error: fetchError } = await supabase
        .from('employees')
        .select('*')
        .eq('access_code', accessCode)
        .maybeSingle();

      console.log("Результат запроса:", data);

      if (fetchError) {
        console.error("Ошибка запроса:", fetchError);
        setError("Ошибка подключения");
        setLoading(false);
        return;
      }

      if (!data) {
        setError("Неверный код доступа");
        setLoading(false);
        return;
      }

      // Получаем название ресторана
      const { data: restaurantData } = await supabase
        .from('restaurants')
        .select('name')
        .eq('id', data.restaurant_id)
        .single();

      onSuccess({
        id: data.id,
        role: data.role,
        restaurant_id: data.restaurant_id,
        full_name: data.full_name,
        email: data.email,
        restaurant_name: restaurantData?.name || "Ресторан"
      });

    } catch (err) {
      console.error("Ошибка:", err);
      setError("Ошибка входа");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="employee-login-container">
      <div className="employee-login-card">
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
              onChange={(e) => handleChange(index, e.target.value)}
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

        <button onClick={onBack} className="back-btn">← Назад</button>
      </div>
    </div>
  );
};

export default EmployeeLogin;