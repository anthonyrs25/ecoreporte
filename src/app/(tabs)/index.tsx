import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import ReporteItem from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import {
  cambiarEstado, CATEGORIAS, crearReporte, eliminarReporte, listarPorCategoria,
  listarReportes, validarReporte, type Categoria, type Reporte,
} from '@/db/reportes';
import { guardarFiltro, obtenerFiltro } from '@/storage/filtro';
import { obtenerPerfil } from '@/storage/perfil';

export default function ReportesScreen() {
  const db = useSQLiteContext();
  const { usuario } = useSesion();
  const usuarioId = usuario?.id ?? 0;
  const [reportes, setReportes] = useState<Reporte[]>([]);
  const [filtro, setFiltro] = useState<Categoria | null>(null);
  const [titulo, setTitulo] = useState('');
  const [categoria, setCategoria] = useState<Categoria | null>(null);
  const [barrio, setBarrio] = useState('');
  const [mensajeError, setMensajeError] = useState('');

  const consultar = useCallback(
    () => (filtro ? listarPorCategoria(db, usuarioId, filtro) : listarReportes(db, usuarioId)),
    [db, usuarioId, filtro]
  );

  // Recarga cuando cambia el filtro; descarta respuestas de un filtro anterior
  useEffect(() => {
    let vigente = true;
    consultar().then((lista) => {
      if (vigente) setReportes(lista);
    });
    return () => {
      vigente = false;
    };
  }, [consultar]);

  // Después de crear, marcar o eliminar
  async function cargar() {
    setReportes(await consultar());
  }

  // Al entrar a la pestaña: recupera el filtro y el barrio del perfil de este usuario
  useFocusEffect(
    useCallback(() => {
      obtenerFiltro().then(setFiltro);
      obtenerPerfil(usuarioId).then((p) => {
        if (p.barrio) setBarrio(p.barrio);
      });
    }, [usuarioId])
  );

  const pendientes = reportes.filter((r) => !r.resuelto).length;

  async function guardar() {
    const datos = { titulo, categoria: categoria as Categoria, barrio };
    const error = validarReporte(datos);
    if (error) {
      setMensajeError(error);
      return;
    }
    await crearReporte(db, usuarioId, datos); // 1. guardar en el disco
    setTitulo('');
    setCategoria(null);
    setMensajeError('');
    await cargar(); // 2. refrescar el estado
  }

  async function alternar(r: Reporte) {
    await cambiarEstado(db, usuarioId, r.id, !r.resuelto);
    await cargar();
  }

  function confirmarEliminar(r: Reporte) {
    Alert.alert('Eliminar reporte', `¿Eliminar "${r.titulo}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await eliminarReporte(db, usuarioId, r.id);
          await cargar();
        },
      },
    ]);
  }

  async function elegirFiltro(f: Categoria | null) {
    await guardarFiltro(f); // 1. guardar en el disco
    setFiltro(f); // 2. refrescar el estado
  }

  return (
    <View style={styles.contenedor}>
      <View style={styles.formulario}>
        <TextInput
          style={styles.input}
          placeholder="¿Qué problema viste?"
          placeholderTextColor={Colores.textoSuave}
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
        <TextInput
          style={styles.input}
          placeholder="Barrio"
          placeholderTextColor={Colores.textoSuave}
          value={barrio}
          onChangeText={setBarrio}
        />
        {mensajeError !== '' && <Text style={styles.error}>{mensajeError}</Text>}
        <Pressable style={styles.boton} onPress={guardar}>
          <Text style={styles.textoBoton}>Guardar reporte</Text>
        </Pressable>
      </View>

      <Text style={styles.subtitulo}>Filtrar lista</Text>
      <View style={styles.chips}>
        <Pressable
          onPress={() => elegirFiltro(null)}
          style={[styles.chip, filtro === null && styles.chipActivo]}
        >
          <Text style={filtro === null ? styles.textoChipActivo : styles.textoChip}>Todas</Text>
        </Pressable>
        {CATEGORIAS.map((c) => (
          <Pressable
            key={c.valor}
            onPress={() => elegirFiltro(c.valor)}
            style={[styles.chip, filtro === c.valor && styles.chipActivo]}
          >
            <Text style={filtro === c.valor ? styles.textoChipActivo : styles.textoChip}>
              {c.icono} {c.etiqueta}
            </Text>
          </Pressable>
        ))}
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
        ListEmptyComponent={
          <Text style={styles.vacio}>
            {filtro ? 'No hay reportes en esta categoría.' : 'Aún no hay reportes.'}
          </Text>
        }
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
  subtitulo: { marginTop: 16, marginBottom: 8, fontWeight: '600', color: Colores.texto },
  resumen: { marginVertical: 12, color: Colores.textoSuave },
  vacio: { textAlign: 'center', color: Colores.textoSuave, marginTop: 24 },
});