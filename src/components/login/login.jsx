import React, { useState } from "react";
import { supabase } from "../../base/supabaseClient";
import "./Login.css";

const Login = ({ onSwitchToRegister }) => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage({
      type: "",
      text: "",
    });

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: formData.email,
          password: formData.password,
        });

      if (error) throw error;

      // ВАЖНО
      localStorage.setItem(
        "isLoggedIn",
        "true"
      );

      setMessage({
        type: "success",
        text: "Вход выполнен успешно!",
      });

      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.message ===
          "Invalid login credentials"
            ? "Неверный email или пароль"
            : error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <h2>Вход в систему</h2>
        <p>Введите данные для входа</p>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            name="email"
            placeholder="Email адрес"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <input
            type="password"
            name="password"
            placeholder="Пароль"
            value={formData.password}
            onChange={handleChange}
            required
          />

          <button
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Входим..."
              : "Войти"}
          </button>
        </form>

        {message.text && (
          <p
            className={
              message.type === "success"
                ? "success-msg"
                : "error-msg"
            }
          >
            {message.text}
          </p>
        )}

        <p className="switch-link">
          Нет аккаунта?{" "}
          <span
            onClick={onSwitchToRegister}
            style={{
              cursor: "pointer",
              color: "#0ea5e9",
            }}
          >
            Зарегистрироваться
          </span>
        </p>
      </div>
    </div>
  );
};

export default Login;