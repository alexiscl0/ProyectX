import { Router } from 'express';
import * as reservasController from '../controllers/reservas.controller.js';

const router = Router();

router.get('/', reservasController.listar);
router.get('/:id', reservasController.obtener);
router.post('/', reservasController.crear);
router.put('/:id', reservasController.actualizar);
router.patch('/:id', reservasController.actualizar);
router.delete('/:id', reservasController.eliminar);

export default router;
