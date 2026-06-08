import React, { Component } from 'react'
import { FaShoppingCart } from 'react-icons/fa'

export class CartItem extends Component {
  render() {
    const item = this.props.item;
    const quantity = item.quantity || 1;
    const subtotal = item.price * quantity;

    return (
      <div className='item cart-item'>
        <div className='cart-header'>
          <h2>{item.title}</h2>
          <button onClick={() => this.props.onDelete(item.id)} className='delete'>
            <FaShoppingCart />
          </button>
        </div>
        <div className='cart-details'>
          <span className='quantity'>Количество: {quantity}</span>
          <div className='quantity-buttons'>
            <button type='button' onClick={() => this.props.onQuantityChange(item.id, -1)}>-</button>
            <button type='button' onClick={() => this.props.onQuantityChange(item.id, 1)}>+</button>
          </div>
        </div>
        <div className='price-row'>
          <span>Цена за единицу:</span>
          <b>{item.price}₽</b>
        </div>
        <div className='price-row'>
          <span>Сумма:</span>
          <b>{subtotal}₽</b>
        </div>
      </div>
    )
  }
}

export default CartItem;