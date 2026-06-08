import React from 'react';

class OrderCheckout extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      cart: this.props.cart || [],
      delivery_type: 'pickup',
      address: '',
      message: '',
      messageType: '',
      isProcessing: false
    };
  }

  componentDidUpdate(prevProps) {
    if (this.props.cart !== prevProps.cart) {
      this.setState({ cart: this.props.cart });
    }
  }

  authHeaders() {
    return this.props.token ? { Authorization: `Bearer ${this.props.token}` } : {};
  }

  calculateTotal() {
    return this.state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  }

  handleDeliveryChange(e) {
    this.setState({
      delivery_type: e.target.value,
      message: ''
    });
  }

  handleAddressChange(e) {
    this.setState({
      address: e.target.value,
      message: ''
    });
  }

  handleCreateOrder(e) {
    e.preventDefault();

    const { delivery_type, address, cart } = this.state;

    if (cart.length === 0) {
      this.setState({ message: 'Корзина пуста', messageType: 'error' });
      return;
    }

    if (delivery_type === 'cdek' && !address) {
      this.setState({ message: 'Укажите адрес для доставки CDEK', messageType: 'error' });
      return;
    }

    this.setState({ isProcessing: true, message: '' });

    const orderItems = cart.map((item) => ({
      item_id: item.item_id,
      quantity: item.quantity
    }));

    fetch('/api/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.authHeaders()
      },
      body: JSON.stringify({
        delivery_type,
        address: delivery_type === 'cdek' ? address : '',
        items: orderItems
      })
    })
      .then((res) => res.json().then((data) => ({ status: res.status, data })))
      .then(({ status, data }) => {
        this.setState({ isProcessing: false });

        if (status !== 201) {
          this.setState({ message: data.error || 'Ошибка создания заказа', messageType: 'error' });
          return;
        }

        this.setState({
          message: 'Заказ успешно создан! Перенаправляем...', 
          messageType: 'success'
        });

        // Clear cart
        this.setState({ cart: [] });

        // Navigate to MyOrders
        setTimeout(() => {
          this.props.onOrderSuccess && this.props.onOrderSuccess();
        }, 1500);
      })
      .catch((err) => {
        console.error('Failed to create order:', err);
        this.setState({
          message: 'Ошибка при создании заказа',
          messageType: 'error',
          isProcessing: false
        });
      });
  }

  render() {
    const { cart, delivery_type, address, message, messageType, isProcessing } = this.state;
    const total = this.calculateTotal();

    return (
      <div className="checkout-container">
        <h1>Оформление заказа</h1>

        {message && <div className={`message ${messageType}`}>{message}</div>}

        <div className="checkout-content">
          <div className="checkout-items">
            <h2>Товары в заказе</h2>
            {cart.length === 0 ? (
              <p>Корзина пуста</p>
            ) : (
              <table className="checkout-table">
                <thead>
                  <tr>
                    <th>Товар</th>
                    <th>Цена</th>
                    <th>Количество</th>
                    <th>Сумма</th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.id}>
                      <td>
                        {item.image && <img src={item.image} alt={item.title} className="item-thumb" />}
                        {item.title}
                      </td>
                      <td>{item.price} ₽</td>
                      <td>{item.quantity}</td>
                      <td>{item.price * item.quantity} ₽</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="checkout-total">
              <strong>Итого: {total} ₽</strong>
            </div>
          </div>

          <div className="checkout-form">
            <h2>Детали заказа</h2>
            <form onSubmit={(e) => this.handleCreateOrder(e)}>
              <div className="form-group">
                <label>Способ получения</label>
                <div className="radio-group">
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="delivery_type"
                      value="pickup"
                      checked={delivery_type === 'pickup'}
                      onChange={(e) => this.handleDeliveryChange(e)}
                    />
                    Самовывоз
                  </label>
                  <label className="radio-label">
                    <input
                      type="radio"
                      name="delivery_type"
                      value="cdek"
                      checked={delivery_type === 'cdek'}
                      onChange={(e) => this.handleDeliveryChange(e)}
                    />
                    Доставка CDEK
                  </label>
                </div>
              </div>

              {delivery_type === 'cdek' && (
                <div className="form-group">
                  <label>
                    Адрес доставки
                    <textarea
                      value={address}
                      onChange={(e) => this.handleAddressChange(e)}
                      placeholder="Введите адрес доставки"
                      rows="3"
                      required
                    />
                  </label>
                </div>
              )}

              <div className="form-group info-box">
                <p><strong>Способ получения:</strong> {delivery_type === 'pickup' ? 'Самовывоз' : 'Доставка CDEK'}</p>
                {delivery_type === 'cdek' && address && <p><strong>Адрес:</strong> {address}</p>}
                <p><strong>Сумма:</strong> <span className="total">{total} ₽</span></p>
              </div>

              <button
                type="submit"
                className="btn-primary"
                disabled={isProcessing || cart.length === 0}
              >
                {isProcessing ? 'Обработка...' : 'Создать заказ'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }
}

export default OrderCheckout;
