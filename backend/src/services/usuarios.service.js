import bcrypt from 'bcryptjs';
import * as usuariosRepository from '../repositories/usuarios.repository.js';
import { ApiError } from '../utils/ApiError.js';
import {
  assertEmail,
  assertEnum,
  assertMinLength,
  parseId,
  ROLES,
  requireFields,
} from '../utils/validators.js';

const SALT_ROUNDS = 10;

export const listar = () => usuariosRepository.findAll();

export const obtener = async (idValue) => {
  const id = parseId(idValue);
  const usuario = await usuariosRepository.findById(id);
  if (!usuario) {
    throw ApiError.notFound('Usuario no encontrado');
  }
  return usuario;
};

export const crear = async (body = {}) => {
  requireFields(body, ['nombre', 'email', 'password']);

  const nombre = assertMinLength(body.nombre, 3, 'nombre');
  const email = assertEmail(body.email);
  const password = assertMinLength(body.password, 6, 'password');
  const rol = body.rol ? assertEnum(body.rol, ROLES, 'rol') : 'cliente';
  const telefono = body.telefono ? String(body.telefono).trim() : null;

  if (await usuariosRepository.findByEmail(email)) {
    throw ApiError.conflict('El email ya está registrado');
  }

  return usuariosRepository.create({
    nombre,
    email,
    password: await bcrypt.hash(password, SALT_ROUNDS),
    telefono,
    rol,
  });
};

export const actualizar = async (idValue, body = {}) => {
  const id = parseId(idValue);
  const actual = await usuariosRepository.findById(id);
  if (!actual) {
    throw ApiError.notFound('Usuario no encontrado');
  }

  const cambios = {};

  if (body.nombre !== undefined) {
    cambios.nombre = assertMinLength(body.nombre, 3, 'nombre');
  }
  if (body.email !== undefined) {
    const email = assertEmail(body.email);
    const existente = await usuariosRepository.findByEmail(email);
    if (existente && existente.id !== id) {
      throw ApiError.conflict('El email ya está registrado');
    }
    cambios.email = email;
  }
  if (body.password !== undefined) {
    cambios.password = await bcrypt.hash(
      assertMinLength(body.password, 6, 'password'),
      SALT_ROUNDS,
    );
  }
  if (body.telefono !== undefined) {
    cambios.telefono = body.telefono ? String(body.telefono).trim() : null;
  }
  if (body.rol !== undefined) {
    cambios.rol = assertEnum(body.rol, ROLES, 'rol');
  }

  return usuariosRepository.update(id, cambios);
};

export const eliminar = async (idValue) => {
  const id = parseId(idValue);
  const eliminado = await usuariosRepository.remove(id);
  if (!eliminado) {
    throw ApiError.notFound('Usuario no encontrado');
  }
  return eliminado;
};
