import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { MdLanguage, MdDarkMode, MdLightMode, MdNotifications, MdSave, MdCheckCircle } from "react-icons/md";
import { FaUserCircle, FaPalette, FaBell, FaSave } from "react-icons/fa";
import "./Settings.css";

const Settings = () => {
    const { t, i18n } = useTranslation();
    const [settings, setSettings] = useState({
        language: i18n.language || 'ru',
        theme: localStorage.getItem('theme') || 'light',
        notifications: localStorage.getItem('notifications') === 'true' || true,
        autoSave: localStorage.getItem('autoSave') === 'true' || true
    });

    const [savedMessage, setSavedMessage] = useState('');

    useEffect(() => {
        applyTheme(settings.theme);
    }, []);

    const applyTheme = (theme) => {
        if (theme === 'dark') {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    };

    const handleLanguageChange = (lng) => {
        setSettings(prev => ({ ...prev, language: lng }));
        i18n.changeLanguage(lng);
        localStorage.setItem('i18nextLng', lng);
        showSaveMessage();
    };

    const handleThemeChange = (theme) => {
        setSettings(prev => ({ ...prev, theme }));
        localStorage.setItem('theme', theme);
        applyTheme(theme);
        showSaveMessage();
    };

    const handleNotificationChange = (value) => {
        setSettings(prev => ({ ...prev, notifications: value }));
        localStorage.setItem('notifications', value);
        showSaveMessage();
    };

    const handleAutoSaveChange = (value) => {
        setSettings(prev => ({ ...prev, autoSave: value }));
        localStorage.setItem('autoSave', value);
        showSaveMessage();
    };

    const showSaveMessage = () => {
        setSavedMessage(t('settings.saved') || 'Настройки сохранены!');
        setTimeout(() => setSavedMessage(''), 2000);
    };

    return (
        <div className="settings-page">
            <div className="settings-header">
                <div className="settings-title">
                    <FaUserCircle className="settings-icon" />
                    <h1>{t('settings.title') || 'Настройки'}</h1>
                </div>
                <p className="settings-subtitle">{t('settings.subtitle') || 'Управление параметрами системы'}</p>
            </div>

            <div className="settings-container">
                {/* Язык */}
                <div className="settings-card">
                    <div className="card-header">
                        <MdLanguage className="card-icon" />
                        <div>
                            <h3>{t('settings.language') || 'Язык'}</h3>
                            <p>{t('settings.languageDesc') || 'Выберите язык интерфейса'}</p>
                        </div>
                    </div>
                    <div className="language-options">
                        <button
                            className={`lang-card ${settings.language === 'uz' ? 'active' : ''}`}
                            onClick={() => handleLanguageChange('uz')}
                        >
                            <span className="lang-flag">🇺🇿</span>
                            <div className="lang-info">
                                <span className="lang-name">O‘zbek</span>
                                <span className="lang-native">Uzbek tili</span>
                            </div>
                            {settings.language === 'uz' && <MdCheckCircle className="check-icon" />}
                        </button>
                        <button
                            className={`lang-card ${settings.language === 'ru' ? 'active' : ''}`}
                            onClick={() => handleLanguageChange('ru')}
                        >
                            <span className="lang-flag">🇷🇺</span>
                            <div className="lang-info">
                                <span className="lang-name">Русский</span>
                                <span className="lang-native">Russian</span>
                            </div>
                            {settings.language === 'ru' && <MdCheckCircle className="check-icon" />}
                        </button>
                        <button
                            className={`lang-card ${settings.language === 'en' ? 'active' : ''}`}
                            onClick={() => handleLanguageChange('en')}
                        >
                            <span className="lang-flag">🇺🇸</span>
                            <div className="lang-info">
                                <span className="lang-name">English</span>
                                <span className="lang-native">English</span>
                            </div>
                            {settings.language === 'en' && <MdCheckCircle className="check-icon" />}
                        </button>
                    </div>
                </div>

                {/* Уведомления */}
                <div className="settings-card">
                    <div className="card-header">
                        <FaBell className="card-icon" />
                        <div>
                            <h3>{t('settings.notifications') || 'Уведомления'}</h3>
                            <p>{t('settings.notificationsDesc') || 'Настройка уведомлений'}</p>
                        </div>
                    </div>
                    <div className="toggle-card">
                        <div className="toggle-info">
                            <span className="toggle-title">{t('settings.notifications') || 'Уведомления'}</span>
                            <span className="toggle-desc">{t('settings.notificationsDesc') || 'Получать уведомления о заказах'}</span>
                        </div>
                        <label className="toggle-switch">
                            <input
                                type="checkbox"
                                checked={settings.notifications}
                                onChange={(e) => handleNotificationChange(e.target.checked)}
                            />
                            <span className="toggle-slider"></span>
                        </label>
                    </div>
                </div>

                {/* Автосохранение */}
                <div className="settings-card">
                    <div className="card-header">
                        <FaSave className="card-icon" />
                        <div>
                            <h3>{t('settings.autoSave') || 'Автосохранение'}</h3>
                            <p>{t('settings.autoSaveDesc') || 'Автоматическое сохранение данных'}</p>
                        </div>
                    </div>
                    <div className="toggle-card">
                        <div className="toggle-info">
                            <span className="toggle-title">{t('settings.autoSave') || 'Автосохранение'}</span>
                            <span className="toggle-desc">{t('settings.autoSaveDesc') || 'Автоматически сохранять изменения'}</span>
                        </div>
                        <label className="toggle-switch">
                            <input
                                type="checkbox"
                                checked={settings.autoSave}
                                onChange={(e) => handleAutoSaveChange(e.target.checked)}
                            />
                            <span className="toggle-slider"></span>
                        </label>
                    </div>
                </div>

                {/* Информация о системе */}
                <div className="settings-card info-card">
                    <div className="system-info">
                        <h4>Restaurant POS System</h4>
                        <p>Version 1.0.0</p>
                        <p>© 2024 All Rights Reserved</p>
                    </div>
                </div>
            </div>

            {savedMessage && (
                <div className="saved-toast">
                    <MdCheckCircle />
                    {savedMessage}
                </div>
            )}
        </div>
    );
};

export default Settings;