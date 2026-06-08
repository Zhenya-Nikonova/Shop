import React from 'react';

class Warehouse extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      items: [],
      editingId: null,
      form: {
        title: '',
        desc: '',
        attribute_category: '',
        brand_category: '',
        price: '',
        quantity: '',
        imageFile: null
      },
      restoreItemId: null,
      restoreQuantity: '',
      message: '',
      messageType: '',
      loading: true
    };
  }

  
  handleRefreshCategories() {
  
  }

  componentDidMount() {
    this.loadItems();
  }

  authHeaders() {
    return this.props.token ? { Authorization: `Bearer ${this.props.token}` } : {};
  }

  loadItems() {
    fetch('/api/items', {
      headers: this.authHeaders()
    })
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          this.setState({ items: data, loading: false });
        }
      })
      .catch((err) => {
        console.error('Failed to load items:', err);
        this.setState({ loading: false, message: 'Ошибка загрузки товаров', messageType: 'error' });
      });
  }

  handleInputChange(e) {
    const { name, value, type, files } = e.target;
    
    if (type === 'file') {
      // For file input, store the file object
      this.setState((prevState) => ({
        form: {
          ...prevState.form,
          imageFile: files[0] || null
        },
        message: ''
      }));
    } else {
      // For other inputs, store the value
      this.setState((prevState) => ({
        form: {
          ...prevState.form,
          [name]: value
        },
        message: ''
      }));
    }
  }

  resetForm() {
    this.setState({
      form: {
        title: '',
        desc: '',
        attribute_category: '',
        brand_category: '',
        price: '',
        quantity: '',
        imageFile: null
      },
      editingId: null,
      message: ''
    });
  }

  handleAddItem(e) {
    e.preventDefault();
    const { title, desc, attribute_category, brand_category, price, quantity, imageFile } = this.state.form;

    if (!title || !desc || !price || !quantity) {
      this.setState({ message: 'Заполните обязательные поля', messageType: 'error' });
      return;
    }

    this.setState({ message: '' });

    const processItem = (imagePath) => {
      fetch('/api/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.authHeaders()
        },
        body: JSON.stringify({
          title,
          desc,
          category: '',
          attribute_category,
          brand_category,
          price: Number(price),
          quantity: Number(quantity),
          image: imagePath
        })
      })
        .then((res) => res.json().then((data) => ({ status: res.status, data })))
        .then(({ status, data }) => {
          if (status !== 201) {
            this.setState({ message: data.error || 'Ошибка добавления товара', messageType: 'error' });
            return;
          }

          this.setState((prevState) => ({
            items: [...prevState.items, data],
            message: 'Товар успешно добавлен',
            messageType: 'success'
          }));

          this.resetForm();

          setTimeout(() => {
            this.setState({ message: '', messageType: '' });
          }, 3000);
        })
        .catch((err) => {
          console.error('Failed to add item:', err);
          this.setState({ message: 'Ошибка при добавлении товара', messageType: 'error' });
        });
    };

    // If there's a file, upload it first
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
            this.setState({ message: 'Ошибка загрузки изображения', messageType: 'error' });
          }
        })
        .catch((err) => {
          console.error('Failed to upload image:', err);
          this.setState({ message: 'Ошибка загрузки изображения', messageType: 'error' });
        });
    } else {
      // No file uploaded
      processItem('');
    }
  }

  handleEditItem(item) {
    this.setState({
      editingId: item.id,
      form: {
        title: item.title,
        desc: item.desc,
        attribute_category: item.attribute_category || '',
        brand_category: item.brand_category || '',
        price: item.price,
        quantity: item.quantity,
        imageFile: null
      }
    });
  }

  handleUpdateItem(e) {
    e.preventDefault();
    const { editingId, form } = this.state;
    const { title, desc, attribute_category, brand_category, price, quantity, imageFile } = form;

    if (!title || !desc || !price || quantity === '') {
      this.setState({ message: 'Заполните обязательные поля', messageType: 'error' });
      return;
    }

    const processUpdate = (imagePath) => {
      // Use new image path if file was uploaded, otherwise keep existing image
      const finalImagePath = imagePath !== '' ? imagePath : (this.state.items.find(i => i.id === editingId)?.image || '');

      fetch(`/api/items/${editingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...this.authHeaders()
        },
        body: JSON.stringify({
          title,
          desc,
          category: '',
          attribute_category,
          brand_category,
          price: Number(price),
          quantity: Number(quantity),
          image: finalImagePath
        })
      })
        .then((res) => res.json().then((data) => ({ status: res.status, data })))
        .then(({ status, data }) => {
          if (status !== 200) {
            this.setState({ message: data.error || 'Ошибка обновления товара', messageType: 'error' });
            return;
          }

          this.setState((prevState) => ({
            items: prevState.items.map((item) => (item.id === editingId ? data : item)),
            message: 'Товар успешно обновлен',
            messageType: 'success'
          }));

          this.resetForm();

          setTimeout(() => {
            this.setState({ message: '', messageType: '' });
          }, 3000);
        })
        .catch((err) => {
          console.error('Failed to update item:', err);
          this.setState({ message: 'Ошибка при обновлении товара', messageType: 'error' });
        });
    };

    // If there's a new file, upload it first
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
            processUpdate(data.path);
          } else {
            this.setState({ message: 'Ошибка загрузки изображения', messageType: 'error' });
          }
        })
        .catch((err) => {
          console.error('Failed to upload image:', err);
          this.setState({ message: 'Ошибка загрузки изображения', messageType: 'error' });
        });
    } else {
      // No new file, just update with existing image
      processUpdate('');
    }
  }

  handleDeleteItem(id) {
    if (!window.confirm('Вы уверены, что хотите удалить этот товар?')) {
      return;
    }

    fetch(`/api/items/${id}`, {
      method: 'DELETE',
      headers: this.authHeaders()
    })
      .then((res) => res.json().then((data) => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
          this.setState({ message: data.error || 'Ошибка удаления товара', messageType: 'error' });
          return;
        }

        this.setState((prevState) => ({
          items: prevState.items.filter((item) => item.id !== id),
          message: 'Товар успешно удалён',
          messageType: 'success'
        }));

        setTimeout(() => {
          this.setState({ message: '', messageType: '' });
        }, 3000);
      })
      .catch((err) => {
        console.error('Failed to delete item:', err);
        this.setState({ message: 'Ошибка при удалении товара', messageType: 'error' });
      });
  }

  handleRestoreQuantityOpen(itemId) {
    this.setState({
      restoreItemId: itemId,
      restoreQuantity: ''
    });
  }

  handleRestoreQuantityCancel() {
    this.setState({
      restoreItemId: null,
      restoreQuantity: ''
    });
  }

  handleRestoreQuantity(e) {
    e.preventDefault();
    const { restoreItemId, restoreQuantity } = this.state;
    const quantity = Number(restoreQuantity);

    if (!restoreItemId || isNaN(quantity) || quantity <= 0) {
      this.setState({ message: 'Введите корректное количество', messageType: 'error' });
      return;
    }

    fetch(`/api/items/${restoreItemId}/restore`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...this.authHeaders()
      },
      body: JSON.stringify({ quantity })
    })
      .then((res) => res.json().then((data) => ({ status: res.status, data })))
      .then(({ status, data }) => {
        if (status !== 200) {
          this.setState({ message: data.error || 'Ошибка восстановления количества', messageType: 'error' });
          return;
        }

        this.setState((prevState) => ({
          items: prevState.items.map((item) => (item.id === restoreItemId ? data.item : item)),
          restoreItemId: null,
          restoreQuantity: '',
          message: `Количество товара восстановлено (+${quantity} шт.)`,
          messageType: 'success'
        }));

        setTimeout(() => {
          this.setState({ message: '', messageType: '' });
        }, 3000);
      })
      .catch((err) => {
        console.error('Failed to restore quantity:', err);
        this.setState({ message: 'Ошибка при восстановлении количества', messageType: 'error' });
      });
  }

  render() {
    const { items, editingId, form, message, messageType, loading } = this.state;

    if (loading) {
      return <div className="warehouse-container">Загрузка товаров...</div>;
    }

    return (
      <div className="warehouse-container">
        <h1>Управление складом</h1>

        {message && <div className={`message ${messageType}`}>{message}</div>}

        <div className="warehouse-content">
          <div className="warehouse-form">
            <h2>{editingId ? 'Редактировать товар' : 'Добавить новый товар'}</h2>
            <form onSubmit={editingId ? (e) => this.handleUpdateItem(e) : (e) => this.handleAddItem(e)}>
              <label>
                Название*
                <input
                  type="text"
                  name="title"
                  value={form.title}
                  onChange={(e) => this.handleInputChange(e)}
                  placeholder="Название товара"
                  required
                />
              </label>

              <label>
                Описание*
                <textarea
                  name="desc"
                  value={form.desc}
                  onChange={(e) => this.handleInputChange(e)}
                  placeholder="Описание товара"
                  rows="3"
                  required
                />
              </label>

              <label>
                Категория атрибутики
                <input
                  type="text"
                  name="attribute_category"
                  value={form.attribute_category}
                  onChange={(e) => this.handleInputChange(e)}
                  placeholder="Например: Значки, Плакаты"
                />
              </label>

              <label>
                Бренд (Игра)
                <input
                  type="text"
                  name="brand_category"
                  value={form.brand_category}
                  onChange={(e) => this.handleInputChange(e)}
                  placeholder="Например: Honkai: Star Rail"
                />
              </label>

              <label>
                Цена*
                <input
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={(e) => this.handleInputChange(e)}
                  placeholder="Цена в рублях"
                  step="0.01"
                  required
                />
              </label>

              <label>
                Количество на складе*
                <input
                  type="number"
                  name="quantity"
                  value={form.quantity}
                  onChange={(e) => this.handleInputChange(e)}
                  placeholder="Количество"
                  required
                />
              </label>

              <label>
                Изображение товара
                <input
                  type="file"
                  name="imageFile"
                  onChange={(e) => this.handleInputChange(e)}
                  accept="image/*"
                />
              </label>

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingId ? 'Сохранить изменения' : 'Добавить товар'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => this.resetForm()}
                  >
                    Отмена
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="warehouse-list">
            <h2>Товары на складе ({items.length})</h2>
            {items.length === 0 ? (
              <p>Товаров не найдено</p>
            ) : (
              <table className="warehouse-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>Категория</th>
                    <th>Бренд</th>
                    <th>Цена</th>
                    <th>Количество</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id} className={editingId === item.id ? 'active' : ''}>
                      <td>#{item.id}</td>
                      <td>{item.title}</td>
                      <td>{item.attribute_category || '-'}</td>
                      <td>{item.brand_category || '-'}</td>
                      <td>{item.price} ₽</td>
                      <td>
                        <span className={item.quantity > 10 ? 'qty-ok' : item.quantity > 0 ? 'qty-low' : 'qty-empty'}>
                          {item.quantity}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn-edit"
                          onClick={() => this.handleEditItem(item)}
                        >
                          Редактировать
                        </button>
                        <button
                          type="button"
                          className="btn-restore"
                          onClick={() => this.handleRestoreQuantityOpen(item.id)}
                        >
                          Восстановить
                        </button>
                        <button
                          type="button"
                          className="btn-delete"
                          onClick={() => this.handleDeleteItem(item.id)}
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Restore Quantity Modal */}
        {this.state.restoreItemId && (
          <div className="modal-overlay" onClick={() => this.handleRestoreQuantityCancel()}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <h3>Восстановить количество товара</h3>
              <form onSubmit={(e) => this.handleRestoreQuantity(e)}>
                <label>
                  Количество для восстановления (шт.)
                  <input
                    type="number"
                    value={this.state.restoreQuantity}
                    onChange={(e) => this.setState({ restoreQuantity: e.target.value })}
                    placeholder="Введите количество"
                    min="1"
                    required
                  />
                </label>
                <div className="modal-actions">
                  <button type="submit" className="btn-primary">
                    Восстановить
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => this.handleRestoreQuantityCancel()}
                  >
                    Отмена
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default Warehouse;
