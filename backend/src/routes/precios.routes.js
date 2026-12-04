import { Router } from 'express';
import * as preciosController from '../controllers/precios.controller.js';

const router = Router();

router.get('/', preciosController.listar);
router.get('/:id', preciosController.obtener);
router.post('/', preciosController.crear);
router.put('/:id', preciosController.actualizar);
router.patch('/:id', preciosController.actualizar);
router.delete('/:id', preciosController.eliminar);

export default router;
