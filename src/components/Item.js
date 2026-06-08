import React, { Component } from 'react'

export class Item extends Component {
  constructor(props) {
    super(props);
    this.state = {
      expanded: false
    };
    this.toggleExpand = this.toggleExpand.bind(this);
  }

  toggleExpand() {
    this.setState((prevState) => ({
      expanded: !prevState.expanded
    }));
  }

  render() {
    const item = this.props.item;
    const placeholder = 'https://via.placeholder.com/240x180?text=Изображение+товара';
    const isOutOfStock = item.quantity === 0;

    return (
        <div className={`item ${isOutOfStock ? 'out-of-stock' : ''}`}>
            <img
              src={item.image || placeholder}
              alt={item.title}
              className='item-image'
            />
            {isOutOfStock && <div className='out-of-stock-badge'>Нет в наличии</div>}
            <h2>{item.title}</h2>
            <b>{item.price}₽</b>
            <p className='item-quantity'>
              В наличии: <span className={item.quantity > 0 ? 'qty-available' : 'qty-empty'}>{item.quantity} шт.</span>
            </p>
            
            {this.state.expanded && (
              <div className='item-details'>
                <p>{item.desc}</p>
                <p className='item-category'>Категория: {item.attribute_category || 'не указана'}</p>
                <p className='item-category'>Категория: {item.brand_category || 'не указана'}</p>
              </div>
            )}
            
            <div className='actions'>
              <button
                type='button'
                onClick={() => this.props.onAdd ? this.props.onAdd(item) : null}
                disabled={!this.props.onAdd || isOutOfStock}
              >
                {isOutOfStock ? 'Нет в наличии' : 'Добавить'}
              </button>
              <button type='button' onClick={this.toggleExpand}>
                {this.state.expanded ? 'Свернуть' : 'Подробнее'}
              </button>
              
            </div>
        </div>
    )
  }
}

export default Item