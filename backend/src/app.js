import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRoutes from './routes/index.js';
import { errorHandler, notFound } from './middlewares/errorHandler.js';
import { testConnection } from './database/pool.js';

const app = express();

const allowedOrigins = env.corsOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Sin origen (Postman, curl) o comodín: permitido.
      if (!origin || env.corsOrigin === '*' || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const error = new Error(`Origen no permitido por CORS: ${origin}`);
      error.status = 403;
      return callback(error);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Logger sencillo de peticiones.
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(
      `[api] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start} ms)`,
    );
  });
  next();
});

app.get('/', (req, res) => {
  res.json({
    mensaje: 'ParkPro API - Sistema de Estacionamiento',
    version: '2.0.0',
    arquitectura: 'Node.js + Express + PostgreSQL',
    documentacion: 'Ver README.md y docs/API.md',
    endpoints: {
      auth: {
        registro: 'POST /api/auth/registro',
        login: 'POST /api/auth/login',
        perfil: 'GET /api/auth/perfil/:id',
      },
      usuarios: 'GET/POST /api/usuarios | GET/PUT/PATCH/DELETE /api/usuarios/:id',
      vehiculos: 'GET/POST /api/vehiculos | GET/PUT/PATCH/DELETE /api/vehiculos/:id',
      reservas: 'GET/POST /api/reservas | GET/PUT/PATCH/DELETE /api/reservas/:id',
      precios: 'GET/POST /api/precios | GET/PUT/PATCH/DELETE /api/precios/:id',
      estado: 'GET /api/estado',
    },
  });
});

app.get('/api/estado', async (req, res) => {
  try {
    const ahora = await testConnection();
    res.json({
      estado: 'OK',
      base_datos: 'Conectada',
      servidor: 'Node.js + Express',
      ahora,
    });
  } catch (error) {
    res.status(500).json({
      estado: 'ERROR',
      base_datos: 'Desconectada',
      error: error.message,
    });
  }
});

app.use('/api', apiRoutes);

app.use(notFound);
app.use(errorHandler);

const start = async () => {
  try {
    const ahora = await testConnection();
    console.log(`[db] PostgreSQL conectado correctamente (${ahora})`);
  } catch (error) {
    console.warn(
      `[db] No se pudo conectar a PostgreSQL: ${error.message}. ` +
        'Revisa tu archivo .env y ejecuta "npm run db:init".',
    );
  }

  app.listen(env.port, () => {
    console.log(`[server] ParkPro API escuchando en http://localhost:${env.port}`);
    console.log(`[server] Entorno: ${env.nodeEnv}`);
  });
};

start();

export default app;
