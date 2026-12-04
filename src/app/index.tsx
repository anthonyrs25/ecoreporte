import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import ReporteItem from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import {
  cambiarEstado, CATEGORIAS, contarPendientes, crearReporte, eliminarReporte,
  listarReportes, validarReporte, type Categoria, type Reporte,
} from '@/db/reportes';
import { obtenerPerfil } from '@/storage/perfil';

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [pendientes, setPendientes] = useState(0);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [barrio, setBarrio] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  const cargar = useCallback(async () => {
    setReportes(await listarReportes(db));
    setPendientes(await contarPendientes(db));
  }, [db]);

  // Cada vez que entras a esta pestaña: recarga la lista y precarga el barrio del perfil
  useFocusEffect(
    useCallback(() => {
      cargar();
      obtenerPerfil().then((p) => {
        if (p.barrio) setBarrio(p.barrio);
      });
    }, [cargar])
  );

  async function guardar() {
    const datos = { titulo, categoria: categoria as Categoria, barrio };
    const error = validarReporte(datos);
    if (error) {
      setMensajeError(error);
      return;
    }
    await crearReporte(db, datos); // 1. guardar en el disco
    setTitulo('');
    setCategoria(null);
    setMensajeError('');
    await cargar(); // 2. refrescar el estado
  }

  async function alternar(r: Reporte) {
    await cambiarEstado(db, r.id, !r.resuelto);
    await cargar();
  }

  function confirmarEliminar(r: Reporte) {
    Alert.alert('Eliminar reporte', `¿Eliminar "${r.titulo}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await eliminarReporte(db, r.id);
          await cargar();
        },
      },
    ]);
  }

  return (
    <View style={styles.contenedor}>
      <View style={styles.formulario}>
        <TextInput
          style={styles.input}
          placeholder="¿Qué problema viste?"
          value={titulo}
          onChangeText={setTitulo}
        />
        <View style={styles.chips}>
          {CATEGORIAS.map((c) => (
            <Pressable
              key={c.valor}
              onPress={() => setCategoria(c.valor)}
              style={[styles.chip, categoria === c.valor && styles.chipActivo]}
            >
              <Text style={categoria === c.valor ? styles.textoChipActivo : styles.textoChip}>
                {c.icono} {c.etiqueta}
              </Text>
            </Pressable>
          ))}
        </View>
        <TextInput style={styles.input} placeholder="Barrio" value={barrio} onChangeText={setBarrio} />
        {mensajeError !== '' && <Text style={styles.error}>{mensajeError}</Text>}
        <Pressable style={styles.boton} onPress={guardar}>
          <Text style={styles.textoBoton}>Guardar reporte</Text>
        </Pressable>
      </View>

      <Text style={styles.resumen}>
        {reportes.length} reportes · {pendientes} pendientes
      </Text>

      <FlatList
        data={reportes}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item }) => (
          <ReporteItem reporte={item} onAlternar={alternar} onEliminar={confirmarEliminar} />
        )}
        ListEmptyComponent={<Text style={styles.vacio}>Aún no hay reportes.</Text>}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo, padding: 16 },
  formulario: {
    backgroundColor: Colores.tarjeta, borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: Colores.borde, gap: 10,
  },
  input: {
    borderWidth: 1, borderColor: Colores.borde, borderRadius: 8,
    padding: 10, color: Colores.texto,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1, borderColor: Colores.borde, borderRadius: 16,
    paddingVertical: 6, paddingHorizontal: 10,
  },
  chipActivo: { backgroundColor: Colores.primario, borderColor: Colores.primario },
  textoChip: { color: Colores.texto },
  textoChipActivo: { color: '#FFFFFF' },
  error: { color: Colores.error },
  boton: { backgroundColor: Colores.primario, borderRadius: 8, padding: 12, alignItems: 'center' },
  textoBoton: { color: '#FFFFFF', fontWeight: 'bold' },
  resumen: { marginVertical: 12, color: Colores.textoSuave },
  vacio: { textAlign: 'center', color: Colores.textoSuave, marginTop: 24 },
});