/**
 * Envuelve controladores async para capturar errores y enviarlos
 * al middleware de manejo de errores sin repetir try/catch.
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
