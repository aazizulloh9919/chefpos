import { supabase } from './base/supabaseClient';

async function seedDatabase() {
    console.log('Начинаем заполнение базы данных...');

    // 1. Сначала добавляем категории
    const categories = [
        { name: 'Milliy' },
        { name: 'Yevropa' },
        { name: 'Osiyo' },
        { name: 'Fast Food' },
        { name: 'Ichimliklar' },
        { name: 'Salatlar' },
        { name: 'Shirinliklar' }
    ];

    const { error: categoriesError } = await supabase.from('categories').insert(categories);
    if (categoriesError) {
        console.error('Ошибка при добавлении категорий:', categoriesError);
    } else {
        console.log('✓ Категории добавлены');
    }

    // 2. Добавляем столы
    const tables = [
        { number: 1, seats: 4, status: 'free' },
        { number: 2, seats: 4, status: 'free' },
        { number: 3, seats: 6, status: 'free' },
        { number: 4, seats: 4, status: 'free' },
        { number: 5, seats: 8, status: 'free' },
        { number: 6, seats: 4, status: 'free' },
        { number: 7, seats: 6, status: 'free' },
        { number: 8, seats: 4, status: 'free' },
    ];

    const { error: tablesError } = await supabase.from('tables').insert(tables);
    if (tablesError) {
        console.error('Ошибка при добавлении столов:', tablesError);
    } else {
        console.log('✓ Столы добавлены');
    }

    // 3. Добавляем блюда
    const menuItems = [
        { name: "Palov", price: 25000, category_id: 1, image_url: "https://images.gastronom.ru/vS3eDA6DMddFCsm2Bv0P1yuw1SOCkmLYhYTJo53SwZo/pr:recipe-cover-image/g:ce/rs:auto:0:0:0/L2Ntcy9hbGwtaW1hZ2VzLzU2OTU3OTRkLTZiYmEtNGI1YS05ZWM1LWViZDVkZWE4MGEyNy5qcGc.webp", is_available: true },
        { name: "Lag'mon", price: 22000, category_id: 1, image_url: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400", is_available: true },
        { name: "Manti", price: 20000, category_id: 1, image_url: "https://kedem.ru/photo/recipe/rnamebig/manty.jpg", is_available: true },
        { name: "Somsa", price: 6000, category_id: 1, image_url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS2oJjxm7SrAHP112gHcB5RJkLYom4AgzLlzg&s", is_available: true },
        { name: "Shashlik", price: 28000, category_id: 1, image_url: "https://grill-bbq.ru/wp-content/uploads/2024/05/shashlyk-iz-baraniny.jpg", is_available: true },
        { name: "Norin", price: 19000, category_id: 1, image_url: "https://novotours.uz/wp-content/uploads/2017/11/norin.jpg", is_available: true },
        { name: "Dimlama", price: 22000, category_id: 1, image_url: "https://i.obozrevatel.com/food/recipemain/2019/6/9/zd.jpg?size=636x424", is_available: true },
        { name: "Chuchvara", price: 18000, category_id: 1, image_url: "https://i.ytimg.com/vi/J1ybJ5jlwrQ/hq720.jpg", is_available: true },
        { name: "Sho'rva", price: 15000, category_id: 1, image_url: "https://i.ytimg.com/vi/YeRbT7xw9Ps/hq720.jpg", is_available: true },
        { name: "Sushi Set", price: 35000, category_id: 3, image_url: "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=400", is_available: true },
        { name: "Pizza Margherita", price: 28000, category_id: 2, image_url: "https://assets.tmecosys.cn/image/upload/t_web_rdp_recipe_584x480/img/recipe/ras/Assets/5802fab5-fdce-468a-a830-43e8001f5a72/Derivates/c00dc34a-e73d-42f0-a86e-e2fd967d33fe.jpg", is_available: true },
        { name: "Burger", price: 26000, category_id: 4, image_url: "https://assets.bonappetit.com/photos/5d1cb1880813410008e914fc/master/pass/Print-Summer-Smash-Burger.jpg", is_available: true },
        { name: "Pasta Carbonara", price: 24000, category_id: 2, image_url: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpS7o_fIavMfCNVTSzxOANsbf3v3-OUens6A&s", is_available: true },
        { name: "Tacos", price: 22000, category_id: 4, image_url: "https://www.thecookingtwins.com/wp-content/uploads/2025/09/authentic-mexican-ground-beef-taco-recipe-featured.webp", is_available: true },
        { name: "Coca-Cola 1L", price: 20000, category_id: 5, image_url: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400", is_available: true },
    ];

    const { error: menuError } = await supabase.from('menu_items').insert(menuItems);
    if (menuError) {
        console.error('Ошибка при добавлении блюд:', menuError);
    } else {
        console.log('✓ Блюда добавлены');
    }

    console.log('✅ База данных успешно заполнена!');
}

// Запускаем функцию
seedDatabase();