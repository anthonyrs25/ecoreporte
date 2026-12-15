import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colores } from '@/constants/colores';
import { CATEGORIAS, type Reporte } from '@/db/reportes';
import { formatoCoordenadas } from '@/nativo/ubicacion';

type Props = {
  reporte: Reporte;
  onAlternar: (r: Reporte) => void;
  onEliminar: (r: Reporte) => void;
};

export default function ReporteItem({ reporte, onAlternar, onEliminar }: Props) {
  const cat = CATEGORIAS.find((c) => c.valor === reporte.categoria);
  const tieneUbicacion = reporte.latitud !== null && reporte.longitud !== null;

  return (
    <View style={styles.tarjeta}>
      {reporte.foto_uri ? (
        <Image source={{ uri: reporte.foto_uri }} style={styles.miniatura} accessibilityLabel="Foto del reporte" />
      ) : (
        <Text style={styles.icono}>{cat?.icono ?? '📌'}</Text>
      )}
      <View style={styles.info}>
        <Text style={[styles.titulo, reporte.resuelto && styles.tachado]}>{reporte.titulo}</Text>
        <Text style={styles.detalle}>
          {cat?.icono} {cat?.etiqueta} · {reporte.barrio} · {new Date(reporte.creado_en).toLocaleDateString()}
        </Text>
        {tieneUbicacion && (
          <Text style={styles.detalle}>📍 {formatoCoordenadas(reporte.latitud!, reporte.longitud!)}</Text>
        )}
      </View>
      <Pressable onPress={() => onAlternar(reporte)} style={styles.boton} hitSlop={8}>
        <Text style={[styles.textoBoton, { color: Colores.exito }]}>✓</Text>
      </Pressable>
      <Pressable onPress={() => onEliminar(reporte)} style={styles.boton} hitSlop={8}>
        <Text style={[styles.textoBoton, { color: Colores.error }]}>✕</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: Colores.tarjeta, borderRadius: 12, padding: 12,
    marginBottom: 8, borderWidth: 1, borderColor: Colores.borde,
  },
  icono: { fontSize: 24, width: 56, textAlign: 'center' },
  miniatura: { width: 56, height: 56, borderRadius: 8, backgroundColor: Colores.borde },
  info: { flex: 1 },
  titulo: { fontSize: 16, fontWeight: '600', color: Colores.texto },
  tachado: { textDecorationLine: 'line-through', color: Colores.textoSuave },
  detalle: { fontSize: 12, color: Colores.textoSuave, marginTop: 2 },
  boton: { padding: 6 },
  textoBoton: { fontSize: 20, fontWeight: 'bold' },
});