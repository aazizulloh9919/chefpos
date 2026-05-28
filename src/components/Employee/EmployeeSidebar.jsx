import React from 'react';
import './EmployeeSidebar.css';

const EmployeeSidebar = ({ menuItems, currentPage, setCurrentPage, restaurantName, userRole, onLogout, isOpen, onClose, isMobile }) => {
  return (
    <>
      {isMobile && isOpen && <div className="sidebar-overlay" onClick={onClose} />}
      
      <div className={`employee-sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="logo">RestoManager</div>
          <div className="restaurant-name">{restaurantName}</div>
        </div>

        <nav className="sidebar-nav">
          {menuItems.map(item => (
            <button
              key={item.id}
              className={`nav-item ${currentPage === item.id ? 'active' : ''}`}
              onClick={() => {
                setCurrentPage(item.id);
                if (isMobile) onClose();
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text">{item.name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <span className="user-role">
              {userRole === "waiter" && "Официант"}
              {userRole === "kitchen" && "Повар"}
              {userRole === "manager" && "Менеджер"}
            </span>
          </div>
          <button onClick={onLogout} className="logout-btn">
            Выйти
          </button>
        </div>
      </div>
    </>
  );
};

export default EmployeeSidebar;