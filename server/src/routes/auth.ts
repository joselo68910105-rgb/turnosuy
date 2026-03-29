import { Router, Response } from 'express';
import bcrypt from 'bcrypt';
import { AuthRequest } from '../middleware/auth';
import { db, uuid, run, get } from '../db/database';
import { generateToken } from '../middleware/auth';

const router = Router();

interface User {
  id: string;
  email: string;
  password_hash: string;
  business_name: string;
  phone: string | null;
  whatsapp_number: string | null;
  created_at: string;
}

// Register new business
router.post('/register', async (req, res: Response) => {
  try {
    const { email, password, business_name, phone, whatsapp_number } = req.body;
    
    if (!email || !password || !business_name) {
      return res.status(400).json({ error: 'Email, password and business_name required' });
    }
    
    // Check if email exists
    const existing = get<User>('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }
    
    // Hash password
    const password_hash = await bcrypt.hash(password, 10);
    
    // Create user
    const userId = uuid();
    run(
      'INSERT INTO users (id, email, password_hash, business_name, phone, whatsapp_number) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, email, password_hash, business_name, phone || null, whatsapp_number || null]
    );
    
    // Create default settings
    const settingsId = uuid();
    run(
      'INSERT INTO settings (id, user_id) VALUES (?, ?)',
      [settingsId, userId]
    );
    
    const token = generateToken(userId);
    
    res.status(201).json({
      token,
      user: {
        id: userId,
        email,
        business_name,
        phone,
        whatsapp_number
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', async (req, res: Response) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    
    const user = get<User>('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const token = generateToken(user.id);
    
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        business_name: user.business_name,
        phone: user.phone,
        whatsapp_number: user.whatsapp_number
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
