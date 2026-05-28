// src/components/CodeLogin/CodeLogin.jsx - вход по паролю
import React, { useState } from 'react';
import { supabase } from '../../base/supabaseClient';
import './CodeLogin.css';

const CodeLogin = ({ onLoginSuccess, onBack, onFirstLogin }) => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const { data, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (authError) throw authError;

            // Получаем профиль
            const { data: profile, error: profileError } = await supabase
                .from('profiles')
                .select('*, restaurants!inner(name, id)')
                .eq('id', data.user.id)
                .single();

            if (profileError) throw profileError;

            // Проверяем, установлен ли пароль
            if (!profile.has_set_password) {
                onFirstLogin(profile);
                return;
            }

            onLoginSuccess({
                user: data.user,
                profile: profile,
                role: profile.role,
                restaurantId: profile.restaurant_id,
                restaurantName: profile.restaurants.name
            });

        } catch (error) {
            console.error("Login error:", error);
            setError("Неверный email или пароль");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="code-login">
            <div className="login-container">
                <div className="login-card">
                    <div className="logo-icon">🍽️</div>
                    <h1>Вход в систему</h1>
                    <p className="subtitle">Введите email и пароль</p>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Пароль"
                                required
                            />
                        </div>

                        {error && <div className="error-message">{error}</div>}

                        <button type="submit" disabled={loading} className="login-btn">
                            {loading ? "Вход..." : "Войти"}
                        </button>
                    </form>

                    <button onClick={onBack} className="back-link">
                        ← Назад
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CodeLogin;