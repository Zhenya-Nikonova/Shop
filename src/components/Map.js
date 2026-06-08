// src/components/Map.js
import React from 'react';

class Map extends React.Component {
  render() {
    return (
      <div className="info-container">
        <h1>Мы на карте</h1>
        <div className="map-container">
          <iframe
            title="Магазин на карте"
            src="https://yandex.ru/map-widget/v1/?um=constructor%3A1a2b3c4d5e6f7g8h9i0j&source=constructor"
            width="100%"
            height="450"
            frameBorder="0"
            allowFullScreen
          ></iframe>
        </div>
        <div className="map-info">
          <h3>Как нас найти:</h3>
          <p>📍 г. Москва, ул. Тверская, д. 15, ТЦ "Галерея", 3-й этаж</p>
          <p>🚇 Метро: Тверская, Пушкинская, Чеховская (выход к ТЦ)</p>
          <p>🚗 Парковка: подземная парковка ТЦ "Галерея" (бесплатно 2 часа)</p>
          <div className="directions">
            <h4>Схема прохода:</h4>
            <ul>
              <li>Выйти из метро в сторону ТЦ "Галерея"</li>
              <li>Подняться на 3-й этаж</li>
              <li>Повернуть направо у фонтана</li>
              <li>Магазин находится в конце коридора, секция 315</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }
}

export default Map;