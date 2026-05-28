import React, { useState, useEffect } from "react";
import "./menu.css";
import { MdClose, MdDelete, MdMenu } from "react-icons/md";
import { supabase } from "../../base/supabaseClient";
import { SlBasket } from "react-icons/sl";
import { useTranslation } from "react-i18next";

const Menu = ({ 
    selectedTable, 
    isGuest = false, 
    onOrderCreated, 
    sidebarVisible = false, 
    userRole = null, 
    onMenuUpdate,
    onMobileMenuToggle,
    restaurantId
}) => {
    const { t, i18n } = useTranslation();
    const [activeCategory, setActiveCategory] = useState(t('menu.all'));
    const [cart, setCart] = useState([]);
    const [menuItems, setMenuItems] = useState([]);
    const [categories, setCategories] = useState([t('menu.all')]);
    const [loading, setLoading] = useState(true);
    const [isCartOpen, setIsCartOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
    const [deleting, setDeleting] = useState(false);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

    const currentLang = i18n.language;

    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth <= 768;
            setIsMobile(mobile);
            if (!mobile && isCartOpen) {
                setIsCartOpen(false);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isCartOpen]);

    useEffect(() => {
        if (restaurantId) {
            loadData();
        }
    }, [restaurantId, currentLang]);

    const loadData = async () => {
        setLoading(true);
        await Promise.all([fetchCategories(), fetchMenuItems()]);
        setLoading(false);
    };

    const fetchCategories = async () => {
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .eq('restaurant_id', restaurantId);

            if (error) throw error;
            if (data && data.length > 0) {
                const uniqueCategories = [...new Map(data.map(cat => [cat.name, cat])).values()];
                setCategories([t('menu.all'), ...uniqueCategories.map(c => c.name)]);
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
        }
    };

    const fetchMenuItems = async () => {
        try {
            const { data: menuData, error: menuError } = await supabase
                .from('menu_items')
                .select('*')
                .eq('restaurant_id', restaurantId)
                .eq('is_available', true);

            if (menuError) throw menuError;

            const formattedItems = menuData.map(item => ({
                id: item.id,
                name: item.name_ru || item.name,
                price: item.price,
                category_id: item.category_id,
                img: item.image_url || 'https://via.placeholder.com/200',
            }));

            const { data: cats } = await supabase
                .from('categories')
                .select('id, name');

            const catMap = {};
            if (cats) {
                cats.forEach(cat => { catMap[cat.id] = cat.name; });
            }

            const itemsWithCategory = formattedItems.map(item => ({
                ...item,
                category: catMap[item.category_id] || 'Другое'
            }));

            setMenuItems(itemsWithCategory);
        } catch (error) {
            console.error('Error:', error);
        }
    };

    const handleDeleteDish = async (dishId) => {
        setDeleting(true);
        try {
            const { error } = await supabase
                .from('menu_items')
                .update({ is_available: false })
                .eq('id', dishId);

            if (error) throw error;
            alert(t('menu.dishHidden'));
            setShowDeleteConfirm(null);
            await fetchMenuItems();
            
            if (onMenuUpdate) {
                onMenuUpdate();
            }
        } catch (error) {
            console.error('Error deleting dish:', error);
            alert(`${t('menu.deleteError')} ${error.message}`);
        } finally {
            setDeleting(false);
        }
    };

    const addToCart = (item) => {
        setCart((prev) => {
            const existing = prev.find((i) => i.id === item.id);
            if (existing) {
                return prev.map((i) => i.id === item.id ? { ...i, qty: i.qty + 1 } : i);
            }
            return [...prev, { ...item, qty: 1 }];
        });
    };

    const updateQuantity = (itemId, delta) => {
        setCart(prev => {
            const item = prev.find(i => i.id === itemId);
            if (!item) return prev;
            const newQty = item.qty + delta;
            if (newQty <= 0) return prev.filter(i => i.id !== itemId);
            return prev.map(i => i.id === itemId ? { ...i, qty: newQty } : i);
        });
    };

    const getFilteredItems = () => {
        let filtered = [...menuItems];

        if (searchTerm.trim()) {
            filtered = filtered.filter(item =>
                item.name.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (activeCategory !== t('menu.all')) {
            filtered = filtered.filter(item => item.category === activeCategory);
        }

        return filtered;
    };

    const filteredItems = getFilteredItems();
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const cartItemCount = cart.reduce((sum, item) => sum + item.qty, 0);

    const createOrder = async () => {
        if (!selectedTable?.id) {
            alert(t('menu.noTable'));
            return;
        }
        if (cart.length === 0) {
            alert(t('menu.emptyCart'));
            return;
        }

        try {
            // 1. Создаем заказ
            const { data: order, error: orderError } = await supabase
                .from('orders')
                .insert([{
                    table_id: selectedTable.id,
                    status: 'pending',
                    total_amount: total,
                    restaurant_id: restaurantId
                }])
                .select()
                .single();

            if (orderError) throw orderError;

            // 2. Добавляем позиции заказа
            const orderItems = cart.map(item => ({
                order_id: order.id,
                menu_item_id: item.id,
                quantity: item.qty,
                price: item.price
            }));

            const { error: itemsError } = await supabase
                .from('order_items')
                .insert(orderItems);

            if (itemsError) throw itemsError;

            // 3. Обновляем статус стола на "occupied" (занят)
            const { error: tableError } = await supabase
                .from('tables')
                .update({ status: 'occupied' })
                .eq('id', selectedTable.id);

            if (tableError) {
                console.error('Ошибка обновления стола:', tableError);
            } else {
                console.log('Стол', selectedTable.number, 'занят');
            }

            alert(t('menu.orderSuccess'));

            setCart([]);
            setIsCartOpen(false);
            if (onOrderCreated) onOrderCreated();

        } catch (error) {
            console.error('Error creating order:', error);
            alert(t('menu.orderError'));
        }
    };

    const handleCardClick = (item, e) => {
        if (e.target.closest('.add-btn')) return;
        if (e.target.closest('.delete-btn')) return;
        addToCart(item);
    };

    const canDelete = userRole === "admin";

    if (loading) return <div className="menu-loading">{t('menu.loading')}</div>;

    return (
        <div className={`menu-container ${sidebarVisible ? 'with-sidebar' : 'without-sidebar'}`}>
            {isGuest && selectedTable && (
                <div className="guest-table-info">
                    <h2>{t('menu.table')} №{selectedTable.number}</h2>
                    <p>{t('menu.selfService')}</p>
                </div>
            )}

            <div className="header">
                {isMobile && onMobileMenuToggle && (
                    <button className="mobile-menu-btn" onClick={onMobileMenuToggle}>
                        <MdMenu />
                    </button>
                )}

                <div className="search-wrapper">
                    <input
                        type="text"
                        placeholder={t('menu.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                    {searchTerm && (
                        <button className="clear-search" onClick={() => setSearchTerm("")}>
                            <MdClose />
                        </button>
                    )}
                </div>
            </div>

            <div className="bars">
                {categories.map((cat) => (
                    <button
                        key={cat}
                        className={`bar ${activeCategory === cat ? "active" : ""}`}
                        onClick={() => setActiveCategory(cat)}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            <div className="content">
                <div className="menu-grid">
                    {filteredItems.length === 0 ? (
                        <div className="no-results">
                            <p>😕 {t('menu.noResults')}</p>
                        </div>
                    ) : (
                        filteredItems.map((item, index) => (
                            <div
                                key={item.id}
                                className="food-card"
                                onClick={(e) => handleCardClick(item, e)}
                                style={{ '--index': index }}
                            >
                                {canDelete && (
                                    <button
                                        className="delete-btn"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setShowDeleteConfirm(item.id);
                                        }}
                                        title={t('menu.deleteTitle')}
                                    >
                                        <MdDelete />
                                    </button>
                                )}
                                <img src={item.img} alt={item.name} className="food-img" />
                                <div className="food-info">
                                    <h3>{item.name}</h3>
                                    <p className="price">{item.price.toLocaleString()} so'm</p>
                                </div>
                                <button
                                    className="add-btn big-add-btn"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        addToCart(item);
                                    }}
                                >
                                    {t('menu.add')}
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {showDeleteConfirm && (
                    <div className="delete-confirm-overlay">
                        <div className="delete-confirm-modal">
                            <h3>{t('menu.deleteConfirm')}</h3>
                            <p>{t('menu.deleteConfirmText')}</p>
                            <div className="delete-confirm-buttons">
                                <button className="cancel-delete-btn" onClick={() => setShowDeleteConfirm(null)}>
                                    {t('menu.cancel')}
                                </button>
                                <button className="confirm-delete-btn" onClick={() => handleDeleteDish(showDeleteConfirm)} disabled={deleting}>
                                    {deleting ? t('menu.deleting') : t('menu.delete')}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {isMobile && cartItemCount > 0 && (
                    <button className="mobile-cart-fab" onClick={() => setIsCartOpen(true)}>
                        <SlBasket />
                        <span className="cart-count-badge">{cartItemCount}</span>
                    </button>
                )}

                <div className={`cart-overlay ${isCartOpen ? 'show' : ''}`} onClick={() => setIsCartOpen(false)} />

                <div className={`cart-sidebar ${isCartOpen ? 'open' : ''}`}>
                    <div className="cart-drag-handle" onClick={() => setIsCartOpen(false)}>
                        <div className="handle-bar"></div>
                    </div>

                    <div className="cart-header">
                        <h2><SlBasket /> {t('menu.orders')}</h2>
                        {cart.length > 0 && (
                            <button className="clear-cart" onClick={() => setCart([])}>{t('menu.clear')}</button>
                        )}
                    </div>

                    <div className="cart-items">
                        {cart.length === 0 ? (
                            <div className="empty-cart">
                                <div className="empty-icon"> <SlBasket /> </div>
                                <p className="empty-text">{t('menu.emptyOrders')}</p>
                            </div>
                        ) : (
                            cart.map((item) => (
                                <div key={item.id} className="cart-item">
                                    <img src={item.img} alt={item.name} className="cart-item-img" />
                                    <div className="item-info">
                                        <p>{item.name}</p>
                                        <p className="item-price">{item.price.toLocaleString()} so'm</p>
                                    </div>
                                    <div className="quantity-control">
                                        <button onClick={() => updateQuantity(item.id, -1)}>-</button>
                                        <span>{item.qty}</span>
                                        <button onClick={() => updateQuantity(item.id, 1)}>+</button>
                                    </div>
                                    <button className="remove-btn" onClick={() => setCart(prev => prev.filter(i => i.id !== item.id))}>✕</button>
                                </div>
                            ))
                        )}
                    </div>

                    {cart.length > 0 && (
                        <>
                            <div className="cart-summary">
                                <div className="total-row">
                                    <span>{t('menu.total')}</span>
                                    <span className="total-amount">{total.toLocaleString()} so'm</span>
                                </div>
                            </div>
                            <button className="order-btn" onClick={createOrder}>
                                ✅ {t('menu.submitOrder')}
                            </button>
                        </>
                    )}

                    <button className="cancell-btn" onClick={() => setIsCartOpen(false)}>
                        {t('menu.close')}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Menu;