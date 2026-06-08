import React from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Items from "./components/Items";
import Profile from "./components/Profile";
import MyOrders from "./components/MyOrders";
import OrderCheckout from "./components/OrderCheckout";
import Notifications from "./components/Notifications";
import UserOrders from "./components/UserOrders";
import Warehouse from "./components/Warehouse";
import About from "./components/About";
import Services from "./components/Services";
import Contacts from "./components/Contacts";
import Map from "./components/Map";
import Privacy from "./components/Privacy";
import AIAssistant from "./components/AIAssistant";

class App extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      cart: [],
      items: [],
      category: 'all',
      selectedItem: null,
      currentTab: 'shop',
      auth: {
        token: '',
        username: '',
        role: ''
      },
      login: {
        username: '',
        password: ''
      },
      register: {
        username: '',
        password: '',
        passwordConfirm: ''
      },
      loginError: '',
      registerError: '',
      isRegisterMode: false,
      filterParams: '',
      searchQuery: '',
      adminForm: {
        title: '',
        desc: '',
        category: '',
        price: '',
        image: ''
      },
      adminEditId: null,
      adminMessage: ''
    };
    this.addToCart = this.addToCart.bind(this);
    this.deleteCartItem = this.deleteCartItem.bind(this);
    this.updateCartQuantity = this.updateCartQuantity.bind(this);
    this.loadItems = this.loadItems.bind(this);
    this.loadCart = this.loadCart.bind(this);
    this.setCategory = this.setCategory.bind(this);
    this.selectItem = this.selectItem.bind(this);
    this.handleLogin = this.handleLogin.bind(this);
    this.handleLogout = this.handleLogout.bind(this);
    this.handleLoginChange = this.handleLoginChange.bind(this);
    this.handleAdminInputChange = this.handleAdminInputChange.bind(this);
    this.handleAddItem = this.handleAddItem.bind(this);
    this.handleEditItem = this.handleEditItem.bind(this);
    this.handleCancelEdit = this.handleCancelEdit.bind(this);
    this.handleRegisterChange = this.handleRegisterChange.bind(this);
    this.handleRegister = this.handleRegister.bind(this);
    this.toggleRegisterMode = this.toggleRegisterMode.bind(this);
    this.setTab = this.setTab.bind(this);
    this.handleFilterChange = this.handleFilterChange.bind(this);
    this.handleSearch = this.handleSearch.bind(this);
    this.handleClearSearch = this.handleClearSearch.bind(this);
    this.refreshCategories = this.refreshCategories.bind(this);
  }

  componentDidMount() {
    this.loadItems();
  }

  componentDidUpdate(prevProps, prevState) {
    if (this.state.auth.token && this.state.auth.token !== prevState.auth.token) {
      this.loadCart();
    }
  }

  authHeaders() {
    return this.state.auth.token
      ? { Authorization: `Bearer ${this.state.auth.token}` }
      : {};
  }

  loadItems() {
    let url = '/api/items';
    const params = [];
    
    if (this.state.filterParams) {
      params.push(this.state.filterParams);
    }
    
    if (this.state.searchQuery) {
      params.push(`search=${encodeURIComponent(this.state.searchQuery)}`);
    }
    
    if (params.length > 0) {
      url += '?' + params.join('&');
    }
    
    fetch(url)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          this.setState({ items: data });
        }
      })
      .catch((err) => {
        console.error('Failed to load items from API:', err);
      });
  }

  loadCart() {
    if (!this.state.auth.token) {
      this.setState({ cart: [] });
      return;
    }

    fetch('/api/cart', {
      headers: {
        ...this.authHeaders()
      }
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          this.setState({ cart: data });
        }
      })
      .catch((err) => {
        console.error('Failed to load cart from API:', err);
      });
  }

  addToCart(item) {
    if (!this.state.auth.token) {
      this.setState({ loginError: 'Войдите, чтобы добавить товар в корзину' });
      return;
    }

    fetch('/api/cart', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.authHeaders()
      },
      body: JSON.stringify({ itemId: item.id })
    })
      .then((res) => res.json())
      .then((cartItem) => {
        if (cartItem && cartItem.id) {
          this.setState((prevState) => {
            const existingIndex = prevState.cart.findIndex((el) => el.item_id === cartItem.item_id);
            if (existingIndex >= 0) {
              const cart = [...prevState.cart];
              cart[existingIndex] = cartItem;
              return { cart };
            }
            return { cart: [...prevState.cart, cartItem] };
          });
        }
      })
      .catch((err) => {
        console.error('Failed to add to cart:', err);
      });
  }

  updateCartQuantity(id, delta) {
    if (!this.state.auth.token) return;

    fetch(`/api/cart/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...this.authHeaders()
      },
      body: JSON.stringify({ delta })
    })
      .then((res) => res.json())
      .then((updated) => {
        if (updated.success) {
          this.setState((prevState) => ({ cart: prevState.cart.filter((el) => el.id !== id) }));
          return;
        }

        if (updated && updated.id) {
          this.setState((prevState) => {
            const cart = prevState.cart.map((el) => (el.id === updated.id ? updated : el));
            return { cart };
          });
        }
      })
      .catch((err) => {
        console.error('Failed to update cart quantity:', err);
      });
  }

  deleteCartItem(id) {
    if (!this.state.auth.token) return;

    fetch(`/api/cart/${id}`, {
      method: 'DELETE',
      headers: {
        ...this.authHeaders()
      }
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to delete cart item');
        this.setState({ cart: this.state.cart.filter((el) => el.id !== id) });
      })
      .catch((err) => {
        console.error('Failed to delete cart item:', err);
      });
  }

  setCategory(category) {
    this.setState({ category, selectedItem: null });
  }

  selectItem(item) {
    this.setState({ selectedItem: item });
  }

  refreshCategories() {
    this.setState({ refreshTrigger: Date.now() });
  }

  handleLogin(e) {
    e.preventDefault();
    this.setState({ loginError: '' });

    fetch('/api/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(this.state.login)
    })
      .then((res) => res.json().then((body) => ({ status: res.status, body })))
      .then(({ status, body }) => {
        if (status !== 200) {
          this.setState({ loginError: body.error || 'Ошибка входа' });
          return;
        }
        this.setState({
          auth: {
            token: body.token,
            username: body.username,
            role: body.role
          },
          login: { username: '', password: '' },
          loginError: '',
          isRegisterMode: false
        });
      })
      .catch((err) => {
        console.error('Failed to login:', err);
        this.setState({ loginError: 'Ошибка входа' });
      });
  }

  handleRegisterChange(e) {
    const { name, value } = e.target;
    this.setState((prevState) => ({
      register: {
        ...prevState.register,
        [name]: value
      },
      registerError: ''
    }));
  }

  handleRegister(e) {
    e.preventDefault();
    this.setState({ registerError: '' });

    fetch('/api/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(this.state.register)
    })
      .then((res) => res.json().then((body) => ({ status: res.status, body })))
      .then(({ status, body }) => {
        if (status !== 201) {
          this.setState({ registerError: body.error || 'Ошибка регистрации' });
          return;
        }
        this.setState({
          auth: {
            token: body.token,
            username: body.username,
            role: body.role
          },
          register: { username: '', password: '', passwordConfirm: '' },
          registerError: '',
          isRegisterMode: false
        });
      })
      .catch((err) => {
        console.error('Failed to register:', err);
        this.setState({ registerError: 'Ошибка регистрации' });
      });
  }

  toggleRegisterMode() {
    this.setState((prevState) => ({
      isRegisterMode: !prevState.isRegisterMode,
      loginError: '',
      registerError: '',
      login: { username: '', password: '' },
      register: { username: '', password: '', passwordConfirm: '' }
    }));
  }

  handleLogout() {
    this.setState({
      auth: { token: '', username: '', role: '' },
      cart: [],
      adminMessage: '',
      searchQuery: ''
    });
    this.loadItems();
  }

  handleLoginChange(e) {
    const { name, value } = e.target;
    this.setState((prevState) => ({
      login: {
        ...prevState.login,
        [name]: value
      }
    }));
  }

  handleAdminInputChange(e) {
    const { name, value, type, files } = e.target;
    
    if (type === 'file') {
      this.setState((prevState) => ({
        adminForm: {
          ...prevState.adminForm,
          imageFile: files[0] || null
        },
        adminMessage: ''
      }));
    } else {
      this.setState((prevState) => ({
        adminForm: {
          ...prevState.adminForm,
          [name]: value
        },
        adminMessage: ''
      }));
    }
  }

  handleEditItem(item) {
    this.setState({
      adminEditId: item.id,
      adminForm: {
        title: item.title,
        desc: item.desc,
        attribute_category: item.attribute_category || '',
        brand_category: item.brand_category || '',
        price: item.price,
        image: item.image || ''
      },
      adminMessage: ''
    });
  }

  handleCancelEdit() {
    this.setState({
      adminEditId: null,
      adminForm: { title: '', desc: '', attribute_category: '', brand_category: '', price: '', imageFile: null },
      adminMessage: ''
    });
  }

  setTab(tab) {
    this.setState({ currentTab: tab });
  }

  handleFilterChange(params) {
    this.setState({ filterParams: params }, () => {
      this.loadItems();
    });
  }

  handleSearch(query) {
    this.setState({ searchQuery: query }, () => {
      this.loadItems();
    });
  }

  handleClearSearch() {
    this.setState({ searchQuery: '' }, () => {
      this.loadItems();
    });
  }

  handleAddItem(e) {
    e.preventDefault();
    const { title, desc, category, price, imageFile } = this.state.adminForm;
    const { adminEditId } = this.state;
    this.setState({ adminMessage: '' });

    if (!title || !desc || price === undefined) {
      this.setState({ adminMessage: 'Заполните все обязательные поля' });
      return;
    }

    const processItem = (imagePath) => {
      const isUpdate = Boolean(adminEditId);
      const url = isUpdate ? `/api/items/${adminEditId}` : '/api/items';
      const method = isUpdate ? 'PATCH' : 'POST';

      fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...this.authHeaders()
        },
        body: JSON.stringify({ 
          title, 
          desc, 
          category, 
          attribute_category: this.state.adminForm.attribute_category, 
          brand_category: this.state.adminForm.brand_category, 
          price, 
          image: imagePath 
        })
      })
        .then((res) => res.json().then((body) => ({ status: res.status, body })))
        .then(({ status, body }) => {
          if (status !== 201 && status !== 200) {
            this.setState({ adminMessage: body.error || 'Не удалось сохранить товар' });
            return;
          }

          if (isUpdate) {
            this.setState((prevState) => ({
              items: prevState.items.map((item) => (item.id === body.id ? body : item)),
              adminEditId: null,
              adminForm: { title: '', desc: '', attribute_category: '', brand_category: '', price: '', imageFile: null },
              adminMessage: 'Товар обновлён успешно'
            }));
          } else {
            this.setState((prevState) => ({
              items: [...prevState.items, body],
              adminForm: { title: '', desc: '', attribute_category: '', brand_category: '', price: '', imageFile: null },
              adminMessage: 'Товар добавлен успешно'
            }));
          }
        })
        .catch((err) => {
          console.error('Failed to add item:', err);
          this.setState({ adminMessage: 'Ошибка сохранения товара' });
        });
    };

    if (imageFile) {
      const formData = new FormData();
      formData.append('image', imageFile);

      fetch('/api/upload', {
        method: 'POST',
        headers: {
          ...this.authHeaders()
        },
        body: formData
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.path) {
            processItem(data.path);
          } else {
            this.setState({ adminMessage: 'Ошибка загрузки изображения' });
          }
        })
        .catch((err) => {
          console.error('Failed to upload image:', err);
          this.setState({ adminMessage: 'Ошибка загрузки изображения' });
        });
    } else {
      const existingImage = (adminEditId && this.state.items.find(i => i.id === adminEditId)?.image) || '';
      processItem(existingImage);
    }
  }

  render() {
    const { currentTab, searchQuery } = this.state;
    const isAuthenticated = Boolean(this.state.auth.token);
    const isAdmin = this.state.auth.role === 'admin';
    const isManager = this.state.auth.role === 'manager';
    const token = this.state.auth.token;

    return (
      <div className="wrapper">
        <Header
          cart={this.state.cart}
          onDelete={this.deleteCartItem}
          onQuantityChange={this.updateCartQuantity}
          isAuthenticated={isAuthenticated}
          isAdmin={isAdmin}
          isManager={isManager}
          onTabChange={this.setTab}
          currentTab={currentTab}
          username={this.state.auth.username}
          onSearch={this.handleSearch}
          onClearSearch={this.handleClearSearch}
          onFilterChange={this.handleFilterChange}
          refreshTrigger={this.state.refreshTrigger}
        />

        {/* Auth Panel */}
        <section className="auth-panel">
          {isAuthenticated ? (
            <div className="user-info">
              <span>Привет, {this.state.auth.username}!</span>
              <button type="button" onClick={this.handleLogout}>Выйти</button>
            </div>
          ) : this.state.isRegisterMode ? (
            <form className="login-form" onSubmit={this.handleRegister}>
              <h2>Регистрация</h2>
              <label>
                Логин
                <input
                  type="text"
                  name="username"
                  value={this.state.register.username}
                  onChange={this.handleRegisterChange}
                />
              </label>
              <label>
                Пароль
                <input
                  type="password"
                  name="password"
                  value={this.state.register.password}
                  onChange={this.handleRegisterChange}
                />
              </label>
              <label>
                Повторите пароль
                <input
                  type="password"
                  name="passwordConfirm"
                  value={this.state.register.passwordConfirm}
                  onChange={this.handleRegisterChange}
                />
              </label>
              <button type="submit">Зарегистрироваться</button>
              {this.state.registerError && <div className="error-message">{this.state.registerError}</div>}
              <div className="auth-toggle">
                <span>Уже есть аккаунт? </span>
                <button type="button" onClick={this.toggleRegisterMode} className="link-button">Войти</button>
              </div>
            </form>
          ) : (
            <form className="login-form" onSubmit={this.handleLogin}>
              <h2>Вход в кабинет</h2>
              <label>
                Логин
                <input
                  type="text"
                  name="username"
                  value={this.state.login.username}
                  onChange={this.handleLoginChange}
                />
              </label>
              <label>
                Пароль
                <input
                  type="password"
                  name="password"
                  value={this.state.login.password}
                  onChange={this.handleLoginChange}
                />
              </label>
              <button type="submit">Войти</button>
              {this.state.loginError && <div className="error-message">{this.state.loginError}</div>}
              <div className="auth-toggle">
                <span>Нет аккаунта? </span>
                <button type="button" onClick={this.toggleRegisterMode} className="link-button">Зарегистрироваться</button>
              </div>
            </form>
          )}
        </section>

        {/* Main Content based on Tab */}
        {!isAuthenticated && !['shop', 'about', 'services', 'contacts', 'map', 'privacy'].includes(currentTab) && (
          <div className="auth-required">
            <p>Войдите в систему для доступа к этому разделу</p>
          </div>
        )}

        {/* Shop Content */}
        {currentTab === 'shop' && (
          <>
            {searchQuery && (
              <div className="search-info">
                <p>Результаты поиска: "{searchQuery}"</p>
                <button onClick={this.handleClearSearch} className="clear-search-btn">
                  Очистить поиск
                </button>
              </div>
            )}

            {!isAuthenticated && (
              <div className="login-warning">Войдите, чтобы иметь доступ к корзине.</div>
            )}

            <Items
              items={this.state.items}
              onAdd={isAuthenticated && !isAdmin ? this.addToCart : undefined}
              onSelect={this.selectItem}
              isAdmin={isAdmin}
              onEdit={isAdmin ? this.handleEditItem : undefined}
            />
          </>
        )}

        {/* Profile */}
        {isAuthenticated && currentTab === 'profile' && (
          <Profile token={this.state.auth.token} />
        )}

        {/* My Orders */}
        {isAuthenticated && currentTab === 'orders' && (
          <MyOrders token={this.state.auth.token} />
        )}

        {/* Checkout */}
        {isAuthenticated && currentTab === 'checkout' && (
          <OrderCheckout 
            token={this.state.auth.token} 
            cart={this.state.cart}
            onOrderSuccess={() => this.setTab('orders')}
          />
        )}

        {/* Notifications */}
        {isAuthenticated && currentTab === 'notifications' && (
          <Notifications token={this.state.auth.token} />
        )}

        {/* Admin Orders */}
        {(isAdmin || isManager) && currentTab === 'admin-orders' && (
          <UserOrders token={this.state.auth.token} isManager={isManager} />
        )}

        {/* Warehouse */}
        {isAdmin && currentTab === 'warehouse' && (
          <Warehouse token={this.state.auth.token} />
        )}

        {/* Info Pages */}
        {currentTab === 'about' && <About />}
        {currentTab === 'services' && <Services />}
        {currentTab === 'contacts' && <Contacts />}
        {currentTab === 'map' && <Map />}
        {currentTab === 'privacy' && <Privacy />}

        <Footer onTabChange={this.setTab} />

        {/* AI Assistant - только для авторизованных пользователей */}
        {isAuthenticated && <AIAssistant token={token} />}
      </div>
    );
  }
}

export default App;