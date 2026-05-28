// src/components/EmployeeRegister/EmployeeRegister.jsx
import React, { useState, useEffect } from "react";
import { supabase } from "../../base/supabaseClient";
import { useNavigate, useSearchParams } from "react-router-dom";
import "./EmployeeRegister.css";

const EmployeeRegister = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [restaurantInfo, setRestaurantInfo] = useState(null);
    const [formData, setFormData] = useState({
        email: "",
        password: "",
        confirmPassword: "",
        full_name: "",
        role: "waiter"
    });

    // Получаем токен приглашения из URL
    const inviteToken = searchParams.get("token");

    useEffect(() => {
        if (inviteToken) {
            verifyInviteToken();
        }
    }, [inviteToken]);

    const verifyInviteToken = async () => {
        try {
            const { data, error } = await supabase
                .from("invitations")
                .select("*, restaurants!inner(name)")
                .eq("token", inviteToken)
                .eq("status", "pending")
                .single();

            if (error || !data) {
                setError("Приглашение недействительно или уже использовано");
                return;
            }

            // Проверяем не истекло ли приглашение
            if (new Date(data.expires_at) < new Date()) {
                setError("Срок действия приглашения истек");
                return;
            }

            setRestaurantInfo({
                id: data.restaurant_id,
                name: data.restaurants.name,
                role: data.role,
                email: data.email
            });

            // Предзаполняем email
            setFormData(prev => ({
                ...prev,
                email: data.email,
                role: data.role
            }));
        } catch (error) {
            console.error("Error verifying invite:", error);
            setError("Ошибка проверки приглашения");
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        // Валидация
        if (!formData.email || !formData.password || !formData.full_name) {
            setError("Заполните все обязательные поля");
            setLoading(false);
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Пароли не совпадают");
            setLoading(false);
            return;
        }

        if (formData.password.length < 6) {
            setError("Пароль должен содержать минимум 6 символов");
            setLoading(false);
            return;
        }

        try {
            // 1. Регистрируем пользователя в Supabase Auth
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    data: {
                        full_name: formData.full_name,
                        role: formData.role
                    }
                }
            });

            if (authError) throw authError;

            // 2. Создаем профиль сотрудника
            const { error: profileError } = await supabase
                .from("profiles")
                .insert([
                    {
                        id: authData.user.id,
                        email: formData.email,
                        full_name: formData.full_name,
                        role: formData.role,
                        restaurant_id: restaurantInfo.id
                    }
                ]);

            if (profileError) throw profileError;

            // 3. Обновляем статус приглашения
            if (inviteToken) {
                await supabase
                    .from("invitations")
                    .update({ status: "accepted", accepted_at: new Date().toISOString() })
                    .eq("token", inviteToken);
            }

            setSuccess(true);
            setTimeout(() => {
                navigate("/employee-login");
            }, 3000);
        } catch (error) {
            console.error("Registration error:", error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (!inviteToken) {
        return (
            <div className="employee-register">
                <div className="register-container">
                    <div className="error-card">
                        <div className="error-icon">🔗</div>
                        <h2>Недействительная ссылка</h2>
                        <p>Для регистрации сотрудника需要使用 действительную ссылку-приглашение от администратора.</p>
                        <button onClick={() => navigate("/")} className="back-btn">
                            Вернуться на главную
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (success) {
        return (
            <div className="employee-register">
                <div className="register-container">
                    <div className="success-card">
                        <div className="success-icon">✅</div>
                        <h2>Регистрация успешна!</h2>
                        <p>Добро пожаловать в команду {restaurantInfo?.name}</p>
                        <p>Вы будете перенаправлены на страницу входа...</p>
                        <button onClick={() => navigate("/employee-login")} className="login-redirect-btn">
                            Перейти к входу
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="employee-register">
            <div className="register-background">
                <div className="register-particles"></div>
            </div>

            <div className="register-container">
                <div className="register-card">
                    <div className="register-header">
                        <div className="logo">
                            <span className="logo-icon">👋</span>
                            <h1>Регистрация сотрудника</h1>
                        </div>
                        {restaurantInfo && (
                            <div className="restaurant-badge">
                                <span>🏪</span>
                                <span>{restaurantInfo.name}</span>
                            </div>
                        )}
                        <p className="subtitle">Заполните данные для создания учетной записи</p>
                    </div>

                    <form onSubmit={handleSubmit} className="register-form">
                        <div className="form-group">
                            <label>📧 Email *</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="ivan@restaurant.com"
                                required
                                readOnly={!!restaurantInfo?.email}
                                className={restaurantInfo?.email ? "readonly" : ""}
                            />
                        </div>

                        <div className="form-group">
                            <label>👤 ФИО *</label>
                            <input
                                type="text"
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleChange}
                                placeholder="Иванов Иван Иванович"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>🎭 Должность</label>
                            <select
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                disabled={!!restaurantInfo?.role}
                            >
                                <option value="waiter">🍽️ Официант</option>
                                <option value="kitchen">🍳 Повар</option>
                                <option value="manager">📊 Менеджер</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>🔒 Пароль *</label>
                            <input
                                type="password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Минимум 6 символов"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label>🔒 Подтвердите пароль *</label>
                            <input
                                type="password"
                                name="confirmPassword"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                placeholder="Повторите пароль"
                                required
                            />
                        </div>

                        {error && (
                            <div className="error-message">
                                <span>⚠️</span> {error}
                            </div>
                        )}

                        <button type="submit" disabled={loading} className="register-btn">
                            {loading ? (
                                <span className="loading-spinner"></span>
                            ) : (
                                "Зарегистрироваться"
                            )}
                        </button>
                    </form>

                    <div className="register-footer">
                        <p>Уже есть аккаунт? <button onClick={() => navigate("/employee-login")} className="login-link">Войти</button></p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EmployeeRegister;