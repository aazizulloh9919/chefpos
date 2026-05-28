import React, { useState, useEffect } from "react";
import { MdOutlineTableBar, MdMenu, MdClose, MdAddCircleOutline, MdMoreHoriz } from "react-icons/md";
import { BiSolidFoodMenu } from "react-icons/bi";
import { FaUser, FaUsers, FaCog } from "react-icons/fa";
import { TbReportSearch } from "react-icons/tb";
import { GiKitchenKnives } from "react-icons/gi";
import { FaUserPlus } from "react-icons/fa";
import { IoLogOutOutline } from "react-icons/io5";
import { IoFastFoodOutline } from "react-icons/io5";
import { useTranslation } from "react-i18next";

import "./Sidebar.css";

const Sidebar = ({ currentPage, setCurrentPage, userRole, onLogout }) => {
    const { t } = useTranslation();
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
    const [showMoreMenu, setShowMoreMenu] = useState(false);

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth <= 768;
            setIsMobile(mobile);
            if (!mobile) {
                setShowMoreMenu(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const menuItems = [
        {
            id: "tables",
            label: t('sidebar.tables'),
            icon: <MdOutlineTableBar />,
            roles: ["admin", "manager", "waiter"],
        },
        {
            id: "menu",
            label: t('sidebar.menu'),
            icon: <BiSolidFoodMenu />,
            roles: ["admin", "manager", "waiter"],
        },
        {
            id: "orders",
            label: "Заказы",
            icon: <IoFastFoodOutline />,
            roles: ["admin", "manager", "waiter"],
        },
        {
            id: "add-dish",
            label: t('sidebar.addDish'),
            icon: <MdAddCircleOutline />,
            roles: ["admin", "manager"],
        },
        {
            id: "kitchen",
            label: t('sidebar.kitchen'),
            icon: <GiKitchenKnives />,
            roles: ["admin", "manager", "kitchen"],
        },
        {
            id: "report",
            label: t('sidebar.report'),
            icon: <TbReportSearch />,
            roles: ["admin", "manager"],
        },
        {
            id: "register",
            label: t('sidebar.register'),
            icon: <FaUserPlus />,
            roles: ["admin"],
        },
        {
            id: "workers",
            label: t('sidebar.workers'),
            icon: <FaUsers />,
            roles: ["admin", "manager"],
        },
        {
            id: "settings",
            label: t('sidebar.settings'),
            icon: <FaCog />,
            roles: ["admin", "manager"],
        },
        {
            id: "dashboard",
            label: t('sidebar.dashboard'),
            icon: <FaUser />,
            roles: ["waiter", "kitchen"],
        }
    ];

    const filteredMenu = menuItems.filter(item => item.roles.includes(userRole));

    // Основные пункты для мобильной навигации (первые 4)
    const mainMobileItems = filteredMenu.slice(0, 4);
    // Дополнительные пункты (остальные)
    const moreMobileItems = filteredMenu.slice(4);

    const handlePageChange = (pageId) => {
        setCurrentPage(pageId);
        setShowMoreMenu(false);
    };

    // Десктопный сайдбар
    const desktopSidebar = (
        <aside className="sidebar">
            <nav className="nav">
                {filteredMenu.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={`nav-item ${currentPage === item.id ? "active" : ""}`}
                        onClick={() => handlePageChange(item.id)}
                    >
                        <span className="icon">{item.icon}</span>
                        <p>{item.label}</p>
                    </button>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="user-info">
                    <div className="user-avatar">
                        <FaUser />
                    </div>
                    <div>
                        <p className="user-role">
                            {userRole === "admin" && t('sidebar.admin')}
                            {userRole === "manager" && t('sidebar.manager')}
                            {userRole === "waiter" && t('sidebar.waiter')}
                            {userRole === "kitchen" && t('sidebar.kitchen')}
                        </p>
                    </div>
                </div>
                {onLogout && (
                    <button className="logout-btn" onClick={onLogout}>
                        <IoLogOutOutline /> {t('sidebar.logout')}
                    </button>
                )}
            </div>
        </aside>
    );

    // Мобильная нижняя навигация
    const mobileBottomNav = (
        <>
            <nav className="mobile-bottom-nav">
                <div className="mobile-nav-container">
                    {mainMobileItems.map((item) => (
                        <button
                            key={item.id}
                            className={`mobile-nav-item ${currentPage === item.id ? "active" : ""}`}
                            onClick={() => handlePageChange(item.id)}
                        >
                            <span className="mobile-nav-icon">{item.icon}</span>
                            <span className="mobile-nav-label">{item.label}</span>
                        </button>
                    ))}
                    
                    {moreMobileItems.length > 0 && (
                        <button
                            className={`mobile-nav-item ${showMoreMenu ? "active" : ""}`}
                            onClick={() => setShowMoreMenu(!showMoreMenu)}
                        >
                            <span className="mobile-nav-icon"><MdMoreHoriz /></span>
                            <span className="mobile-nav-label">Ещё</span>
                        </button>
                    )}
                </div>
            </nav>

            {/* Выпадающее меню с дополнительными пунктами */}
            {showMoreMenu && moreMobileItems.length > 0 && (
                <>
                    <div 
                        className="mobile-overlay"
                        onClick={() => setShowMoreMenu(false)}
                        style={{
                            position: 'fixed',
                            top: 0,
                            left: 0,
                            right: 0,
                            bottom: 0,
                            background: 'rgba(0,0,0,0.5)',
                            zIndex: 1000
                        }}
                    />
                    <div className="mobile-more-menu show">
                        {moreMobileItems.map((item) => (
                            <button
                                key={item.id}
                                className="mobile-more-item"
                                onClick={() => handlePageChange(item.id)}
                            >
                                <span className="icon">{item.icon}</span>
                                {item.label}
                            </button>
                        ))}
                        {onLogout && (
                            <button
                                className="mobile-more-item"
                                onClick={() => {
                                    setShowMoreMenu(false);
                                    onLogout();
                                }}
                                style={{ color: '#ef4444' }}
                            >
                                <span className="icon"><IoLogOutOutline /></span>
                                {t('sidebar.logout')}
                            </button>
                        )}
                    </div>
                </>
            )}
        </>
    );

    return (
        <>
            {isMobile ? mobileBottomNav : desktopSidebar}
        </>
    );
};

export default Sidebar;