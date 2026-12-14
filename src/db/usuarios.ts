import type { SQLiteDatabase } from 'expo-sqlite';

import { compararSeguro, generarSal, generarToken, hashContrasena } from '@/seguridad/cifrado';
import { normalizarCorreo, validarRegistro, type DatosRegistro } from '@/seguridad/validacion';

export type Usuario = { id: number; nombre: string; correo: string };

// Mismo mensaje para "no existe" y "contraseña mala": no revelamos qué correos están registrados
export const ERROR_CREDENCIALES = 'Correo o contraseña incorrectos.';
const DIAS_SESION = 7;

/** Crea la cuenta. Guarda hash + sal, nunca la contraseña. */
export async function registrarUsuario(db: SQLiteDatabase, datos: DatosRegistro): Promise<Usuario> {
  const error = validarRegistro(datos);
  if (error) throw new Error(error);

  const correo = normalizarCorreo(datos.correo);
  const existe = await db.getFirstAsync<{ id: number }>('SELECT id FROM usuarios WHERE correo = ?', correo);
  if (existe) throw new Error('Ese correo ya está registrado.');

  const sal = generarSal();
  const hash = await hashContrasena(datos.contrasena, sal);
  const resultado = await db.runAsync(
    'INSERT INTO usuarios (nombre, correo, hash, sal, creado_en) VALUES (?, ?, ?, ?, ?)',
    datos.nombre.trim(),
    correo,
    hash,
    sal,
    new Date().toISOString()
  );
  const id = resultado.lastInsertRowId;

  // Los reportes de la semana 7 (sin dueño) pasan al primer usuario que se registra
  await db.runAsync('UPDATE reportes SET usuario_id = ? WHERE usuario_id IS NULL', id);

  return { id, nombre: datos.nombre.trim(), correo };
}

/** Comprueba correo y contraseña. Devuelve el usuario o lanza ERROR_CREDENCIALES. */
export async function verificarCredenciales(db: SQLiteDatabase, correo: string, contrasena: string): Promise<Usuario> {
  const fila = await db.getFirstAsync<Usuario & { hash: string; sal: string }>(
    'SELECT id, nombre, correo, hash, sal FROM usuarios WHERE correo = ?',
    normalizarCorreo(correo)
  );
  if (!fila) throw new Error(ERROR_CREDENCIALES);

  const hashIngresado = await hashContrasena(contrasena, fila.sal);
  if (!compararSeguro(hashIngresado, fila.hash)) throw new Error(ERROR_CREDENCIALES);

  return { id: fila.id, nombre: fila.nombre, correo: fila.correo };
}

/** Crea una sesión que vence en 7 días y devuelve su token. */
export async function crearSesion(db: SQLiteDatabase, usuarioId: number): Promise<string> {
  const token = generarToken();
  const expira = new Date(Date.now() + DIAS_SESION * 24 * 60 * 60 * 1000).toISOString();
  await db.runAsync('INSERT INTO sesiones (token, usuario_id, expira_en) VALUES (?, ?, ?)', token, usuarioId, expira);
  return token;
}

/** Busca al dueño de un token que no haya vencido. */
export async function usuarioDeSesion(db: SQLiteDatabase, token: string): Promise<Usuario | null> {
  return await db.getFirstAsync<Usuario>(
    `SELECT u.id, u.nombre, u.correo
       FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
      WHERE s.token = ? AND s.expira_en > ?`,
    token,
    new Date().toISOString()
  );
}

export async function eliminarSesion(db: SQLiteDatabase, token: string): Promise<void> {
  await db.runAsync('DELETE FROM sesiones WHERE token = ?', token);
}