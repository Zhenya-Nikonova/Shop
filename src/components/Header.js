// Header.js - обновленная версия
import React, { useState, useEffect } from 'react'
import { FaShoppingCart, FaUser, FaBox, FaStore, FaBell, FaSearch, FaFilter, FaTimes, FaWarehouse } from "react-icons/fa";
import CartItem from './Cart';

const showCart = (props) => {
  const total = props.cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div>
      {props.cart.map(el => {
        return (
          <CartItem
            key={el.id}
            item={el}
            onDelete={props.onDelete}
            onQuantityChange={props.onQuantityChange}
          />
        );
      })}
      <div className='cart-total'>
        <strong>Общая сумма:</strong> {total}₽
      </div>
      <button 
        type="button" 
        className="checkout-btn"
        onClick={() => props.onTabChange('checkout')}
      >
        Оформить заказ
      </button>
    </div>
  )
}

const showNothing = () => {
  return <div className='empty'>
    <p>Корзина пуста</p>
  </div>
}

export default function Header(props) {
  let [cartOpen, setCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  
  // Состояния для динамических категорий
  const [attributeCategories, setAttributeCategories] = useState([]);
  const [brandCategories, setBrandCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  
  const [filters, setFilters] = useState({
    attribute_category: 'all',
    brand_category: 'all',
    min_price: '',
    max_price: '',
    sort: ''
  });

  
useEffect(() => {
  loadCategories();
}, [props.refreshTrigger]);

  // Функция для загрузки категорий из API
  const loadCategories = () => {
    setLoadingCategories(true);
    fetch('/api/items')
      .then((res) => res.json())
      .then((items) => {
        if (Array.isArray(items)) {
          // Получаем уникальные значения для attribute_category
          const attributes = [...new Set(
            items.map((i) => i.attribute_category)
              .filter(Boolean)
          )];
          
          // Получаем уникальные значения для brand_category
          const brands = [...new Set(
            items.map((i) => i.brand_category)
              .filter(Boolean)
          )];
          
          setAttributeCategories(attributes);
          setBrandCategories(brands);
        }
      })
      .catch((err) => {
        console.error('Failed to load categories:', err);
      })
      .finally(() => {
        setLoadingCategories(false);
      });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      props.onSearch(searchQuery);
      if (props.currentTab !== 'shop') {
        props.onTabChange('shop');
      }
    }
  };

  const handleClearSearch = () => {
    setSearchQuery('');
    props.onClearSearch();
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const applyFilters = () => {
    const filterParams = [];
    
    if (filters.attribute_category && filters.attribute_category !== 'all') {
      filterParams.push(`attribute_category=${filters.attribute_category}`);
    }
    if (filters.brand_category && filters.brand_category !== 'all') {
      filterParams.push(`brand_category=${filters.brand_category}`);
    }
    if (filters.min_price) {
      filterParams.push(`min_price=${filters.min_price}`);
    }
    if (filters.max_price) {
      filterParams.push(`max_price=${filters.max_price}`);
    }
    if (filters.sort) {
      filterParams.push(`sort=${filters.sort}`);
    }
    
    props.onFilterChange(filterParams.join('&'));
    setFiltersOpen(false);
    
    if (props.currentTab !== 'shop') {
      props.onTabChange('shop');
    }
  };

  const clearFilters = () => {
    setFilters({
      attribute_category: 'all',
      brand_category: 'all',
      min_price: '',
      max_price: '',
      sort: ''
    });
    props.onFilterChange('');
  };

  const getActiveFiltersCount = () => {
    let count = 0;
    if (filters.attribute_category !== 'all') count++;
    if (filters.brand_category !== 'all') count++;
    if (filters.min_price) count++;
    if (filters.max_price) count++;
    if (filters.sort) count++;
    return count;
  };

  return (
    <header>
      <div className="header-top">
        <div className="logo-search">
          <span className='logo' onClick={() => props.onTabChange('shop')}>
            Магазин игровой атрибутики
          </span>
          
          <div className="search-filters-wrapper">
            <form className="search-bar" onSubmit={handleSearch}>
              <input 
                type="text" 
                placeholder="Поиск товаров..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button 
                  type="button" 
                  className="search-clear"
                  onClick={handleClearSearch}
                >
                  <FaTimes />
                </button>
              )}
              <button type="submit">
                <FaSearch /> Найти
              </button>
            </form>

            <div className="filters-dropdown">
              <button 
                className={`filters-toggle ${getActiveFiltersCount() > 0 ? 'active' : ''}`}
                onClick={() => setFiltersOpen(!filtersOpen)}
              >
                <FaFilter /> 
                Фильтры
                {getActiveFiltersCount() > 0 && (
                  <span className="filters-count">{getActiveFiltersCount()}</span>
                )}
              </button>

              {filtersOpen && (
                <div className="filters-panel">
                  <div className="filters-header">
                    <h3>Фильтры</h3>
                    <button onClick={() => setFiltersOpen(false)} className="close-filters">
                      <FaTimes />
                    </button>
                  </div>

                  <div className="filter-group">
                    <label>Категория товара</label>
                    <select 
                      name="attribute_category" 
                      value={filters.attribute_category}
                      onChange={handleFilterChange}
                    >
                      <option value="all">Все категории</option>
                      {loadingCategories ? (
                        <option disabled>Загрузка...</option>
                      ) : (
                        attributeCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="filter-group">
                    <label>Бренд (Игра)</label>
                    <select 
                      name="brand_category" 
                      value={filters.brand_category}
                      onChange={handleFilterChange}
                    >
                      <option value="all">Все бренды</option>
                      {loadingCategories ? (
                        <option disabled>Загрузка...</option>
                      ) : (
                        brandCategories.map((brand) => (
                          <option key={brand} value={brand}>
                            {brand}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  <div className="filter-group">
                    <label>Цена</label>
                    <div className="price-range">
                      <input
                        type="number"
                        name="min_price"
                        placeholder="От"
                        value={filters.min_price}
                        onChange={handleFilterChange}
                      />
                      <span>-</span>
                      <input
                        type="number"
                        name="max_price"
                        placeholder="До"
                        value={filters.max_price}
                        onChange={handleFilterChange}
                      />
                    </div>
                  </div>

                  <div className="filter-group">
                    <label>Сортировка</label>
                    <select 
                      name="sort" 
                      value={filters.sort}
                      onChange={handleFilterChange}
                    >
                      <option value="">По умолчанию</option>
                      <option value="price_asc">Цена: по возрастанию</option>
                      <option value="price_desc">Цена: по убыванию</option>
                      <option value="name_asc">Название: А-Я</option>
                      <option value="name_desc">Название: Я-А</option>
                    </select>
                  </div>

                  <div className="filters-actions">
                    <button onClick={clearFilters} className="clear-filters-btn">
                      Сбросить все
                    </button>
                    <button onClick={applyFilters} className="apply-filters-btn">
                      Применить
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
        
        <div className="header-actions" style={{ position: 'relative' }}>
          {props.isAuthenticated && !props.isAdmin ? (
            <FaShoppingCart 
              onClick={() => setCartOpen(!cartOpen)} 
              className={`shopping-cart ${cartOpen && 'active'}`}
            />
          ) : (
            <div className='login-reminder'></div>
          )}
          
          {cartOpen && props.isAuthenticated && !props.isAdmin && (
            <div className='cart'>
              {props.cart.length > 0 ? 
                showCart(props) : showNothing()}
            </div>
          )}
        </div>
      </div>

      {props.isAuthenticated && (
        <nav className="header-nav">
          <button 
            className={`nav-tab ${props.currentTab === 'shop' ? 'active' : ''}`}
            onClick={() => props.onTabChange('shop')}
          >
            <FaStore /> Магазин
          </button>
          
          {!props.isAdmin && (
            <>
              <button 
                className={`nav-tab ${props.currentTab === 'orders' ? 'active' : ''}`}
                onClick={() => props.onTabChange('orders')}
              >
                <FaBox /> Мои заказы
              </button>
            </>
          )}
          
          <button 
            className={`nav-tab ${props.currentTab === 'profile' ? 'active' : ''}`}
            onClick={() => props.onTabChange('profile')}
          >
            <FaUser /> Профиль
          </button>
          
          <button 
            className={`nav-tab ${props.currentTab === 'notifications' ? 'active' : ''}`}
            onClick={() => props.onTabChange('notifications')}
          >
            <FaBell /> Уведомления
          </button>
          
          {(props.isAdmin || props.isManager) && (
            <button 
              className={`nav-tab ${props.currentTab === 'admin-orders' ? 'active' : ''}`}
              onClick={() => props.onTabChange('admin-orders')}
            >
              <FaBox /> Управление заказами
            </button>
          )}
          
          {props.isAdmin && (
            <button 
              className={`nav-tab ${props.currentTab === 'warehouse' ? 'active' : ''}`}
              onClick={() => props.onTabChange('warehouse')}
            >
              <FaWarehouse /> Склад
            </button>
          )}
        </nav>
      )}

     
    </header>
  )
}