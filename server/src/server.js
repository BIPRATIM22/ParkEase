import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import pool from './config/db.js';
import dashboardRouter from './routes/dashboard.js';
import slotsRouter from './routes/slots.js';
import parkingRouter from './routes/parking.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

dotenv.config();
const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) { next(err); }
});

app.use('/api/dashboard', dashboardRouter);
app.use('/api/slots', slotsRouter);
app.use('/api/parking', parkingRouter);
app.use(notFound);
app.use(errorHandler);

const port = Number(process.env.PORT || 5000);
app.listen(port, () => console.log(`Parking API running at http://localhost:${port}`));
