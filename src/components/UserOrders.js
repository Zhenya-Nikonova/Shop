import React from 'react';

class UserOrders extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      orders: [],
      selectedOrder: null,
      loading: true,
      message: '',
      messageType: ''
    };
  }

  componentDidMount() {
    this.loadOrders();
  }

  authHeaders() {
    return this.props.token ? { Authorization: `Bearer ${this.props.token}` } : {};
  }

  loadOrders() {
    fetch('/api/admin/orders', {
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
        this.setState({ loading: false, message: 'Ошибка загрузки заказов', messageType: 'error' });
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

  handleStatusChange(orderId, newStatus) {
    fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...this.authHeaders()
      },
      body: JSON.stringify({ status: newStatus })
    })
      .then((res) => res.json().then((data) => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
          this.setState({ message: data.error || 'Ошибка обновления', messageType: 'error' });
          return;
        }

        // Update orders list
        const updatedOrders = this.state.orders.map((order) =>
          order.id === orderId ? { ...order, status: newStatus } : order
        );

        this.setState({
          orders: updatedOrders,
          selectedOrder: { ...this.state.selectedOrder, status: newStatus },
          message: 'Статус заказа обновлён',
          messageType: 'success'
        });

        setTimeout(() => {
          this.setState({ message: '', messageType: '' });
        }, 3000);
      })
      .catch((err) => {
        console.error('Failed to update order:', err);
        this.setState({ message: 'Ошибка при обновлении статуса', messageType: 'error' });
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

  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  render() {
    const { orders, selectedOrder, loading, message, messageType } = this.state;

    if (loading) {
      return <div className="admin-orders-container">Загрузка заказов...</div>;
    }

    return (
      <div className="admin-orders-container">
        <h1>Заказы пользователей</h1>

        {message && <div className={`message ${messageType}`}>{message}</div>}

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
                  <div className="status-selector">
                    {this.getStatusBadge(selectedOrder.status)}
                    {this.props.isManager ? (
                      <select
                        value={selectedOrder.status}
                        onChange={(e) => this.handleStatusChange(selectedOrder.id, e.target.value)}
                        className="status-select"
                      >
                        <option value="pending">В ожидании</option>
                        <option value="processing">Обработка</option>
                        <option value="shipped">Отправлен</option>
                        <option value="delivered">Доставлен</option>
                        <option value="cancelled">Отменён</option>
                      </select>
                    ) : (
                      <span className="status-view-only">Только просмотр</span>
                    )}
                  </div>
                </div>
                <div className="detail-item">
                  <label>Пользователь:</label>
                  <span>{selectedOrder.username}</span>
                </div>
                <div className="detail-item">
                  <label>Дата создания:</label>
                  <span>{this.formatDate(selectedOrder.created_at)}</span>
                </div>
                <div className="detail-item">
                  <label>Способ доставки:</label>
                  <span>{selectedOrder.delivery_type === 'pickup' ? 'Самовывоз' : 'Доставка CDEK'}</span>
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
              <p>Заказов не найдено</p>
            ) : (
              <table className="admin-orders-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Пользователь</th>
                    <th>Дата</th>
                    <th>Способ доставки</th>
                    <th>Сумма</th>
                    <th>Статус</th>
                    <th>Действие</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>#{order.id}</td>
                      <td>{order.username}</td>
                      <td>{this.formatDate(order.created_at)}</td>
                      <td>{order.delivery_type === 'pickup' ? 'Самовывоз' : 'CDEK'}</td>
                      <td>{order.total} ₽</td>
                      <td>{this.getStatusBadge(order.status)}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-details"
                          onClick={() => this.loadOrderDetails(order.id)}
                        >
                          Подробнее
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    );
  }
}

export default UserOrders;
