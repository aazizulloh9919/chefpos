// src/components/EmployeeCodeRegister/EmployeeCodeRegister.jsx
import React, { useState, useEffect } from "react";
import { supabase } from "../../base/supabaseClient";
import "./EmployeeCodeRegister.css";

const EmployeeCodeRegister = ({ onRegisterSuccess, onBackToLogin }) => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(false);
    const [inviteData, setInviteData] = useState(null);
    const [formData, setFormData] = useState({
        email: "",
        full_name: "",
        role: "waiter",
        access_code: "",
        confirm_code: ""
    });

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const token = params.get("token");
        
        if (token) {
            verifyInviteToken(token);
        } else {
            setError("Ссылка приглашения недействительна");
        }
    }, []);

    const verifyInviteToken = async (token) => {
        try {
            const { data, error } = await supabase
                .from("invitations")
                .select("*, restaurants!inner(name)")
                .eq("token", token)
                .eq("status", "pending")
                .single();

            if (error || !data) {
                setError("Приглашение недействительно или уже использовано");
                return;
            }

            if (new Date(data.expires_at) < new Date()) {
                setError("Срок действия приглашения истек");
                return;
            }

            setInviteData({
                id: data.id,
                restaurant_id: data.restaurant_id,
                restaurant_name: data.restaurants.name,
                role: data.role,
                email: data.email,
                full_name: data.full_name || ""
            });

            setFormData(prev => ({
                ...prev,
                email: data.email || "",
                role: data.role,
                full_name: data.full_name || ""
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

    const validateCode = (code) => {
        if (!code || code.length !== 6) {
            return "Код должен состоять из 6 цифр";
        }
        if (!/^\d+$/.test(code)) {
            return "Код должен содержать только цифры";
        }
        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        if (!formData.full_name.trim()) {
            setError("Введите ваше ФИО");
            setLoading(false);
            return;
        }

        const codeError = validateCode(formData.access_code);
        if (codeError) {
            setError(codeError);
            setLoading(false);
            return;
        }

        if (formData.access_code !== formData.confirm_code) {
            setError("Коды доступа не совпадают");
            setLoading(false);
            return;
        }

        try {
            // Проверяем, не занят ли код
            const { data: existingCode } = await supabase
                .from("profiles")
                .select("id")
                .eq("access_code", formData.access_code)
                .single();

            if (existingCode) {
                setError("Этот код уже используется. Придумайте другой");
                setLoading(false);
                return;
            }

            // Создаем пользователя с временным паролем
            const tempPassword = Math.random().toString(36).substring(2, 10);
            
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: tempPassword,
                options: {
                    data: {
                        full_name: formData.full_name,
                        role: formData.role
                    }
                }
            });

            if (authError) throw authError;

            // Создаем профиль с кодом доступа
            const { error: profileError } = await supabase
                .from("profiles")
                .insert([
                    {
                        id: authData.user.id,
                        email: formData.email,
                        full_name: formData.full_name,
                        role: formData.role,
                        restaurant_id: inviteData.restaurant_id,
                        access_code: formData.access_code
                    }
                ]);

            if (profileError) throw profileError;

            // Обновляем статус приглашения
            const params = new URLSearchParams(window.location.search);
            const token = params.get("token");
            
            await supabase
                .from("invitations")
                .update({ 
                    status: "accepted", 
                    accepted_at: new Date().toISOString() 
                })
                .eq("token", token);

            setSuccess(true);
            
            setTimeout(() => {
                if (onRegisterSuccess) {
                    onRegisterSuccess();
                }
            }, 3000);
            
        } catch (error) {
            console.error("Registration error:", error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (error && !inviteData) {
        return (
            <div className="employee-register">
                <div className="register-container">
                    <div className="error-card">
                        <div className="error-icon">🔗</div>
                        <h2>Недействительная ссылка</h2>
                        <p>{error}</p>
                        <button onClick={onBackToLogin} className="back-btn">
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
                        <p>Добро пожаловать в команду {inviteData?.restaurant_name}</p>
                        <p>Ваш код доступа: <strong>{formData.access_code}</strong></p>
                        <p>Сохраните этот код для входа в приложение</p>
                        <button onClick={onBackToLogin} className="login-redirect-btn">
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
                        {inviteData && (
                            <div className="restaurant-badge">
                                <span>🏪</span>
                                <span>{inviteData.restaurant_name}</span>
                            </div>
                        )}
                        <p className="subtitle">Придумайте код доступа для входа</p>
                    </div>

                    <form onSubmit={handleSubmit} className="register-form">
                        <div className="form-group">
                            <label>📧 Email</label>
                            <input
                                type="email"
                                name="email"
                                value={formData.email}
                                readOnly
                                className="readonly-input"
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
                            <select name="role" value={formData.role} disabled className="readonly-input">
                                <option value="waiter">🍽️ Официант</option>
                                <option value="kitchen">🍳 Повар</option>
                                <option value="manager">📊 Менеджер</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label>🔑 Код доступа (6 цифр) *</label>
                            <input
                                type="password"
                                name="access_code"
                                value={formData.access_code}
                                onChange={handleChange}
                                placeholder="Введите 6 цифр"
                                maxLength="6"
                                pattern="[0-9]{6}"
                                required
                            />
                            <small>Придумайте 6-значный код, который будете использовать для входа</small>
                        </div>

                        <div className="form-group">
                            <label>🔑 Подтвердите код доступа *</label>
                            <input
                                type="password"
                                name="confirm_code"
                                value={formData.confirm_code}
                                onChange={handleChange}
                                placeholder="Повторите 6 цифр"
                                maxLength="6"
                                pattern="[0-9]{6}"
                                required
                            />
                        </div>

                        {error && (
                            <div className="error-message">
                                <span>⚠️</span> {error}
                            </div>
                        )}

                        <button type="submit" disabled={loading} className="register-btn">
                            {loading ? <span className="loading-spinner"></span> : "Зарегистрироваться"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EmployeeCodeRegister;