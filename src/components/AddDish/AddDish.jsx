import React, { useState, useEffect } from "react";
import { MdAddPhotoAlternate, MdClose, MdSave } from "react-icons/md";
import { supabase } from "../../base/supabaseClient";
import "./AddDish.css";
import { BiDish } from "react-icons/bi";

const AddDish = ({ onDishAdded, onCancel, restaurantId }) => {
    const [formData, setFormData] = useState({
        name_ru: "",
        name_uz: "",
        name_en: "",
        category_id: "",
        price: "",
        image_url: null,
        is_available: true
    });

    const [previewImage, setPreviewImage] = useState(null);
    const [errors, setErrors] = useState({});
    const [isUploading, setIsUploading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(true);

    useEffect(() => {
        if (restaurantId) {
            fetchCategories();
        }
    }, [restaurantId]);

    const fetchCategories = async () => {
        setLoadingCategories(true);
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .eq('restaurant_id', restaurantId)
                .order('name');

            if (error) throw error;
            
            // Убираем дубликаты по name (названию)
            const uniqueCategories = [];
            const seenNames = new Set();
            
            if (data && data.length > 0) {
                for (const cat of data) {
                    if (!seenNames.has(cat.name)) {
                        seenNames.add(cat.name);
                        uniqueCategories.push(cat);
                    }
                }
                setCategories(uniqueCategories);
            } else {
                setCategories([]);
            }
        } catch (error) {
            console.error('Error fetching categories:', error);
        } finally {
            setLoadingCategories(false);
        }
    };

    const getCategoryEmoji = (categoryName) => {
        const emojis = {
            'Пицца': '🍕', 'Бургеры': '🍔', 'Фастфуд': '🍟',
            'Салаты': '🥗', 'Супы': '🍲', 'Горячие блюда': '🍖',
            'Гарниры': '🍚', 'Десерты': '🍰', 'Напитки': '🥤',
            'Соусы': '🥫', 'Хлеб/Выпечка': '🥖', 'Завтраки': '🍳'
        };
        return emojis[categoryName] || '🍽️';
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value
        }));
        if (errors[name]) {
            setErrors(prev => ({ ...prev, [name]: "" }));
        }
    };

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            setErrors(prev => ({ ...prev, image: "Размер файла не должен превышать 5MB" }));
            return;
        }

        setFormData(prev => ({ ...prev, image_url: file }));
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreviewImage(reader.result);
        };
        reader.readAsDataURL(file);
        setErrors(prev => ({ ...prev, image: "" }));
    };

    const uploadImage = async (file) => {
        try {
            const fileExt = file.name.split('.').pop();
            const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
            const filePath = `dishes/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('dishes-images')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
                .from('dishes-images')
                .getPublicUrl(filePath);

            return publicUrl;
        } catch (error) {
            console.error('Ошибка загрузки изображения:', error);
            return null;
        }
    };

    const validateForm = () => {
        const newErrors = {};
        if (!formData.name_ru?.trim()) newErrors.name_ru = "Введите название блюда";
        if (!formData.category_id) newErrors.category_id = "Выберите категорию";
        if (!formData.price || formData.price <= 0) newErrors.price = "Введите корректную цену";
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validateForm()) return;
        if (!restaurantId) {
            alert("Ошибка: ресторан не найден");
            return;
        }

        setIsUploading(true);

        try {
            let imageUrl = null;

            if (formData.image_url && typeof formData.image_url !== 'string') {
                imageUrl = await uploadImage(formData.image_url);
            }

            const dishData = {
                restaurant_id: restaurantId,
                category_id: parseInt(formData.category_id),
                price: parseFloat(formData.price),
                image_url: imageUrl,
                is_available: formData.is_available,
                name: formData.name_ru,
                name_ru: formData.name_ru,
                name_uz: formData.name_uz || formData.name_ru,
                name_en: formData.name_en || formData.name_ru
            };

            const { error } = await supabase
                .from('menu_items')
                .insert([dishData]);

            if (error) throw error;

            alert("✅ Блюдо успешно добавлено!");

            if (onDishAdded) {
                onDishAdded();
            }

            setFormData({
                name_ru: "",
                name_uz: "",
                name_en: "",
                category_id: "",
                price: "",
                image_url: null,
                is_available: true
            });
            setPreviewImage(null);

        } catch (error) {
            console.error('Ошибка:', error);
            alert(`Ошибка добавления блюда: ${error.message}`);
        } finally {
            setIsUploading(false);
        }
    };

    if (loadingCategories) {
        return (
            <div className="add-dish-section">
                <div style={{ textAlign: "center", padding: "50px", color: "#A8894F" }}>
                    <div className="loading-spinner"></div>
                    <p>Загрузка категорий...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="add-dish-section">
            <div className="section-header">
                <div className="header-title">
                    <span className="header-emoji"><BiDish /></span>
                    <h2>Добавить новое блюдо</h2>
                </div>
                <button className="close-btn" onClick={onCancel}>
                    <MdClose />
                </button>
            </div>

            <form onSubmit={handleSubmit} className="add-dish-form">
                <div className="form-two-columns">
                    <div className="form-left">
                        <div className="form-groupp">
                            <label>Название на русском *</label>
                            <input
                                type="text"
                                name="name_ru"
                                value={formData.name_ru}
                                onChange={handleChange}
                                placeholder="Например: Цезарь с курицей"
                                className={errors.name_ru ? "error" : ""}
                            />
                            {errors.name_ru && <span className="error-text">{errors.name_ru}</span>}
                        </div>

                        <div className="form-groupp">
                            <label>Название на узбекском</label>
                            <input
                                type="text"
                                name="name_uz"
                                value={formData.name_uz}
                                onChange={handleChange}
                                placeholder="Masalan: Tovuqli Sezar"
                            />
                        </div>

                        <div className="form-groupp">
                            <label>Название на английском</label>
                            <input
                                type="text"
                                name="name_en"
                                value={formData.name_en}
                                onChange={handleChange}
                                placeholder="Example: Chicken Caesar"
                            />
                        </div>

                        <div className="form-groupp">
                            <label>Категория *</label>
                            {categories.length === 0 ? (
                                <div style={{ 
                                    padding: "20px", 
                                    background: "#0f2a22", 
                                    borderRadius: "10px",
                                    textAlign: "center",
                                    color: "#A8894F"
                                }}>
                                    <p>Нет категорий</p>
                                </div>
                            ) : (
                                <div className="categories-grid">
                                    {categories.map(cat => (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            className={`category-btn ${formData.category_id === cat.id ? "active" : ""}`}
                                            onClick={() => setFormData(prev => ({ ...prev, category_id: cat.id }))}
                                        >
                                            <span className="category-emoji">{getCategoryEmoji(cat.name)}</span>
                                            <span>{cat.name}</span>
                                        </button>
                                    ))}
                                </div>
                            )}
                            {errors.category_id && <span className="error-text">{errors.category_id}</span>}
                        </div>

                        <div className="form-groupp">
                            <label>Цена (сум) *</label>
                            <input
                                type="number"
                                name="price"
                                value={formData.price}
                                onChange={handleChange}
                                placeholder="35000"
                                className={errors.price ? "error" : ""}
                            />
                            {errors.price && <span className="error-text">{errors.price}</span>}
                        </div>
                    </div>

                    <div className="form-right">
                        <div className="form-group">
                            <label>Изображение</label>
                            <div
                                className={`image-upload-area ${previewImage ? "has-image" : ""}`}
                                onClick={() => document.getElementById('image-input').click()}
                            >
                                {previewImage ? (
                                    <div className="image-preview">
                                        <img src={previewImage} alt="Превью" />
                                        <button
                                            type="button"
                                            className="remove-image"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setPreviewImage(null);
                                                setFormData(prev => ({ ...prev, image_url: null }));
                                            }}
                                        >
                                            <MdClose />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="upload-placeholder">
                                        <MdAddPhotoAlternate />
                                        <p>Нажмите для загрузки изображения</p>
                                        <span>JPG, PNG до 5MB</span>
                                    </div>
                                )}
                                <input
                                    id="image-input"
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    style={{ display: "none" }}
                                />
                            </div>
                        </div>

                        
                    </div>
                </div>

                <div className="form-actions">
                    <button type="button" className="cancel-btnn" onClick={onCancel}>
                        Отмена
                    </button>
                    <button type="submit" className="submitt-btn" disabled={isUploading}>
                        {isUploading ? "Загрузка..." : "Сохранить блюдо"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default AddDish;