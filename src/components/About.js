import React from 'react';

class About extends React.Component {
  render() {
    return (
      <div className="info-container">
        <h1>О нас</h1>
        <div className="info-content">
          <div className="info-section">
            <h2>Кто мы?</h2>
            <p>
              Магазин игровой атрибутики — это команда энтузиастов, объединенных любовью к видеоиграм 
              и коллекционированию. Мы создали этот магазин, чтобы каждый фанат мог найти уникальные 
              предметы по своим любимым вселенным.
            </p>
          </div>

          <div className="info-section">
            <h2>Наша миссия</h2>
            <p>
              Сделать игровую атрибутику доступной для каждого поклонника видеоигр. Мы стремимся 
              предлагать только качественные и оригинальные товары от проверенных производителей.
            </p>
          </div>

          <div className="info-section">
            <h2>Почему выбирают нас?</h2>
            <ul>
              <li>✅ Только оригинальная продукция</li>
              <li>✅ Быстрая доставка по всей России</li>
              <li>✅ Гарантия качества на все товары</li>
              <li>✅ Постоянные скидки и акции для постоянных клиентов</li>
              <li>✅ Удобные способы оплаты</li>
            </ul>
          </div>

          <div className="info-section">
            <h2>Наши достижения</h2>
            <div className="stats-grid">
              <div className="stat-item">
                <span className="stat-number">5000+</span>
                <span className="stat-label">Довольных клиентов</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">1000+</span>
                <span className="stat-label">Товаров продано</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">50+</span>
                <span className="stat-label">Игровых вселенных</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">24/7</span>
                <span className="stat-label">Поддержка</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

export default About;