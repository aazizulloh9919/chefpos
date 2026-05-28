// components/EmployeeLogin/EmployeeLogin.jsx
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import "./EmployeeLogin.css";

const EmployeeLogin = ({ onLoginSuccess, onBack }) => {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await onLoginSuccess(email, password);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="employee-login-container">
      <div className="employee-login-card">
        <div className="employee-login-header">
          <button onClick={onBack} className="back-btn">
            ← {t('app.back')}
          </button>
          <h2>{t('app.employeeLogin')}</h2>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit} className="employee-login-form">
          <div className="form-group">
            <label htmlFor="email">{t('app.email')}</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t('app.enterEmail')}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">{t('app.password')}</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('app.enterPassword')}
              required
            />
          </div>

          <button 
            type="submit" 
            className="login-btn"
            disabled={loading}
          >
            {loading ? t('app.loggingIn') : t('app.login')}
          </button>
        </form>

        <div className="login-options">
          <button onClick={onBack} className="link-btn">
            {t('app.backToMainAuth')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EmployeeLogin;