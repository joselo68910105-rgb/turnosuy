import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { uuid, run, get, all } from '../db/database';

const router = Router();

interface Appointment {
  id: string;
  user_id: string;
  client_id: string;
  service_id: string;
  date: string;
  time: string;
  duration_minutes: number;
  status: string;
  notes: string | null;
  reminder_sent: number;
  created_at: string;
  updated_at: string;
}

interface AppointmentWithDetails extends Appointment {
  client_name: string;
  client_phone: string | null;
  service_name: string;
  service_price: number | null;
}

// List appointments by date
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const { date, start_date, end_date } = req.query;
    
    let sql = `
      SELECT 
        a.*,
        c.name as client_name,
        c.phone as client_phone,
        s.name as service_name,
        s.price as service_price
      FROM appointments a
      JOIN clients c ON a.client_id = c.id
      JOIN services s ON a.service_id = s.id
      WHERE a.user_id = ?
    `;
    const params: any[] = [req.userId];
    
    if (date) {
      sql += ' AND a.date = ?';
      params.push(date as string);
    } else if (start_date && end_date) {
      sql += ' AND a.date BETWEEN ? AND ?';
      params.push(start_date as string, end_date as string);
    }
    
    sql += ' ORDER BY a.date, a.time';
    
    const appointments = all<AppointmentWithDetails>(sql, params);
    res.json(appointments);
  } catch (error) {
    console.error('List appointments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single appointment
router.get('/:id', (req: AuthRequest, res: Response) => {
  try {
    const appointment = get<AppointmentWithDetails>(
      `SELECT 
        a.*,
        c.name as client_name,
        c.phone as client_phone,
        s.name as service_name,
        s.price as service_price
      FROM appointments a
      JOIN clients c ON a.client_id = c.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ? AND a.user_id = ?`,
      [req.params.id, req.userId]
    );
    
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    
    res.json(appointment);
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create appointment
router.post('/', (req: AuthRequest, res: Response) => {
  try {
    const { client_id, service_id, date, time, notes } = req.body;
    
    if (!client_id || !service_id || !date || !time) {
      return res.status(400).json({ error: 'client_id, service_id, date and time are required' });
    }
    
    // Get service duration
    const service = get<{ duration_minutes: number }>(
      'SELECT duration_minutes FROM services WHERE id = ? AND user_id = ?',
      [service_id, req.userId]
    );
    
    if (!service) {
      return res.status(400).json({ error: 'Service not found' });
    }
    
    const id = uuid();
    run(
      `INSERT INTO appointments 
        (id, user_id, client_id, service_id, date, time, duration_minutes, notes) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.userId, client_id, service_id, date, time, service.duration_minutes, notes || null]
    );
    
    const appointment = get<AppointmentWithDetails>(
      `SELECT 
        a.*,
        c.name as client_name,
        c.phone as client_phone,
        s.name as service_name,
        s.price as service_price
      FROM appointments a
      JOIN clients c ON a.client_id = c.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ?`,
      [id]
    );
    
    res.status(201).json(appointment);
  } catch (error) {
    console.error('Create appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update appointment
router.put('/:id', (req: AuthRequest, res: Response) => {
  try {
    const { client_id, service_id, date, time, notes } = req.body;
    
    const existing = get<Appointment>(
      'SELECT * FROM appointments WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    
    const serviceId = service_id ?? existing.service_id;
    const service = get<{ duration_minutes: number }>(
      'SELECT duration_minutes FROM services WHERE id = ?',
      [serviceId]
    );
    
    run(
      `UPDATE appointments 
       SET client_id = ?, service_id = ?, date = ?, time = ?, duration_minutes = ?, notes = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [
        client_id ?? existing.client_id,
        serviceId,
        date ?? existing.date,
        time ?? existing.time,
        service?.duration_minutes ?? existing.duration_minutes,
        notes ?? existing.notes,
        req.params.id
      ]
    );
    
    const appointment = get<AppointmentWithDetails>(
      `SELECT 
        a.*,
        c.name as client_name,
        c.phone as client_phone,
        s.name as service_name,
        s.price as service_price
      FROM appointments a
      JOIN clients c ON a.client_id = c.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ?`,
      [req.params.id]
    );
    
    res.json(appointment);
  } catch (error) {
    console.error('Update appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update appointment status
router.patch('/:id/status', (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    
    const validStatuses = ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    const existing = get<Appointment>(
      'SELECT * FROM appointments WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    
    run(
      'UPDATE appointments SET status = ?, updated_at = datetime(\'now\') WHERE id = ?',
      [status, req.params.id]
    );
    
    const appointment = get<AppointmentWithDetails>(
      `SELECT 
        a.*,
        c.name as client_name,
        c.phone as client_phone,
        s.name as service_name,
        s.price as service_price
      FROM appointments a
      JOIN clients c ON a.client_id = c.id
      JOIN services s ON a.service_id = s.id
      WHERE a.id = ?`,
      [req.params.id]
    );
    
    res.json(appointment);
  } catch (error) {
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete appointment
router.delete('/:id', (req: AuthRequest, res: Response) => {
  try {
    const existing = get<Appointment>(
      'SELECT * FROM appointments WHERE id = ? AND user_id = ?',
      [req.params.id, req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Appointment not found' });
    }
    
    run('DELETE FROM appointments WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    console.error('Delete appointment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
