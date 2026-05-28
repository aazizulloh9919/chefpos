// src/components/FirstLoginSetup/FirstLoginSetup.jsx
import React, { useState } from 'react';
import { supabase } from '../../base/supabaseClient';
import './FirstLoginSetup.css';

const FirstLoginSetup = ({ onSuccess, onBack }) => {
    const [code, setCode] = useState(["", "", "", "", "", ""]);
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [step, setStep] = useState(1);
    const [profileData, setProfileData] = useState(null);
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

    const verifyCode = async () => {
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
                .eq('temp_code', accessCode)
                .eq('has_set_password', false)
                .single();

            if (profileError || !profile) {
                setError("Неверный или просроченный код доступа");
                setLoading(false);
                return;
            }

            if (new Date(profile.temp_code_expires) < new Date()) {
                setError("Срок действия кода истек. Обратитесь к администратору");
                setLoading(false);
                return;
            }

            setProfileData(profile);
            setStep(2);
        } catch (error) {
            console.error("Verification error:", error);
            setError("Ошибка проверки кода");
        } finally {
            setLoading(false);
        }
    };

    const setNewPassword = async () => {
        if (!password || password.length < 6) {
            setError("Пароль должен содержать минимум 6 символов");
            return;
        }

        if (password !== confirmPassword) {
            setError("Пароли не совпадают");
            return;
        }

        setLoading(true);
        setError("");

        try {
            // Обновляем пароль пользователя в Auth
            const { error: updateError } = await supabase.auth.updateUser({
                password: password
            });

            if (updateError) throw updateError;

            // Обновляем профиль: убираем временный код, отмечаем что пароль установлен
            const { error: profileError } = await supabase
                .from('profiles')
                .update({ 
                    temp_code: null,
                    temp_code_expires: null,
                    has_set_password: true
                })
                .eq('id', profileData.id);

            if (profileError) throw profileError;

            // Автоматически входим
            const { error: signInError } = await supabase.auth.signInWithPassword({
                email: profileData.email,
                password: password
            });

            if (signInError) throw signInError;

            onSuccess(profileData);
        } catch (error) {
            console.error("Password setup error:", error);
            setError(error.message);
        } finally {
            setLoading(false);
        }
    };

    if (step === 2) {
        return (
            <div className="first-login-setup">
                <div className="setup-container">
                    <div className="setup-card">
                        <div className="setup-header">
                            <div className="logo-icon">🔐</div>
                            <h1>Создание пароля</h1>
                            <p className="subtitle">Придумайте пароль для входа в приложение</p>
                        </div>

                        <div className="user-info">
                            <span className="user-avatar">{profileData?.full_name?.charAt(0) || '👤'}</span>
                            <div>
                                <div className="user-name">{profileData?.full_name}</div>
                                <div className="user-role">{profileData?.role === 'waiter' ? 'Официант' : profileData?.role === 'kitchen' ? 'Повар' : 'Менеджер'}</div>
                            </div>
                        </div>

                        <div className="form-group">
                            <label>🔒 Новый пароль</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Минимум 6 символов"
                            />
                        </div>

                        <div className="form-group">
                            <label>🔒 Подтвердите пароль</label>
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Повторите пароль"
                            />
                        </div>

                        {error && <div className="error-message">{error}</div>}

                        <button onClick={setNewPassword} disabled={loading} className="setup-btn">
                            {loading ? "Создание..." : "Создать пароль и войти"}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="first-login-setup">
            <div className="setup-background"></div>
            <div className="setup-container">
                <div className="setup-card">
                    <div className="setup-header">
                        <div className="logo-icon">🔑</div>
                        <h1>Первый вход</h1>
                        <p className="subtitle">Введите код доступа, полученный от администратора</p>
                    </div>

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
                                className={`code-input ${error ? "error" : ""}`}
                                inputMode="numeric"
                            />
                        ))}
                    </div>

                    {error && <div className="error-message">{error}</div>}

                    <button onClick={verifyCode} disabled={loading} className="verify-btn">
                        {loading ? "Проверка..." : "Продолжить"}
                    </button>

                    <button onClick={onBack} className="back-link">
                        ← Назад
                    </button>

                    <div className="info-text">
                        <p>Код выдан администратором ресторана</p>
                        <p>Действует 24 часа</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default FirstLoginSetup;