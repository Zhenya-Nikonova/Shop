
import React from 'react';

class Services extends React.Component {
  render() {
    const services = [
      {
        icon: "🎁",
        title: "Продажа игровой атрибутики",
        description: "Широкий ассортимент значков, постеров, фигурок и других коллекционных предметов"
      },
      {
        icon: "🚚",
        title: "Доставка по всей России",
        description: "Быстрая доставка CDEK или курьерскими службами до вашей двери"
      },
      {
        icon: "🏪",
        title: "Самовывоз",
        description: "Бесплатный самовывоз из нашего магазина в удобное для вас время"
      },
      {
        icon: "🔄",
        title: "Возврат и обмен",
        description: "Гарантия качества и возможность возврата товара в течение 14 дней"
      },
      {
        icon: "📦",
        title: "Индивидуальный заказ",
        description: "Поиск и доставка редких предметов под ваш заказ"
      },
      {
        icon: "💳",
        title: "Удобная оплата",
        description: "Оплата картой онлайн, наличными при получении или банковским переводом"
      }
    ];

    return (
      <div className="info-container">
        <h1>Наши услуги</h1>
        <div className="services-grid">
          {services.map((service, index) => (
            <div key={index} className="service-card">
              <div className="service-icon">{service.icon}</div>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }
}

export default Services;