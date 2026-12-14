import { StyleSheet } from 'react-native';

import { Colores } from '@/constants/colores';

// Estilos compartidos por login y registro
export const estilosAuth = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colores.fondo },
  contenido: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14 },
  titulo: { fontSize: 28, fontWeight: 'bold', color: Colores.primario },
  subtitulo: { fontSize: 15, color: Colores.textoSuave, marginBottom: 8 },
  error: { color: Colores.error },
  boton: { backgroundColor: Colores.primario, borderRadius: 8, padding: 14, alignItems: 'center', marginTop: 4 },
  botonDeshabilitado: { opacity: 0.5 },
  textoBoton: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16 },
  enlace: { color: Colores.primario, textAlign: 'center', marginTop: 8, fontWeight: '600' },
});