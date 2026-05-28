import React, { useState } from "react";
import { supabase } from "../../base/supabaseClient";
import { useTranslation } from "react-i18next";
import "./Register.css";

const Register = ({ onSwitchToLogin }) => {
    const { t } = useTranslation();
    const [formData, setFormData] = useState({
        email: "",
        password: "",
        full_name: "",
        role: "waiter",
    });

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: "", text: "" });

        try {
            const { data: authData, error: authError } = await supabase.auth.signUp({
                email: formData.email,
                password: formData.password,
                options: {
                    data: { full_name: formData.full_name },
                },
            });

            if (authError) throw authError;

            const { error: profileError } = await supabase
                .from("profiles")
                .insert([
                    {
                        id: authData.user.id,
                        full_name: formData.full_name,
                        role: formData.role,
                    },
                ]);

            if (profileError) throw profileError;

            setMessage({
                type: "success",
                text: t('register.successMessage'),
            });

            setFormData({
                email: "",
                password: "",
                full_name: "",
                role: "waiter",
            });
        } catch (error) {
            setMessage({
                type: "error",
                text: error.message || t('register.errorMessage'),
            });
        } finally {
            setLoading(false);
        }
    };

    const getRoleName = (role) => {
        switch(role) {
            case "waiter": return t('register.waiter');
            case "kitchen": return t('register.kitchen');
            case "manager": return t('register.manager');
            case "admin": return t('register.admin');
            default: return role;
        }
    };

    return (
        <div className="register-page">
            <div className="register-card">
                <h2>{t('register.title')}</h2>
                <p>{t('register.subtitle')}</p>

                <form onSubmit={handleRegister}>
                    <input
                        type="text"
                        name="full_name"
                        placeholder={t('register.fullName')}
                        value={formData.full_name}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="email"
                        name="email"
                        placeholder={t('register.email')}
                        value={formData.email}
                        onChange={handleChange}
                        required
                    />

                    <input
                        type="password"
                        name="password"
                        placeholder={t('register.password')}
                        value={formData.password}
                        onChange={handleChange}
                        required
                    />

                    <select name="role" value={formData.role} onChange={handleChange} required>
                        <option value="waiter">{t('register.waiter')}</option>
                        <option value="kitchen">{t('register.kitchen')}</option>
                        <option value="manager">{t('register.manager')}</option>
                        <option value="admin">{t('register.admin')}</option>
                    </select>

                    <button type="submit" disabled={loading}>
                        {loading ? t('register.registering') : t('register.registerButton')}
                    </button>
                </form>

                {message.text && (
                    <p className={message.type === "success" ? "success-msg" : "error-msg"}>
                        {message.text}
                    </p>
                )}

                <p className="switch-link">
                    {t('register.haveAccount')}{" "}
                    <span
                        onClick={onSwitchToLogin}
                        style={{ color: "#A8894F", cursor: "pointer", fontWeight: "500" }}
                    >
                        {t('register.login')}
                    </span>
                </p>
            </div>
        </div>
    );
};

export default Register;