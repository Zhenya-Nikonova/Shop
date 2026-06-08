import React from 'react';

class Profile extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      user: null,
      editing: false,
      form: {
        full_name: '',
        email: '',
        phone: ''
      },
      passwordForm: {
        oldPassword: '',
        newPassword: '',
        confirmPassword: ''
      },
      changingPassword: false,
      message: '',
      messageType: '' // 'success' or 'error'
    };
  }

  componentDidMount() {
    this.loadProfile();
  }

  authHeaders() {
    return this.props.token ? { Authorization: `Bearer ${this.props.token}` } : {};
  }

  loadProfile() {
    fetch('/api/profile', {
      headers: this.authHeaders()
    })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.id) {
          this.setState({
            user: data,
            form: {
              full_name: data.full_name || '',
              email: data.email || '',
              phone: data.phone || ''
            }
          });
        }
      })
      .catch((err) => {
        console.error('Failed to load profile:', err);
        this.setState({ message: 'Ошибка загрузки профиля', messageType: 'error' });
      });
  }

  handleFormChange(e) {
    const { name, value } = e.target;
    this.setState((prevState) => ({
      form: {
        ...prevState.form,
        [name]: value
      },
      message: ''
    }));
  }

  handlePasswordChange(e) {
    const { name, value } = e.target;
    this.setState((prevState) => ({
      passwordForm: {
        ...prevState.passwordForm,
        [name]: value
      },
      message: ''
    }));
  }

  handleSaveProfile(e) {
    e.preventDefault();
    this.setState({ message: '' });

    fetch('/api/profile', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...this.authHeaders()
      },
      body: JSON.stringify(this.state.form)
    })
      .then((res) => res.json().then((data) => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
          this.setState({ message: data.error || 'Ошибка сохранения', messageType: 'error' });
          return;
        }
        this.setState({
          user: data,
          editing: false,
          message: 'Профиль успешно обновлён',
          messageType: 'success'
        });
      })
      .catch((err) => {
        console.error('Failed to save profile:', err);
        this.setState({ message: 'Ошибка сохранения профиля', messageType: 'error' });
      });
  }

  handleChangePassword(e) {
    e.preventDefault();
    const { oldPassword, newPassword, confirmPassword } = this.state.passwordForm;

    if (!oldPassword || !newPassword || !confirmPassword) {
      this.setState({ message: 'Все поля обязательны', messageType: 'error' });
      return;
    }

    if (newPassword !== confirmPassword) {
      this.setState({ message: 'Новые пароли не совпадают', messageType: 'error' });
      return;
    }

    this.setState({ message: '' });

    fetch('/api/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.authHeaders()
      },
      body: JSON.stringify({ oldPassword, newPassword, confirmPassword })
    })
      .then((res) => res.json().then((data) => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
          this.setState({ message: data.error || 'Ошибка изменения пароля', messageType: 'error' });
          return;
        }
        this.setState({
          passwordForm: { oldPassword: '', newPassword: '', confirmPassword: '' },
          changingPassword: false,
          message: 'Пароль успешно изменён',
          messageType: 'success'
        });
      })
      .catch((err) => {
        console.error('Failed to change password:', err);
        this.setState({ message: 'Ошибка изменения пароля', messageType: 'error' });
      });
  }

  render() {
    const { user, editing, form, changingPassword, passwordForm, message, messageType } = this.state;

    if (!user) {
      return <div className="profile-container">Загрузка...</div>;
    }

    return (
      <div className="profile-container">
        <h1>Мой кабинет</h1>

        {message && <div className={`message ${messageType}`}>{message}</div>}

        <div className="profile-content">
          <div className="profile-section">
            <h2>Основная информация</h2>
            {!editing ? (
              <div className="profile-info">
                <div className="info-item">
                  <label>Логин:</label>
                  <span>{user.username}</span>
                </div>
                <div className="info-item">
                  <label>ФИО:</label>
                  <span>{user.full_name || '-'}</span>
                </div>
                <div className="info-item">
                  <label>Email:</label>
                  <span>{user.email || '-'}</span>
                </div>
                <div className="info-item">
                  <label>Телефон:</label>
                  <span>{user.phone || '-'}</span>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => this.setState({ editing: true })}
                >
                  Редактировать
                </button>
              </div>
            ) : (
              <form className="profile-form" onSubmit={(e) => this.handleSaveProfile(e)}>
                <label>
                  ФИО
                  <input
                    type="text"
                    name="full_name"
                    value={form.full_name}
                    onChange={(e) => this.handleFormChange(e)}
                    placeholder="Введите ФИО"
                  />
                </label>
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={(e) => this.handleFormChange(e)}
                    placeholder="Введите email"
                  />
                </label>
                <label>
                  Телефон
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={(e) => this.handleFormChange(e)}
                    placeholder="Введите номер телефона"
                  />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn-primary">Сохранить</button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => this.setState({ editing: false })}
                  >
                    Отмена
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="profile-section">
            <h2>Безопасность</h2>
            {!changingPassword ? (
              <button
                type="button"
                className="btn-primary"
                onClick={() => this.setState({ changingPassword: true })}
              >
                Изменить пароль
              </button>
            ) : (
              <form className="password-form" onSubmit={(e) => this.handleChangePassword(e)}>
                <label>
                  Старый пароль
                  <input
                    type="password"
                    name="oldPassword"
                    value={passwordForm.oldPassword}
                    onChange={(e) => this.handlePasswordChange(e)}
                    placeholder="Введите старый пароль"
                  />
                </label>
                <label>
                  Новый пароль
                  <input
                    type="password"
                    name="newPassword"
                    value={passwordForm.newPassword}
                    onChange={(e) => this.handlePasswordChange(e)}
                    placeholder="Введите новый пароль"
                  />
                </label>
                <label>
                  Повторите новый пароль
                  <input
                    type="password"
                    name="confirmPassword"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => this.handlePasswordChange(e)}
                    placeholder="Повторите новый пароль"
                  />
                </label>
                <div className="form-actions">
                  <button type="submit" className="btn-primary">Изменить пароль</button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => this.setState({ changingPassword: false })}
                  >
                    Отмена
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }
}

export default Profile;
