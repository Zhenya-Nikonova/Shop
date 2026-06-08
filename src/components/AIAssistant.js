// src/components/AIAssistant.js
import React, { useState, useRef, useEffect } from 'react';

const AIAssistant = ({ token }) => { 
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = { role: 'user', content: inputMessage };
    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ message: inputMessage }),
      });

      const data = await response.json();

      if (response.ok) {
        const assistantMessage = { role: 'assistant', content: data.reply };
        setMessages(prev => [...prev, assistantMessage]);
      } else {
        console.error('Failed to get AI response:', data.error);
        setMessages(prev => [...prev, { role: 'assistant', content: 'Извините, произошла ошибка. Попробуйте позже.' }]);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Извините, не удалось связаться с сервером.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Кнопка для открытия чата */}
      <div className="ai-assistant-button" onClick={() => setIsOpen(true)}>
        💬
      </div>

      {/* Окно чата */}
      {isOpen && (
        <div className="ai-assistant-window">
          <div className="ai-assistant-header">
            <h3>AI Помощник</h3>
            <button onClick={() => setIsOpen(false)}>✕</button>
          </div>
          <div className="ai-assistant-messages">
            {messages.map((msg, index) => (
              <div key={index} className={`message-${msg.role}`}>
                <strong>{msg.role === 'user' ? 'Вы' : 'Ассистент'}:</strong>
                <p>{msg.content}</p>
              </div>
            ))}
            {isLoading && <div className="message-assistant"><strong>Ассистент:</strong><p>Печатает...</p></div>}
            <div ref={messagesEndRef} />
          </div>
          <div className="ai-assistant-input">
            <textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Задайте вопрос о товарах или магазине..."
              rows="2"
            />
            <button onClick={sendMessage} disabled={isLoading || !inputMessage.trim()}>
              Отправить
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AIAssistant;