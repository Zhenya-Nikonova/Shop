import React from 'react';

class Notifications extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      notifications: [],
      loading: true
    };
  }

  componentDidMount() {
    this.loadNotifications();
    this.interval = setInterval(() => this.loadNotifications(), 30000); // Reload every 30 seconds
  }

  componentWillUnmount() {
    if (this.interval) {
      clearInterval(this.interval);
    }
  }

  authHeaders() {
    return this.props.token ? { Authorization: `Bearer ${this.props.token}` } : {};
  }

  loadNotifications() {
    fetch('/api/notifications', {
      headers: this.authHeaders()
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          this.setState({ notifications: data, loading: false });
        }
      })
      .catch((err) => {
        console.error('Failed to load notifications:', err);
        this.setState({ loading: false });
      });
  }

  getStatusColor(status) {
    const colorMap = {
      'pending': '#FFA500',
      'processing': '#0099FF',
      'shipped': '#4169E1',
      'delivered': '#28A745',
      'cancelled': '#DC3545'
    };
    return colorMap[status] || '#999999';
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return date.toLocaleDateString('ru-RU');
    } else if (hours > 0) {
      return `${hours} ч назад`;
    } else if (minutes > 0) {
      return `${minutes} мин назад`;
    } else {
      return 'только что';
    }
  }

  render() {
    const { notifications, loading } = this.state;

    if (loading) {
      return <div className="notifications-container">Загрузка уведомлений...</div>;
    }

    return (
      <div className="notifications-container">
        <h1>Уведомления</h1>

        {notifications.length === 0 ? (
          <div className="no-notifications">
            <p>У вас пока нет уведомлений</p>
          </div>
        ) : (
          <div className="notifications-list">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className="notification-item"
                style={{ borderLeftColor: this.getStatusColor(notification.status) }}
              >
                <div className="notification-header">
                  <h3>Заказ #{notification.order_id}</h3>
                  <span className="notification-date">{this.formatDate(notification.created_at)}</span>
                </div>
                <div className="notification-body">
                  <p>{notification.message}</p>
                </div>
                <div className="notification-footer">
                  <span
                    className="status-badge"
                    style={{ backgroundColor: this.getStatusColor(notification.status) }}
                  >
                    {this.getStatusLabel(notification.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  getStatusLabel(status) {
    const labels = {
      'pending': 'В ожидании',
      'processing': 'Обработка',
      'shipped': 'Отправлен',
      'delivered': 'Доставлен',
      'cancelled': 'Отменён'
    };
    return labels[status] || status;
  }
}

export default Notifications;
