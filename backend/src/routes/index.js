import { Router } from 'express';
import authRoutes from './auth.routes.js';
import usuariosRoutes from './usuarios.routes.js';
import vehiculosRoutes from './vehiculos.routes.js';
import reservasRoutes from './reservas.routes.js';
import preciosRoutes from './precios.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/vehiculos', vehiculosRoutes);
router.use('/reservas', reservasRoutes);
router.use('/precios', preciosRoutes);

export default router;
