// server.js - Полная версия с GigaChat AI ассистентом
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import sqlite3 from 'sqlite3';
import crypto from 'crypto';
import multer from 'multer';
import { Agent } from 'https';
import { fileURLToPath } from 'url';

// Отключаем проверку SSL для GigaChat (только для разработки)
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

// Загружаем переменные окружения
import { config } from 'dotenv';
config();

// Динамический импорт GigaChat
let GigaChat;
try {
  const module = await import('gigachat');
  GigaChat = module.default;
  console.log('✅ GigaChat модуль загружен');
} catch (error) {
  console.warn('⚠️ GigaChat пакет не установлен. Выполните: npm install gigachat');
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ============ Инициализация приложения ============
const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, 'db.db');
const UPLOADS_DIR = path.join(__dirname, 'public/uploads');

// Create uploads directory if it doesn't exist
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(7)}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP allowed.'));
    }
  }
});

// ============ Database Setup ============
const db = new sqlite3.Database(DB_PATH, (err) => {
  if (err) {
    console.error('Failed to open sqlite database:', err);
    process.exit(1);
  }
  console.log('Connected to sqlite database:', DB_PATH);
});

// ============ Session Management ============
const sessions = new Map();
const generateToken = () => crypto.randomBytes(32).toString('hex');

// ============ Database Helpers ============
const query = {
  run: (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      err ? reject(err) : resolve({ lastID: this.lastID, changes: this.changes });
    });
  }),
  get: (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
  }),
  all: (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => err ? reject(err) : resolve(rows));
  })
};

// ============ Auth Middleware ============
const getUserFromRequest = (req) => {
  const token = (req.headers.authorization || req.headers['x-access-token'] || '').replace(/^Bearer /, '');
  return sessions.get(token) || null;
};

const createAuthMiddleware = (allowedRoles = null) => (req, res, next) => {
  const user = getUserFromRequest(req);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return res.status(403).json({ error: `${allowedRoles.join(' or ')} access required` });
  }
  req.user = user;
  next();
};

const requireAuth = createAuthMiddleware();
const requireAdmin = createAuthMiddleware(['admin']);
const requireManager = createAuthMiddleware(['manager']);
const requireAdminOrManager = createAuthMiddleware(['admin', 'manager']);

// ============ GigaChat AI Client ============
let aiClient = null;

// Функция для получения credentials
function getCredentials() {
  // Сначала проверяем переменную окружения
  if (process.env.GIGACHAT_CREDENTIALS) {
    console.log('✅ Найден GIGACHAT_CREDENTIALS в .env');
    return process.env.GIGACHAT_CREDENTIALS;
  }
  
  // Если нет, пробуем прочитать .env файл вручную
  try {
    const envPath = path.join(__dirname, '.env');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      const match = envContent.match(/GIGACHAT_CREDENTIALS=(.+)/);
      if (match && match[1]) {
        console.log('✅ Найден GIGACHAT_CREDENTIALS в файле .env');
        return match[1].trim();
      }
    }
  } catch (err) {
    console.error('Ошибка чтения .env:', err.message);
  }
  
  return null;
}

const initGigaChat = () => {
  if (!GigaChat) {
    console.warn('⚠️ GigaChat пакет не установлен');
    return null;
  }
  
  const credentials = getCredentials();
  
  if (!credentials) {
    console.warn('⚠️ GIGACHAT_CREDENTIALS не найден!');
    console.warn('   Создайте файл .env в корне проекта со строкой:');
    console.warn('   GIGACHAT_CREDENTIALS=ваш_ключ_из_кабинета_Сбера');
    return null;
  }
  
  try {
    const httpsAgent = new Agent({
      rejectUnauthorized: false,
      keepAlive: true,
    });
    
    const client = new GigaChat({
      credentials: credentials,
      model: 'GigaChat',
      timeout: 30,
      httpsAgent: httpsAgent,
    });
    
    console.log('✅ GigaChat клиент инициализирован');
    return client;
  } catch (error) {
    console.error('❌ Ошибка инициализации GigaChat:', error.message);
    return null;
  }
};

// ============ Database Initialization ============
const initDatabase = async () => {
  const tables = {
    users: `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      email TEXT,
      phone TEXT,
      full_name TEXT
    )`,
    items: `CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      desc TEXT NOT NULL,
      category TEXT,
      attribute_category TEXT,
      brand_category TEXT,
      price REAL NOT NULL,
      image TEXT,
      quantity INTEGER NOT NULL DEFAULT 0
    )`,
    orders: `CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      delivery_type TEXT NOT NULL,
      address TEXT,
      total REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )`,
    order_items: `CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (item_id) REFERENCES items(id)
    )`,
    notifications: `CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      order_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )`,
    cart: `CREATE TABLE IF NOT EXISTS cart (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL UNIQUE,
      title TEXT NOT NULL,
      desc TEXT NOT NULL,
      category TEXT,
      attribute_category TEXT,
      brand_category TEXT,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      image TEXT
    )`
  };

  for (const [name, sql] of Object.entries(tables)) {
    await query.run(sql);
    console.log(`Table ${name} ready`);
  }

  await migrateColumns();
  await seedData();
};

const migrateColumns = async () => {
  const migrations = [
    { table: 'cart', columns: ['quantity', 'image'] },
    { table: 'items', columns: ['image', 'attribute_category', 'brand_category', 'quantity'] },
    { table: 'users', columns: ['email', 'phone', 'full_name'] }
  ];

  for (const { table, columns } of migrations) {
    const existingCols = await query.all(`PRAGMA table_info(${table})`);
    const colNames = existingCols.map(col => col.name);
    
    for (const col of columns) {
      if (!colNames.includes(col)) {
        const defaultValue = col === 'quantity' ? '0' : "''";
        await query.run(`ALTER TABLE ${table} ADD COLUMN ${col} TEXT NOT NULL DEFAULT ${defaultValue}`);
      }
    }
  }
};

const seedData = async () => {
  const users = [
    { username: 'user', password: 'user123', role: 'user' },
    { username: 'admin', password: 'admin123', role: 'admin' },
    { username: 'man1', password: '1234', role: 'manager' },
    { username: 'man2', password: '5678', role: 'manager' },
    { username: 'man3', password: '0987', role: 'manager' }
  ];

  for (const user of users) {
    const existing = await query.get('SELECT id FROM users WHERE username = ?', [user.username]);
    if (!existing) {
      await query.run('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', 
        [user.username, user.password, user.role]);
    }
  }

  const items = [
    ['Значок Авантюрин', 'Значок с персонажем из Honkai: Star Rail.', 'значки', 'значки', 'Honkai: Star Rail', 600, 'https://via.placeholder.com/320x240?text=Авантюрин', 50],
    ['Значок Зарянка', 'Значок с персонажем из Honkai: Star Rail.', 'значки', 'значки', 'Honkai: Star Rail', 600, 'https://via.placeholder.com/320x240?text=Зарянка', 50],
    ['Значок Гисиленса', 'Значок с персонажем из Honkai: Star Rail.', 'значки', 'значки', 'Honkai: Star Rail', 600, 'https://via.placeholder.com/320x240?text=Гисиленса', 50],
    ['Значок Аглая', 'Значок с персонажем из Honkai: Star Rail.', 'значки', 'значки', 'Honkai: Star Rail', 600, 'https://via.placeholder.com/320x240?text=Аглая', 50],
    ['Значок Кастория', 'Значок с персонажем из Honkai: Star Rail.', 'значки', 'значки', 'Honkai: Star Rail', 600, 'https://via.placeholder.com/320x240?text=Кастория', 50],
    ['Значок Кирена', 'Значок с персонажем из Honkai: Star Rail.', 'значки', 'значки', 'Honkai: Star Rail', 600, 'https://via.placeholder.com/320x240?text=Кирена', 50]
  ];

  for (const item of items) {
    const existing = await query.get('SELECT id FROM items WHERE title = ?', [item[0]]);
    if (!existing) {
      await query.run(`INSERT INTO items 
        (title, desc, category, attribute_category, brand_category, price, image, quantity) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, item);
    }
  }
};

// ============ Middleware ============
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ============ Error Handler ============
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

const errorHandler = (err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
};

// ============ File Upload Route ============
app.post('/api/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ success: true, filename: req.file.filename, path: fileUrl });
});

// ============ User Routes ============
app.get('/api/profile', requireAuth, asyncHandler(async (req, res) => {
  const user = await query.get(
    'SELECT id, username, email, phone, full_name, role FROM users WHERE username = ?',
    [req.user.username]
  );
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
}));

app.patch('/api/profile', requireAuth, asyncHandler(async (req, res) => {
  const { email = '', phone = '', full_name = '' } = req.body || {};
  const user = await query.get('SELECT id FROM users WHERE username = ?', [req.user.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  await query.run('UPDATE users SET email = ?, phone = ?, full_name = ? WHERE id = ?',
    [email, phone, full_name, user.id]);
  
  const updatedUser = await query.get('SELECT id, username, email, phone, full_name, role FROM users WHERE id = ?', [user.id]);
  res.json(updatedUser);
}));

app.post('/api/change-password', requireAuth, asyncHandler(async (req, res) => {
  const { oldPassword, newPassword, confirmPassword } = req.body || {};
  
  if (!oldPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'New passwords do not match' });
  }
  if (newPassword.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }
  
  const user = await query.get('SELECT * FROM users WHERE username = ? AND password = ?', 
    [req.user.username, oldPassword]);
  if (!user) return res.status(401).json({ error: 'Current password is incorrect' });
  
  await query.run('UPDATE users SET password = ? WHERE id = ?', [newPassword, user.id]);
  res.json({ message: 'Password changed successfully' });
}));

// ============ Item Routes ============
app.get('/api/items', asyncHandler(async (req, res) => {
  const { attribute_category, brand_category, min_price, max_price, sort, search } = req.query;
  
  let sql = 'SELECT * FROM items WHERE 1=1';
  const params = [];
  
  if (attribute_category && attribute_category !== 'all') {
    sql += ' AND attribute_category = ?';
    params.push(attribute_category);
  }
  if (brand_category && brand_category !== 'all') {
    sql += ' AND brand_category = ?';
    params.push(brand_category);
  }
  if (min_price) {
    sql += ' AND price >= ?';
    params.push(Number(min_price));
  }
  if (max_price) {
    sql += ' AND price <= ?';
    params.push(Number(max_price));
  }
  if (search?.trim()) {
    sql += ' AND LOWER(title) LIKE LOWER(?)';
    params.push(`%${search.trim()}%`);
  }
  
  const sortMap = {
    price_asc: 'ORDER BY price ASC',
    price_desc: 'ORDER BY price DESC',
    name_asc: 'ORDER BY title ASC',
    name_desc: 'ORDER BY title DESC'
  };
  sql += sortMap[sort] ? ` ${sortMap[sort]}` : '';
  
  const rows = await query.all(sql, params);
  res.json(rows);
}));

app.post('/api/items', requireAdmin, asyncHandler(async (req, res) => {
  const { title, desc, category = '', attribute_category = '', brand_category = '', price, image = '', quantity = 0 } = req.body || {};
  
  if (!title || !desc || price === undefined) {
    return res.status(400).json({ error: 'title, desc and price are required' });
  }
  
  const parsedPrice = Number(price);
  if (isNaN(parsedPrice)) return res.status(400).json({ error: 'price must be a number' });
  
  const result = await query.run(
    'INSERT INTO items (title, desc, category, attribute_category, brand_category, price, image, quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [title, desc, category, attribute_category, brand_category, parsedPrice, image, quantity]
  );
  
  const item = await query.get('SELECT * FROM items WHERE id = ?', [result.lastID]);
  res.status(201).json(item);
}));

app.patch('/api/items/:id', requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { title, desc, category = '', attribute_category = '', brand_category = '', price, image = '', quantity } = req.body || {};
  
  if (!title || !desc || price === undefined) {
    return res.status(400).json({ error: 'title, desc and price are required' });
  }
  
  const parsedPrice = Number(price);
  if (isNaN(parsedPrice)) return res.status(400).json({ error: 'price must be a number' });
  
  const existing = await query.get('SELECT * FROM items WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Item not found' });
  
  await query.run(
    'UPDATE items SET title = ?, desc = ?, category = ?, attribute_category = ?, brand_category = ?, price = ?, image = ?, quantity = ? WHERE id = ?',
    [title, desc, category, attribute_category, brand_category, parsedPrice, image, quantity ?? existing.quantity, id]
  );
  
  const item = await query.get('SELECT * FROM items WHERE id = ?', [id]);
  res.json(item);
}));

app.delete('/api/items/:id', requireAdmin, asyncHandler(async (req, res) => {
  const result = await query.run('DELETE FROM items WHERE id = ?', [req.params.id]);
  if (result.changes === 0) return res.status(404).json({ error: 'Item not found' });
  res.json({ success: true });
}));

app.patch('/api/items/:id/restore', requireAdmin, asyncHandler(async (req, res) => {
  const itemId = Number(req.params.id);
  const { quantity } = req.body || {};
  
  if (quantity === undefined || quantity < 0) {
    return res.status(400).json({ error: 'Valid quantity is required' });
  }
  
  const item = await query.get('SELECT * FROM items WHERE id = ?', [itemId]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  
  await query.run('UPDATE items SET quantity = quantity + ? WHERE id = ?', [quantity, itemId]);
  
  const updatedItem = await query.get('SELECT * FROM items WHERE id = ?', [itemId]);
  res.json({ success: true, item: updatedItem });
}));

// ============ Auth Routes ============
app.post('/api/login', asyncHandler(async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  
  const user = await query.get('SELECT * FROM users WHERE username = ? AND password = ?', [username, password]);
  if (!user) return res.status(401).json({ error: 'Invalid username or password' });
  
  const token = generateToken();
  sessions.set(token, { username: user.username, role: user.role });
  res.json({ token, username: user.username, role: user.role });
}));

app.post('/api/register', asyncHandler(async (req, res) => {
  const { username, password, passwordConfirm } = req.body || {};
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  if (password !== passwordConfirm) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }
  if (username.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters' });
  }
  
  const existing = await query.get('SELECT id FROM users WHERE username = ?', [username]);
  if (existing) return res.status(409).json({ error: 'Username already taken' });
  
  await query.run('INSERT INTO users (username, password, role) VALUES (?, ?, ?)', [username, password, 'user']);
  
  const token = generateToken();
  sessions.set(token, { username, role: 'user' });
  res.status(201).json({ token, username, role: 'user', message: 'Registration successful' });
}));

// ============ Cart Routes ============
app.get('/api/cart', requireAuth, asyncHandler(async (req, res) => {
  const rows = await query.all('SELECT * FROM cart');
  res.json(rows);
}));

app.post('/api/cart', requireAuth, asyncHandler(async (req, res) => {
  const itemId = Number(req.body.itemId);
  if (!itemId) return res.status(400).json({ error: 'itemId is required' });
  
  const item = await query.get('SELECT * FROM items WHERE id = ?', [itemId]);
  if (!item) return res.status(404).json({ error: 'Item not found' });
  
  const existingCartItem = await query.get('SELECT * FROM cart WHERE item_id = ?', [itemId]);
  if (existingCartItem) {
    await query.run('UPDATE cart SET quantity = quantity + 1 WHERE item_id = ?', [itemId]);
    const updatedCartItem = await query.get('SELECT * FROM cart WHERE item_id = ?', [itemId]);
    return res.json(updatedCartItem);
  }
  
  const result = await query.run(
    'INSERT INTO cart (item_id, title, desc, category, price, image, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [item.id, item.title, item.desc, item.category, item.price, item.image, 1]
  );
  
  const cartItem = await query.get('SELECT * FROM cart WHERE id = ?', [result.lastID]);
  res.json(cartItem);
}));

app.patch('/api/cart/:id', requireAuth, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const delta = Number(req.body.delta);
  const quantity = req.body.quantity !== undefined ? Number(req.body.quantity) : null;
  
  const order = await query.get('SELECT * FROM cart WHERE id = ?', [id]);
  if (!order) return res.status(404).json({ error: 'Cart item not found' });
  
  let newQuantity = order.quantity;
  if (!isNaN(delta) && delta !== 0) {
    newQuantity = order.quantity + delta;
  } else if (quantity !== null && !isNaN(quantity)) {
    newQuantity = quantity;
  } else {
    return res.status(400).json({ error: 'delta or quantity is required' });
  }
  
  if (newQuantity <= 0) {
    await query.run('DELETE FROM cart WHERE id = ?', [id]);
    return res.json({ success: true });
  }
  
  await query.run('UPDATE cart SET quantity = ? WHERE id = ?', [newQuantity, id]);
  const updatedOrder = await query.get('SELECT * FROM cart WHERE id = ?', [id]);
  res.json(updatedOrder);
}));

app.delete('/api/cart/:id', requireAuth, asyncHandler(async (req, res) => {
  const result = await query.run('DELETE FROM cart WHERE id = ?', [req.params.id]);
  if (result.changes === 0) return res.status(404).json({ error: 'Cart item not found' });
  res.json({ success: true });
}));

// ============ Order Routes ============
app.post('/api/orders', requireAuth, asyncHandler(async (req, res) => {
  const { delivery_type, address, items } = req.body || {};
  
  if (!delivery_type || !items?.length) {
    return res.status(400).json({ error: 'delivery_type and items are required' });
  }
  if (!['pickup', 'cdek'].includes(delivery_type)) {
    return res.status(400).json({ error: 'Invalid delivery_type' });
  }
  if (delivery_type === 'cdek' && !address) {
    return res.status(400).json({ error: 'Address required for CDEK delivery' });
  }
  
  const user = await query.get('SELECT id FROM users WHERE username = ?', [req.user.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  let total = 0;
  for (const item of items) {
    const dbItem = await query.get('SELECT * FROM items WHERE id = ?', [item.item_id]);
    if (!dbItem) return res.status(404).json({ error: `Item ${item.item_id} not found` });
    if (dbItem.quantity < item.quantity) {
      return res.status(400).json({ error: `Not enough stock for item ${dbItem.title}` });
    }
    total += dbItem.price * item.quantity;
  }
  
  const orderResult = await query.run(
    'INSERT INTO orders (user_id, status, delivery_type, address, total) VALUES (?, ?, ?, ?, ?)',
    [user.id, 'pending', delivery_type, address || '', total]
  );
  
  for (const item of items) {
    const dbItem = await query.get('SELECT * FROM items WHERE id = ?', [item.item_id]);
    await query.run(
      'INSERT INTO order_items (order_id, item_id, quantity, price) VALUES (?, ?, ?, ?)',
      [orderResult.lastID, item.item_id, item.quantity, dbItem.price]
    );
    await query.run('UPDATE items SET quantity = quantity - ? WHERE id = ?', [item.quantity, item.item_id]);
  }
  
  await query.run(
    'INSERT INTO notifications (user_id, order_id, message, status) VALUES (?, ?, ?, ?)',
    [user.id, orderResult.lastID, 'Заказ создан', 'pending']
  );
  
  await query.run('DELETE FROM cart');
  
  const order = await query.get(
    `SELECT o.*, u.username 
     FROM orders o
     JOIN users u ON o.user_id = u.id
     WHERE o.id = ?`,
    [orderResult.lastID]
  );
  
  res.status(201).json(order);
}));

app.get('/api/orders', requireAuth, asyncHandler(async (req, res) => {
  const user = await query.get('SELECT id FROM users WHERE username = ?', [req.user.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const orders = await query.all(
    `SELECT o.*, u.username 
     FROM orders o
     JOIN users u ON o.user_id = u.id
     WHERE o.user_id = ? 
     ORDER BY o.created_at DESC`,
    [user.id]
  );
  res.json(orders);
}));

app.get('/api/orders/:id', requireAuth, asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  
  const order = await query.get(
    `SELECT o.*, u.username, u.full_name, u.email, u.phone 
     FROM orders o
     JOIN users u ON o.user_id = u.id
     WHERE o.id = ?`,
    [orderId]
  );
  
  if (!order) return res.status(404).json({ error: 'Order not found' });
  
  const user = await query.get('SELECT id FROM users WHERE username = ?', [req.user.username]);
  if (user.id !== order.user_id && !['admin', 'manager'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Access denied' });
  }
  
  const items = await query.all(
    `SELECT oi.*, i.title, i.image FROM order_items oi
     JOIN items i ON oi.item_id = i.id
     WHERE oi.order_id = ?`,
    [orderId]
  );
  
  res.json({ 
    ...order, 
    items,
    customer: {
      username: order.username,
      full_name: order.full_name,
      email: order.email,
      phone: order.phone
    }
  });
}));

// ============ Admin Routes ============
app.get('/api/admin/orders', requireAdminOrManager, asyncHandler(async (req, res) => {
  const orders = await query.all(
    `SELECT o.*, u.username, u.full_name, u.email, u.phone 
     FROM orders o
     JOIN users u ON o.user_id = u.id
     ORDER BY o.created_at DESC`
  );
  res.json(orders);
}));

app.patch('/api/admin/orders/:id', requireManager, asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { status } = req.body || {};
  
  if (!status) return res.status(400).json({ error: 'Status is required' });
  
  const order = await query.get(
    `SELECT o.*, u.username, u.full_name, u.email, u.phone 
     FROM orders o
     JOIN users u ON o.user_id = u.id
     WHERE o.id = ?`,
    [orderId]
  );
  
  if (!order) return res.status(404).json({ error: 'Order not found' });
  
  if (status === 'cancelled' && order.status !== 'cancelled') {
    const orderItems = await query.all('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    for (const item of orderItems) {
      await query.run('UPDATE items SET quantity = quantity + ? WHERE id = ?', [item.quantity, item.item_id]);
    }
  }
  
  await query.run('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
  
  const statusMessages = {
    pending: 'Ваш заказ принят в обработку',
    processing: 'Заказ обрабатывается',
    shipped: 'Заказ отправлен',
    delivered: 'Заказ доставлен',
    cancelled: 'Заказ отменён'
  };
  
  await query.run(
    'INSERT INTO notifications (user_id, order_id, message, status) VALUES (?, ?, ?, ?)',
    [order.user_id, orderId, statusMessages[status] || `Статус изменён на ${status}`, status]
  );
  
  const updatedOrder = await query.get('SELECT * FROM orders WHERE id = ?', [orderId]);
  
  res.json({ 
    ...updatedOrder, 
    customer: {
      username: order.username,
      full_name: order.full_name,
      email: order.email,
      phone: order.phone
    }
  });
}));

// ============ Notification Routes ============
app.get('/api/notifications', requireAuth, asyncHandler(async (req, res) => {
  const user = await query.get('SELECT id FROM users WHERE username = ?', [req.user.username]);
  if (!user) return res.status(404).json({ error: 'User not found' });
  
  const notifications = await query.all(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
    [user.id]
  );
  res.json(notifications);
}));

// ============ AI Assistant Route ============
app.post('/api/ai/chat', requireAuth, asyncHandler(async (req, res) => {
  const { message } = req.body;
  
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }
  
  // Инициализируем клиент при первом запросе
  if (!aiClient) {
    aiClient = initGigaChat();
    if (!aiClient) {
      return res.status(503).json({ error: 'AI assistant is unavailable. Please check server configuration.' });
    }
  }
  
  const startTime = Date.now();
  
  try {
    console.log('📤 Sending request to GigaChat:', message.substring(0, 100));
    
    const response = await aiClient.chat({
      messages: [
        { 
          role: 'system', 
          content: `Ты — дружелюбный AI-ассистент интернет-магазина игровой атрибутики.
          Магазин продает значки с персонажами из игр (Honkai: Star Rail и другие).
          Отвечай кратко, дружелюбно и по делу. Используй смайлики где уместно.
          Если вопрос не связан с магазином, вежливо предложи вернуться к теме покупок.` 
        },
        { role: 'user', content: message }
      ],
      temperature: 0.7,
      max_tokens: 500,
    });
    
    const assistantMessage = response.choices?.[0]?.message?.content;
    
    if (!assistantMessage) {
      throw new Error('Empty response from GigaChat');
    }
    
    const endTime = Date.now();
    console.log(`📥 Response from GigaChat received in ${endTime - startTime}ms`);
    
    res.json({ reply: assistantMessage });
    
  } catch (error) {
    console.error('❌ GigaChat API Error:', error.message);
    res.status(500).json({ error: 'Failed to get response from AI assistant.' });
  }
}));

// ============ Health Check ============
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// ============ Static Files for Production ============
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'build', 'index.html'));
  });
}

// ============ Error Handling ============
app.use(errorHandler);

// ============ Server Start ============
initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🚀 Server running on http://localhost:${PORT}`);
      console.log(`📦 Database: ${DB_PATH}`);
      console.log(`📁 Uploads: ${UPLOADS_DIR}`);
      console.log(`🔐 AI Assistant: ${process.env.GIGACHAT_CREDENTIALS ? '✅ Configured' : '❌ Not configured'}`);
      console.log(`🔒 SSL Check: ${process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0' ? '⚠️ Disabled (dev mode)' : '✅ Enabled'}\n`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });