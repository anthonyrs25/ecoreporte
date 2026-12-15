import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const disponible = Platform.OS !== 'web'; // en el navegador no hay notificaciones locales

/** Se llama una vez al abrir la app (en _layout.tsx). */
export async function configurarNotificaciones(): Promise<void> {
  if (!disponible) return;

  // Qué hacer si llega una notificación con la app abierta: mostrarla igual
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  // Android necesita un canal para mostrar notificaciones.
  // Expo Go no permite crear canales propios: si falla, se usa el canal por defecto.
  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('reportes', {
        name: 'Reportes',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    } catch {
      console.log('Canal de notificaciones no disponible en Expo Go; se usa el canal por defecto.');
    }
  }
}

/** Pide permiso (Android 13+ e iOS lo exigen). Devuelve true si se concedió. */
export async function pedirPermisoNotificaciones(): Promise<boolean> {
  if (!disponible) return false;
  const actual = await Notifications.getPermissionsAsync();
  if (actual.granted) return true;
  const nuevo = await Notifications.requestPermissionsAsync();
  return nuevo.granted;
}

/** Notificación local inmediata al guardar un reporte. */
export async function notificarReporteGuardado(titulo: string, pendientes: number): Promise<void> {
  try {
    if (!(await pedirPermisoNotificaciones())) return; // sin permiso: la app sigue funcionando
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Reporte guardado 🌱',
        body: `"${titulo}". Tienes ${pendientes} ${pendientes === 1 ? 'reporte pendiente' : 'reportes pendientes'}.`,
      },
      trigger: null, // null = mostrar ahora
    });
  } catch {
    console.log('No se pudo mostrar la notificación.'); // el reporte ya se guardó: no es grave
  }
}