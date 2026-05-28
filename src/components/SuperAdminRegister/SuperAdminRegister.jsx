import React, { useState } from "react";
import { supabase } from "../../base/supabaseClient";

function Register({ onSwitchToLogin }) {
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    restaurantName: "",
    fullName: "",
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    const { restaurantName, fullName, email, password } = formData;

    if (!restaurantName || !fullName || !email || !password) {
      alert("Заполните все поля");
      return;
    }

    try {
      setLoading(true);

      // 1. Создаем пользователя
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
      });

      if (authError) throw authError;

      const userId = authData.user.id;

      // 2. Создаем ресторан
      const { data: restaurantData, error: restaurantError } = await supabase
        .from("restaurants")
        .insert([
          {
            name: restaurantName,
            owner_id: userId,
            email: email,
          },
        ])
        .select()
        .single();

      if (restaurantError) throw restaurantError;

      // 3. Создаем owner profile
      const { error: profileError } = await supabase
        .from("profiles")
        .insert([
          {
            id: userId,
            restaurant_id: restaurantData.id,
            email,
            full_name: fullName,
            role: "owner",
            company_name: restaurantName,
          },
        ]);

      if (profileError) throw profileError;

      // 4. Устанавливаем авторизацию в localStorage
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("userRole", "owner");

      alert("Аккаунт успешно создан! Сейчас вы будете перенаправлены...");

      // 5. Перезагружаем страницу для применения авторизации
      window.location.reload();

    } catch (error) {
      console.error(error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <h1>Создать аккаунт</h1>
        <p>Регистрация владельца ресторана</p>

        <form onSubmit={handleRegister}>
          <input
            type="text"
            name="restaurantName"
            placeholder="Название ресторана"
            value={formData.restaurantName}
            onChange={handleChange}
          />

          <input
            type="text"
            name="fullName"
            placeholder="Ваше имя"
            value={formData.fullName}
            onChange={handleChange}
          />

          <input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
          />

          <input
            type="password"
            name="password"
            placeholder="Пароль"
            value={formData.password}
            onChange={handleChange}
          />

          <button type="submit" disabled={loading}>
            {loading ? "Создание..." : "Создать аккаунт"}
          </button>
        </form>

        <p>
          Уже есть аккаунт?{" "}
          <span
            onClick={onSwitchToLogin}
            style={{ cursor: "pointer", color: "#0ea5e9" }}
          >
            Войти
          </span>
        </p>
      </div>
    </div>
  );
}

export default Register;