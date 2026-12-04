import { Router } from 'express';
import * as vehiculosController from '../controllers/vehiculos.controller.js';

const router = Router();

router.get('/', vehiculosController.listar);
router.get('/:id', vehiculosController.obtener);
router.post('/', vehiculosController.crear);
router.put('/:id', vehiculosController.actualizar);
router.patch('/:id', vehiculosController.actualizar);
router.delete('/:id', vehiculosController.eliminar);

export default router;
