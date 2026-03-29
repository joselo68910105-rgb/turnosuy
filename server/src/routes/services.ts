import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { uuid, run, get, all } from '../db/database';

const router = Router();

interface Service {
  id: string;
  user_id: string;
  name: string;
  duration_minutes: number;
  price: number | null;
  created_at: string;
}

// List all services
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const services = all<Service>(
      'SELECT * FROM services WHERE user_id = ? ORDER BY name',
      [req.userId]
    );
    res.json(services);
  } catch (error) {
    console.error('List services error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create service
router.post('/', (req: AuthRequest, res: Response) => {
  try {
    const { name, duration_minutes, price } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }
    
    const id = uuid();
    run(
      'INSERT INTO services (id, user_id, name, duration_minutes, price) VALUES (?, ?, ?, ?, ?)',
      [id, req.userId, name, duration_minutes || 30, price || null]
    );
    
    const service = get<Service>('SELECT * FROM services WHERE id = ?', [id]);
    res.status(201).json(service);
  } catch (error) {
    console.error('Create service error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update service
router.put('/:id', (req: AuthRequest, res: Response) => {
  try {
    const { name, duration_minutes, price } = req.body;
    
    const existing = get<Service>(
      'SELECT * FROM services WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Service not found' });
    }
    
    run(
      'UPDATE services SET name = ?, duration_minutes = ?, price = ? WHERE id = ?',
      [
        name ?? existing.name,
        duration_minutes ?? existing.duration_minutes,
        price ?? existing.price,
        req.params.id
      ]
    );
    
    const service = get<Service>('SELECT * FROM services WHERE id = ?', [req.params.id]);
    res.json(service);
  } catch (error) {
    console.error('Update service error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete service
router.delete('/:id', (req: AuthRequest, res: Response) => {
  try {
    const existing = get<Service>(
      'SELECT * FROM services WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Service not found' });
    }
    
    run('DELETE FROM services WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete service error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
