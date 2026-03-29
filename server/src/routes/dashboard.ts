import { Router, Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { get, all } from '../db/database';

const router = Router();

// Get dashboard stats
router.get('/', (req: AuthRequest, res: Response) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
    
    // Today's appointments
    const todayAppointments = all<any>(
      `SELECT 
        a.*,
        c.name as client_name,
        c.phone as client_phone,
        s.name as service_name,
        s.price as service_price
      FROM appointments a
      JOIN clients c ON a.client_id = c.id
      JOIN services s ON a.service_id = s.id
      WHERE a.user_id = ? AND a.date = ?
      ORDER BY a.time`,
      [req.userId, today]
    );
    
    // This week's appointments
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    
    const weekAppointments = get<{ count: number }>(
      `SELECT COUNT(*) as count FROM appointments 
       WHERE user_id = ? AND date BETWEEN ? AND ?`,
      [req.userId, weekStart.toISOString().split('T')[0], weekEnd.toISOString().split('T')[0]]
    );
    
    // Month revenue
    const monthRevenue = get<{ total: number }>(
      `SELECT COALESCE(SUM(s.price), 0) as total 
       FROM appointments a
       JOIN services s ON a.service_id = s.id
       WHERE a.user_id = ? AND a.date >= ? AND a.status IN ('confirmed', 'completed')`,
      [req.userId, monthStart]
    );
    
    // New clients this month
    const newClients = get<{ count: number }>(
      `SELECT COUNT(*) as count FROM clients 
       WHERE user_id = ? AND created_at >= ?`,
      [req.userId, monthStart]
    );
    
    // No-show rate (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const appointmentStats = get<{ total: number; no_shows: number }>(
      `SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'no_show' THEN 1 ELSE 0 END) as no_shows
       FROM appointments 
       WHERE user_id = ? AND date >= ?`,
      [req.userId, thirtyDaysAgo.toISOString().split('T')[0]]
    );
    
    const noShowRate = appointmentStats && appointmentStats.total > 0
      ? Math.round((appointmentStats.no_shows / appointmentStats.total) * 100)
      : 0;
    
    res.json({
      today_appointments: todayAppointments,
      week_appointments_count: weekAppointments?.count || 0,
      month_revenue: monthRevenue?.total || 0,
      new_clients_count: newClients?.count || 0,
      no_show_rate: noShowRate
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
