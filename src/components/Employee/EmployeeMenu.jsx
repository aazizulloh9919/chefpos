import React, { useState, useEffect } from 'react';
import { supabase } from '../../base/supabaseClient';
import './EmployeeMenu.css';

const EmployeeMenu = ({ restaurantId, userRole }) => {
  const [menuItems, setMenuItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);

  useEffect(() => {
    if (restaurantId) {
      fetchMenu();
    }
  }, [restaurantId]);

  const fetchMenu = async () => {
    try {
      const { data: cats } = await supabase
        .from('categories')
        .select('*')
        .eq('restaurant_id', restaurantId);
      
      setCategories(cats || []);

      const { data: items } = await supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .eq('is_available', true);

      setMenuItems(items || []);
    } catch (error) {
      console.error("Error loading menu:", error);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (item) => {
    const existing = cart.find(i => i.id === item.id);
    if (existing) {
      setCart(cart.map(i => i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const removeFromCart = (itemId) => {
    const item = cart.find(i => i.id === itemId);
    if (item.quantity === 1) {
      setCart(cart.filter(i => i.id !== itemId));
    } else {
      setCart(cart.map(i => i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i));
    }
  };

  const totalAmount = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const filteredItems = selectedCategory === "all" 
    ? menuItems 
    : menuItems.filter(item => item.category_id === parseInt(selectedCategory));

  if (loading) return <div className="loading">Загрузка меню...</div>;

  return (
    <div className="employee-menu">
      <div className="menu-header">
        <h2>Меню ресторана</h2>
        {userRole === "waiter" && (
          <button className="cart-button" onClick={() => setShowCart(true)}>
            Корзина ({cart.reduce((sum, i) => sum + i.quantity, 0)})
          </button>
        )}
      </div>

      <div className="categories-scroll">
        <button 
          className={`category-chip ${selectedCategory === "all" ? "active" : ""}`}
          onClick={() => setSelectedCategory("all")}
        >
          Все
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            className={`category-chip ${selectedCategory === cat.id ? "active" : ""}`}
            onClick={() => setSelectedCategory(cat.id)}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="menu-grid">
        {filteredItems.map(item => (
          <div key={item.id} className="menu-card">
            {item.image_url && <img src={item.image_url} alt={item.name_ru} />}
            <div className="menu-card-info">
              <h3>{item.name_ru}</h3>
              <p className="price">{item.price.toLocaleString()} сум</p>
              {userRole === "waiter" && (
                <button className="add-to-order-btn" onClick={() => addToCart(item)}>
                  Добавить
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showCart && userRole === "waiter" && (
        <div className="cart-modal">
          <div className="cart-modal-content">
            <div className="cart-modal-header">
              <h3>Корзина заказа</h3>
              <button onClick={() => setShowCart(false)}>✕</button>
            </div>
            <div className="cart-items">
              {cart.length === 0 ? (
                <p>Корзина пуста</p>
              ) : (
                cart.map(item => (
                  <div key={item.id} className="cart-item">
                    <span>{item.name_ru}</span>
                    <div className="cart-item-controls">
                      <button onClick={() => removeFromCart(item.id)}>-</button>
                      <span>{item.quantity}</span>
                      <button onClick={() => addToCart(item)}>+</button>
                    </div>
                    <span>{(item.price * item.quantity).toLocaleString()} сум</span>
                  </div>
                ))
              )}
            </div>
            <div className="cart-total">
              <strong>Итого: {totalAmount.toLocaleString()} сум</strong>
            </div>
            <button className="checkout-btn">Оформить заказ</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployeeMenu;