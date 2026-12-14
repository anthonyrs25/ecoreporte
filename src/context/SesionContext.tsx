import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import {
    crearSesion,
    eliminarSesion,
    registrarUsuario,
    usuarioDeSesion,
    verificarCredenciales,
    type Usuario,
} from '@/db/usuarios';
import type { DatosRegistro } from '@/seguridad/validacion';
import { guardarPerfil } from '@/storage/perfil';
import { borrarToken, guardarToken, leerToken } from '@/storage/sesion';

const MAX_INTENTOS = 3;
const SEGUNDOS_BLOQUEO = 30;

type ValorSesion = {
  usuario: Usuario | null;
  cargando: boolean; // true mientras revisamos si había una sesión guardada
  bloqueadoHasta: number | null; // fecha (ms) hasta la que el login está bloqueado
  registrar: (datos: DatosRegistro, barrio: string) => Promise<void>;
  iniciarSesion: (correo: string, contrasena: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
};

const SesionContext = createContext<ValorSesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [intentosFallidos, setIntentosFallidos] = useState(0);
  const [bloqueadoHasta, setBloqueadoHasta] = useState<number | null>(null);

  // Al abrir la app: ¿hay un token guardado y sigue vigente?
  useEffect(() => {
    (async () => {
      const token = await leerToken();
      if (token) {
        const u = await usuarioDeSesion(db, token);
        if (u) setUsuario(u);
        else await borrarToken(); // token vencido o inválido
      }
      setCargando(false);
    })();
  }, [db]);

  const abrirSesion = useCallback(
    async (u: Usuario) => {
      const token = await crearSesion(db, u.id);
      await guardarToken(token);
      setUsuario(u);
    },
    [db]
  );

  const registrar = useCallback(
    async (datos: DatosRegistro, barrio: string) => {
      const nuevo = await registrarUsuario(db, datos);
      if (barrio.trim()) await guardarPerfil(nuevo.id, { barrio: barrio.trim() });
      await abrirSesion(nuevo);
    },
    [db, abrirSesion]
  );

  const iniciarSesion = useCallback(
    async (correo: string, contrasena: string) => {
      if (bloqueadoHasta && Date.now() < bloqueadoHasta) {
        const faltan = Math.ceil((bloqueadoHasta - Date.now()) / 1000);
        throw new Error(`Demasiados intentos. Espera ${faltan} s.`);
      }
      try {
        const u = await verificarCredenciales(db, correo, contrasena);
        setIntentosFallidos(0);
        setBloqueadoHasta(null);
        await abrirSesion(u);
      } catch (e) {
        const intentos = intentosFallidos + 1;
        if (intentos >= MAX_INTENTOS) {
          setIntentosFallidos(0);
          setBloqueadoHasta(Date.now() + SEGUNDOS_BLOQUEO * 1000);
          throw new Error(`Demasiados intentos. Espera ${SEGUNDOS_BLOQUEO} s.`);
        }
        setIntentosFallidos(intentos);
        throw e;
      }
    },
    [db, abrirSesion, bloqueadoHasta, intentosFallidos]
  );

  const cerrarSesion = useCallback(async () => {
    const token = await leerToken();
    if (token) await eliminarSesion(db, token); // invalida el token también en la base
    await borrarToken();
    setUsuario(null);
  }, [db]);

  return (
    <SesionContext.Provider value={{ usuario, cargando, bloqueadoHasta, registrar, iniciarSesion, cerrarSesion }}>
      {children}
    </SesionContext.Provider>
  );
}

/** Hook para usar la sesión en cualquier pantalla. */
export function useSesion(): ValorSesion {
  const valor = useContext(SesionContext);
  if (!valor) throw new Error('useSesion debe usarse dentro de <SesionProvider>');
  return valor;
}