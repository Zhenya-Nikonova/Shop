// src/components/Footer.js
import React from 'react'

export default function Footer({ onTabChange }) {
  return (
    <footer className="footer">
      <div className="footer-content">
        <div className="footer-logo">
          <span>Магазин игровой атрибутики</span>
        </div>
        
        <div className="footer-links">
          <button onClick={() => onTabChange('about')} className="footer-link">
            О нас
          </button>
          <button onClick={() => onTabChange('services')} className="footer-link">
            Услуги
          </button>
          <button onClick={() => onTabChange('contacts')} className="footer-link">
            Контакты
          </button>
          <button onClick={() => onTabChange('map')} className="footer-link">
            Мы на карте
          </button>
          <button onClick={() => onTabChange('privacy')} className="footer-link">
            Конфиденциальность
          </button>
        </div>
        
        <div className="footer-copyright">
          <p>Все права защищены &copy; {new Date().getFullYear()}</p>
        </div>
      </div>
    </footer>
  )
}