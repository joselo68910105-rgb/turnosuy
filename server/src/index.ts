import express from 'express';
import cors from 'cors';
import { initDatabase } from './db/database';
import { authMiddleware } from './middleware/auth';
import authRoutes from './routes/auth';
import clientsRoutes from './routes/clients';
import servicesRoutes from './routes/services';
import appointmentsRoutes from './routes/appointments';
import settingsRoutes from './routes/settings';
import dashboardRoutes from './routes/dashboard';

const app = express();
const PORT = process.env.PORT || 31416;

// Middleware
app.use(cors());
app.use(express.json());

// Public routes
app.use('/api/auth', authRoutes);

// Protected routes
app.use('/api/clients', authMiddleware, clientsRoutes);
app.use('/api/services', authMiddleware, servicesRoutes);
app.use('/api/appointments', authMiddleware, appointmentsRoutes);
app.use('/api/settings', authMiddleware, settingsRoutes);
app.use('/api/dashboard', authMiddleware, dashboardRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize database and start server
initDatabase();

app.listen(PORT, () => {
  console.log(`✓ TurnosUY server running on port ${PORT}`);
  console.log(`✓ API available at http://localhost:${PORT}/api`);
});
