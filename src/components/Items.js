// Items.js
import React, { Component } from 'react'
import Item from './Item'

export class Items extends Component {
  render() {
    // Сортируем товары: сначала те, что в наличии, затем отсутствующие
    const sortedItems = [...this.props.items].sort((a, b) => {
      const aInStock = a.quantity > 0;
      const bInStock = b.quantity > 0;
      
      if (aInStock && !bInStock) return -1; // a есть, b нет -> a выше
      if (!aInStock && bInStock) return 1;  // a нет, b есть -> b выше
      return 0; // одинаковый статус, порядок не меняем
    });

    return (
      <main>
        {sortedItems.map(el => (
            <Item
              key={el.id}
              item={el}
              onAdd={this.props.onAdd}
              onSelect={this.props.onSelect}
              isAdmin={this.props.isAdmin}
              onEdit={this.props.onEdit}
            />
        ))}
      </main>
    )
  }
}

export default Items