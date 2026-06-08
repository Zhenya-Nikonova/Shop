import React from 'react';
import { FaPhone, FaEnvelope, FaClock, FaTelegram, FaVk, FaWhatsapp } from 'react-icons/fa';

class Contacts extends React.Component {
  render() {
    return (
      <div className="info-container">
        <h1>Контакты</h1>
        <div className="contacts-grid">
          <div className="contact-card">
            <FaPhone className="contact-icon" />
            <h3>Телефон</h3>
            <p>+7 (999) 123-45-67</p>
            <p>+7 (888) 765-43-21</p>
            <small>Ежедневно с 10:00 до 20:00</small>
          </div>

          <div className="contact-card">
            <FaEnvelope className="contact-icon" />
            <h3>Email</h3>
            <p>info@gamestore.ru</p>
            <p>support@gamestore.ru</p>
            <small>Ответ в течение 24 часов</small>
          </div>

          <div className="contact-card">
            <FaClock className="contact-icon" />
            <h3>Режим работы</h3>
            <p>Пн-Пт: 10:00 - 20:00</p>
            <p>Сб-Вс: 11:00 - 18:00</p>
            <small>Без перерыва</small>
          </div>

          <div className="contact-card">
            <div className="social-links">
              <h3>Социальные сети</h3>
              <div className="social-icons">
                <a href="#" target="_blank" rel="noopener noreferrer">
                  <FaTelegram /> Telegram
                </a>
                <a href="#" target="_blank" rel="noopener noreferrer">
                  <FaVk /> VK
                </a>
                <a href="#" target="_blank" rel="noopener noreferrer">
                  <FaWhatsapp /> WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="contact-note">
          <h3>Свяжитесь с нами</h3>
          <p>
            Если у вас есть вопросы или предложения, вы можете связаться с нами любым удобным способом.
            Наши менеджеры всегда готовы помочь вам с выбором товара или ответить на вопросы о заказе.
          </p>
        </div>
      </div>
    );
  }
}

export default Contacts;