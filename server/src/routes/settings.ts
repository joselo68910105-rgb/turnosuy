import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { get, run } from '../db/database';

const router = Router();

interface Settings {
  id: string;
  user_id: string;
  working_hours_start: string;
  working_hours_end: string;
  working_days: string;
  reminder_hours_before: number;
  reminder_message: string;
}

// Get settings
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const settings = get<Settings>(
      'SELECT * FROM settings WHERE user_id = ?',
      [req.userId]
    );
    
    if (!settings) {
      return res.status(404).json({ error: 'Settings not found' });
    }
    
    res.json({
      ...settings,
      working_days: settings.working_days.split(',').map(Number)
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update settings
router.put('/', (req: AuthRequest, res: Response) => {
  try {
    const { working_hours_start, working_hours_end, working_days, reminder_hours_before, reminder_message } = req.body;
    
    const existing = get<Settings>(
      'SELECT * FROM settings WHERE user_id = ?',
      [req.userId]
    );
    
    if (!existing) {
      return res.status(404).json({ error: 'Settings not found' });
    }
    
    const workingDaysStr = Array.isArray(working_days) 
      ? working_days.join(',') 
      : (working_days ?? existing.working_days);
    
    run(
      `UPDATE settings 
       SET working_hours_start = ?, working_hours_end = ?, working_days = ?, 
           reminder_hours_before = ?, reminder_message = ?
       WHERE user_id = ?`,
      [
        working_hours_start ?? existing.working_hours_start,
        working_hours_end ?? existing.working_hours_end,
        workingDaysStr,
        reminder_hours_before ?? existing.reminder_hours_before,
        reminder_message ?? existing.reminder_message,
        req.userId
      ]
    );
    
    const settings = get<Settings>(
      'SELECT * FROM settings WHERE user_id = ?',
      [req.userId]
    );
    
    res.json({
      ...settings,
      working_days: settings?.working_days.split(',').map(Number)
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
