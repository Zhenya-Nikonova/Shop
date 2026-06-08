import React from 'react';

class MyOrders extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      orders: [],
      selectedOrder: null,
      loading: true
    };
  }

  componentDidMount() {
    this.loadOrders();
  }

  authHeaders() {
    return this.props.token ? { Authorization: `Bearer ${this.props.token}` } : {};
  }

  loadOrders() {
    fetch('/api/orders', {
      headers: this.authHeaders()
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          this.setState({ orders: data, loading: false });
        }
      })
      .catch((err) => {
        console.error('Failed to load orders:', err);
        this.setState({ loading: false });
      });
  }

  loadOrderDetails(orderId) {
    fetch(`/api/orders/${orderId}`, {
      headers: this.authHeaders()
    })
      .then((res) => res.json())
      .then((data) => {
        this.setState({ selectedOrder: data });
      })
      .catch((err) => {
        console.error('Failed to load order details:', err);
      });
  }

  getStatusBadge(status) {
    const statusMap = {
      'pending': { label: 'В ожидании', color: '#FFA500' },
      'processing': { label: 'Обработка', color: '#0099FF' },
      'shipped': { label: 'Отправлен', color: '#4169E1' },
      'delivered': { label: 'Доставлен', color: '#28A745' },
      'cancelled': { label: 'Отменён', color: '#DC3545' }
    };
    const status_info = statusMap[status] || { label: status, color: '#999999' };
    return (
      <span style={{
        backgroundColor: status_info.color,
        color: 'white',
        padding: '4px 8px',
        borderRadius: '4px',
        fontSize: '12px'
      }}>
        {status_info.label}
      </span>
    );
  }

  getDeliveryType(type) {
    const typeMap = {
      'pickup': 'Самовывоз',
      'cdek': 'Доставка CDEK'
    };
    return typeMap[type] || type;
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  render() {
    const { orders, selectedOrder, loading } = this.state;

    if (loading) {
      return <div className="my-orders-container">Загрузка заказов...</div>;
    }

    return (
      <div className="my-orders-container">
        <h1>Мои заказы</h1>

        {selectedOrder ? (
          <div className="order-details">
            <button 
              type="button"
              onClick={() => this.setState({ selectedOrder: null })}
              className="btn-back"
            >
              ← Вернуться к списку
            </button>

            <div className="order-detail-card">
              <h2>Заказ #{selectedOrder.id}</h2>
              <div className="detail-info">
                <div className="detail-item">
                  <label>Статус:</label>
                  <span>{this.getStatusBadge(selectedOrder.status)}</span>
                </div>
                <div className="detail-item">
                  <label>Дата создания:</label>
                  <span>{this.formatDate(selectedOrder.created_at)}</span>
                </div>
                <div className="detail-item">
                  <label>Способ доставки:</label>
                  <span>{this.getDeliveryType(selectedOrder.delivery_type)}</span>
                </div>
                {selectedOrder.address && (
                  <div className="detail-item">
                    <label>Адрес:</label>
                    <span>{selectedOrder.address}</span>
                  </div>
                )}
                <div className="detail-item">
                  <label>Сумма:</label>
                  <span className="total">{selectedOrder.total} ₽</span>
                </div>
              </div>

              <div className="order-items">
                <h3>Товары в заказе</h3>
                {selectedOrder.items && selectedOrder.items.length > 0 ? (
                  <table className="items-table">
                    <thead>
                      <tr>
                        <th>Товар</th>
                        <th>Цена</th>
                        <th>Количество</th>
                        <th>Сумма</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((item) => (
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
                ) : (
                  <p>Товары не найдены</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="orders-list">
            {orders.length === 0 ? (
              <p>У вас ещё нет заказов</p>
            ) : (
              <div className="orders-grid">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="order-card"
                    onClick={() => this.loadOrderDetails(order.id)}
                  >
                    <div className="order-header">
                      <h3>Заказ #{order.id}</h3>
                      {this.getStatusBadge(order.status)}
                    </div>
                    <div className="order-body">
                      <p><strong>Дата:</strong> {this.formatDate(order.created_at)}</p>
                      <p><strong>Доставка:</strong> {this.getDeliveryType(order.delivery_type)}</p>
                      <p><strong>Сумма:</strong> <span className="total">{order.total} ₽</span></p>
                    </div>
                    <div className="order-footer">
                      <button type="button" className="btn-details">Подробнее</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }
}

export default MyOrders;
