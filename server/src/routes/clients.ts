import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { uuid, run, get, all } from '../db/database';

const router = Router();

interface Client {
  id: string;
  user_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  is_frequent: number;
  created_at: string;
}

// List all clients
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const clients = all<Client>(
      'SELECT * FROM clients WHERE user_id = ? ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(clients.map(c => ({ ...c, is_frequent: Boolean(c.is_frequent) })));
  } catch (error) {
    console.error('List clients error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single client
router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const client = get<Client>(
      'SELECT * FROM clients WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    res.json({ ...client, is_frequent: Boolean(client.is_frequent) });
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create client
router.post('/', (req: AuthRequest, res: Response) => {
  try {
    const { name, phone, email, notes, is_frequent } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    const id = uuid();
    run(
      'INSERT INTO clients (id, user_id, name, phone, email, notes, is_frequent) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, req.userId, name, phone || null, email || null, notes || null, is_frequent ? 1 : 0]
    );
    
    const client = get<Client>('SELECT * FROM clients WHERE id = ?', [id]);
    res.status(201).json({ ...client, is_frequent: Boolean(client?.is_frequent) });
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update client
router.put('/:id', (req: AuthRequest, res: Response) => {
  try {
    const { name, phone, email, notes, is_frequent } = req.body;
    
    const existing = get<Client>(
      'SELECT * FROM clients WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    run(
      'UPDATE clients SET name = ?, phone = ?, email = ?, notes = ?, is_frequent = ? WHERE id = ?',
      [
        name ?? existing.name,
        phone ?? existing.phone,
        email ?? existing.email,
        notes ?? existing.notes,
        is_frequent !== undefined ? (is_frequent ? 1 : 0) : existing.is_frequent,
        req.params.id
      ]
    );
    
    const client = get<Client>('SELECT * FROM clients WHERE id = ?', [req.params.id]);
    res.json({ ...client, is_frequent: Boolean(client?.is_frequent) });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete client
router.delete('/:id', (req: AuthRequest, res: Response) => {
  try {
    const existing = get<Client>(
      'SELECT * FROM clients WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    run('DELETE FROM clients WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
