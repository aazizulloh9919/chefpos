import React, { useState, useEffect } from "react";
import Sidebar from "./components/section/Sidebar";
import Tables from "./components/table/Tables";
import Menu from "./components/menu/menu";
import KDS from "./components/Kds/kds";
import Report from "./components/report/Report";
import Register from "./components/Register/Register";
import Workers from "./components/Workers/Workers";
import Login from "./components/Login/Login";
import WorkerDashboard from "./components/WorkerDashboard/WorkerDashboard";
import AddDish from "./components/AddDish/AddDish";
import Settings from "./components/Settings/Settings";
import RestaurantAuth from "./components/RestaurantAuth/RestaurantAuth";
import EmployeeLogin from "./components/EmployeeLogin/EmployeeLogin";
import Orders from "./components/Orders/Orders";

import { supabase } from "./base/supabaseClient";
import { useTranslation } from "react-i18next";
import "./i18n";
import "./App.css";

const OrdersPage = () => {
  const { t } = useTranslation();
  return <div className="content-page"><h2>{t('orders.title')}</h2></div>;
};

const ClientsPage = () => {
  const { t } = useTranslation();
  return <div className="content-page"><h2>{t('clients.title')}</h2></div>;
};

function App() {
  const { t } = useTranslation();
  const [userRole, setUserRole] = useState("guest");
  const [currentPage, setCurrentPage] = useState("menu");
  const [selectedTable, setSelectedTable] = useState(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  const [refreshMenu, setRefreshMenu] = useState(false);
  const [restaurant, setRestaurant] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showAuth, setShowAuth] = useState(true);
  const [showCodeLogin, setShowCodeLogin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    setAuthLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        setAuthLoading(false);
        setShowAuth(true);
        return;
      }

      // Проверяем админа
      const { data: restaurantData } = await supabase
        .from('restaurants')
        .select('*')
        .eq('owner_id', session.user.id);

      if (restaurantData && restaurantData.length > 0) {
        setRestaurant(restaurantData[0]);
        setIsAuthenticated(true);
        setShowAuth(false);
        setUserRole("admin");
        setCurrentPage("menu");
        setAuthLoading(false);
        return;
      }

      // Проверяем сотрудника в таблице employees
      const { data: employee } = await supabase
        .from('employees')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (employee && employee.restaurant_id) {
        const { data: restaurantData } = await supabase
          .from('restaurants')
          .select('name')
          .eq('id', employee.restaurant_id)
          .single();

        setRestaurant({ id: employee.restaurant_id, name: restaurantData?.name || "Ресторан" });
        setIsAuthenticated(true);
        setShowAuth(false);
        setUserRole(employee.role);
        setCurrentPage("menu");
        setAuthLoading(false);
        return;
      }

      // Если ни админ, ни сотрудник - выходим
      await supabase.auth.signOut();
      setShowAuth(true);
      
    } catch (error) {
      console.error(error);
      setShowAuth(true);
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tableIdFromUrl = params.get("table");
    if (tableIdFromUrl) {
      setUserRole("guest");
      setCurrentPage("menu");
      setSelectedTable({ id: parseInt(tableIdFromUrl), number: parseInt(tableIdFromUrl) });
      setShowAuth(false);
      setShowCodeLogin(false);
    }
  }, []);

  const handleTableSelect = (table) => {
    setSelectedTable(table);
    if (table && currentPage === "tables") setCurrentPage("menu");
  };

  const handleRestaurantAuth = async (email, password, restaurantData = null, isLogin = true) => {
    setAuthError(null);
    try {
      if (isLogin) {
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;

        const { data: restaurantInfo } = await supabase
          .from('restaurants')
          .select('*')
          .eq('owner_id', authData.user.id);

        if (!restaurantInfo || restaurantInfo.length === 0) {
          const { data: userData, error: insertError } = await supabase
            .from('restaurants')
            .insert([{
              owner_id: authData.user.id,
              name: "Мой Ресторан",
              email: email,
              created_at: new Date().toISOString()
            }])
            .select();

          if (insertError) throw insertError;
          if (userData && userData.length > 0) setRestaurant(userData[0]);
        } else {
          setRestaurant(restaurantInfo[0]);
        }

        setIsAuthenticated(true);
        setShowAuth(false);
        setUserRole("admin");
        setCurrentPage("menu");
        return { success: true };
      } else {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { restaurant_name: restaurantData.restaurantName } }
        });
        if (authError) throw authError;

        await supabase.from('restaurants').insert([{
          owner_id: authData.user.id,
          name: restaurantData.restaurantName,
          email: email,
          created_at: new Date().toISOString()
        }]);

        const { data: newRest } = await supabase
          .from('restaurants')
          .select('*')
          .eq('owner_id', authData.user.id)
          .single();

        setRestaurant(newRest);
        setIsAuthenticated(true);
        setShowAuth(false);
        setUserRole("admin");
        setCurrentPage("menu");
        return { success: true };
      }
    } catch (error) {
      console.error(error);
      setAuthError(error.message);
      return { success: false, error: error.message };
    }
  };

  const handleEmployeeCodeLogin = async (profile) => {
    const { data: restaurantData } = await supabase
      .from('restaurants')
      .select('name')
      .eq('id', profile.restaurant_id)
      .single();

    setRestaurant({
      id: profile.restaurant_id,
      name: restaurantData?.name || "Ресторан"
    });
    setUserRole(profile.role);
    setIsAuthenticated(true);
    setShowCodeLogin(false);
    setCurrentPage("menu");
  };

  const handleLogout = async () => {
    if (window.confirm('Вы уверены, что хотите выйти?')) {
      await supabase.auth.signOut();
      setRestaurant(null);
      setIsAuthenticated(false);
      setShowAuth(true);
      setShowCodeLogin(false);
      setUserRole("guest");
      setCurrentPage("menu");
      setSelectedTable(null);
      setCart([]);
      setOrders([]);
    }
  };

  const addToCart = (item) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const removeFromCart = (itemId) => {
    setCart(prev => {
      const item = prev.find(i => i.id === itemId);
      if (item.quantity === 1) return prev.filter(i => i.id !== itemId);
      return prev.map(i => i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i);
    });
  };

  const updateQuantity = (itemId, newQuantity) => {
    if (newQuantity <= 0) {
      removeFromCart(itemId);
      return;
    }
    setCart(prev =>
      prev.map(item =>
        item.id === itemId ? { ...item, quantity: newQuantity } : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const submitOrder = async (orderData) => {
    try {
      const newOrder = {
        id: Date.now(),
        ...orderData,
        restaurant_id: restaurant?.id,
        timestamp: new Date().toISOString(),
        status: 'pending'
      };
      setOrders(prev => [...prev, newOrder]);
      clearCart();
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  };

  const handleDishAdded = () => {
    setRefreshMenu(prev => !prev);
    setCurrentPage("menu");
    alert("Блюдо успешно добавлено!");
  };

  const hasAccess = (page) => {
    if (userRole === "guest") return page === "menu";
    if (userRole === "admin") return true;
    if (userRole === "manager") return page !== "register" && page !== "add-dish";
    if (userRole === "waiter") return ["tables", "menu", "orders", "dashboard"].includes(page);
    if (userRole === "kitchen") return page === "kitchen" || page === "dashboard";
    return false;
  };

  const getMainMargin = () => {
    if (userRole === "guest") return "0";
    if (isMobile) return isMobileMenuOpen ? "280px" : "0";
    return "300px";
  };

  const isSidebarVisible = userRole !== "guest";

  if (authLoading) {
    return (
      <div className="loading-container">
        <div className="loading-spinner"></div>
        <p>Загрузка...</p>
      </div>
    );
  }

  if (showCodeLogin) {
    return (
      <EmployeeLogin
        onSuccess={handleEmployeeCodeLogin}
        onBack={() => { setShowCodeLogin(false); setShowAuth(true); }}
      />
    );
  }

  if (showAuth && !selectedTable) {
    return (
      <RestaurantAuth
        onAuth={handleRestaurantAuth}
        error={authError}
        onSwitchToCodeLogin={() => { setShowAuth(false); setShowCodeLogin(true); }}
      />
    );
  }

  return (
    <div className="layout">
     
      {userRole !== "guest" && (
        <Sidebar
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          userRole={userRole}
          onLogout={handleLogout}
        />
      )}

      <div className="main" style={{ marginLeft: getMainMargin() }}>
        {userRole === "guest" && selectedTable && (
          <div className="guest-banner">
            <div className="guest-info">
              <span className="guest-icon">🍽️</span>
              <span>Гость | Стол #{selectedTable.number}</span>
            </div>
          </div>
        )}

        {currentPage === "menu" && hasAccess("menu") && (
          <Menu
            key={refreshMenu}
            selectedTable={selectedTable}
            isGuest={userRole === "guest"}
            userRole={userRole}
            cart={cart}
            restaurantId={restaurant?.id}
            onAddToCart={addToCart}
            onRemoveFromCart={removeFromCart}
            onUpdateQuantity={updateQuantity}
            onSubmitOrder={submitOrder}
            onOrderCreated={() => alert(userRole === "guest" ? "Спасибо за заказ!" : "Заказ принят!")}
            sidebarVisible={isSidebarVisible}
          />
        )}

        {currentPage === "add-dish" && hasAccess("add-dish") && (
          <AddDish
            onDishAdded={handleDishAdded}
            onCancel={() => setCurrentPage("menu")}
            restaurantId={restaurant?.id}
          />
        )}

        {currentPage === "tables" && hasAccess("tables") && (
          <Tables
            onTableSelect={handleTableSelect}
            selectedTable={selectedTable}
            restaurantId={restaurant?.id}
          />
        )}

        {currentPage === "orders" && hasAccess("orders") && (
          <Orders
            restaurantId={restaurant?.id}
            userRole={userRole}
          />
        )}

        {currentPage === "kitchen" && hasAccess("kitchen") && (
          <KDS orders={orders} restaurantId={restaurant?.id} />
        )}

        {currentPage === "report" && hasAccess("report") && (
          <Report orders={orders} restaurantId={restaurant?.id} />
        )}

        {currentPage === "register" && hasAccess("register") && (
          <Register onSwitchToLogin={() => setCurrentPage("login")} />
        )}

        {currentPage === "workers" && hasAccess("workers") && (
          <Workers
            restaurantId={restaurant?.id}
            restaurantOwnerId={restaurant?.owner_id}
          />
        )}

        {currentPage === "dashboard" && hasAccess("dashboard") && (
          <WorkerDashboard
            userRole={userRole}
            cart={cart}
            orders={orders}
            restaurantName={restaurant?.name}
            restaurantId={restaurant?.id}
          />
        )}

        {currentPage === "clients" && hasAccess("clients") && (
          <ClientsPage />
        )}

        {currentPage === "settings" && hasAccess("settings") && (
          <Settings onClose={() => setCurrentPage("dashboard")} />
        )}

        {currentPage === "login" && <Login />}

        {!hasAccess(currentPage) && currentPage !== "login" && currentPage !== "add-dish" && (
          <div className="access-denied">
            <div className="access-denied-content">
              <span style={{ fontSize: "64px" }}>⛔</span>
              <h2>Доступ запрещён</h2>
              <button onClick={() => setCurrentPage("dashboard")} className="back-button">
                Вернуться на главную
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;