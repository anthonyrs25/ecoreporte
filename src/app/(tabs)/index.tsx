import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { FotoYUbicacion } from '@/components/FotoYUbicacion';
import ReporteItem from '@/components/ReporteItem';
import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import {
  cambiarEstado, CATEGORIAS, contarPendientes, crearReporte, eliminarReporte, listarPorCategoria,
  listarReportes, marcarPublicado, validarReporte, type Categoria, type Reporte,
} from '@/db/reportes';
import { borrarFoto, guardarFotoPermanente } from '@/nativo/camara';
import { notificarReporteGuardado } from '@/nativo/notificaciones';
import type { Ubicacion } from '@/nativo/ubicacion';
import { mensajeDeError, publicarReporte } from '@/servicios/reportesNube';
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
  const [fotoUri, setFotoUri] = useState<string | null>(null);
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [mensajeError, setMensajeError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [publicandoId, setPublicandoId] = useState<number | null>(null); // semana 10
  const [aviso, setAviso] = useState<{ texto: string; ok: boolean } | null>(null); // semana 10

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

  // Después de crear, marcar, publicar o eliminar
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

  // El GPS también sugiere el barrio
  function elegirUbicacion(u: Ubicacion | null) {
    setUbicacion(u);
    if (u?.barrio) setBarrio(u.barrio);
  }

  async function guardar() {
    const datos = { titulo, categoria: categoria as Categoria, barrio };
    const error = validarReporte(datos);
    if (error) {
      setMensajeError(error);
      return;
    }
    setGuardando(true);
    try {
      // 1. Copiar la foto a una carpeta permanente
      const fotoGuardada = fotoUri ? guardarFotoPermanente(fotoUri) : null;
      // 2. Guardar en SQLite (solo la ruta de la foto)
      await crearReporte(db, usuarioId, {
        ...datos,
        fotoUri: fotoGuardada,
        latitud: ubicacion?.latitud ?? null,
        longitud: ubicacion?.longitud ?? null,
      });
      const tituloGuardado = titulo.trim();
      setTitulo('');
      setCategoria(null);
      setFotoUri(null);
      setUbicacion(null);
      setMensajeError('');
      await cargar();
      // 3. Notificar
      await notificarReporteGuardado(tituloGuardado, await contarPendientes(db, usuarioId));
    } catch (e) {
      setMensajeError(e instanceof Error ? e.message : 'No se pudo guardar el reporte.');
    } finally {
      setGuardando(false);
    }
  }

  async function alternar(r: Reporte) {
    await cambiarEstado(db, usuarioId, r.id, !r.resuelto);
    await cargar();
  }

  // Semana 10: subir el reporte a Supabase. Si falla, el reporte sigue en SQLite.
  async function publicar(r: Reporte) {
    setPublicandoId(r.id);
    setAviso(null);
    try {
      const remotoId = await publicarReporte(r);
      await marcarPublicado(db, usuarioId, r.id, remotoId);
      setAviso({ texto: `☁️ "${r.titulo}" ya está en el mapa de la comunidad.`, ok: true });
      await cargar();
    } catch (e) {
      setAviso({ texto: mensajeDeError(e), ok: false });
    } finally {
      setPublicandoId(null);
    }
  }

  function confirmarEliminar(r: Reporte) {
    Alert.alert('Eliminar reporte', `¿Eliminar "${r.titulo}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: async () => {
          await eliminarReporte(db, usuarioId, r.id);
          borrarFoto(r.foto_uri); // no dejar archivos sueltos
          await cargar();
        },
      },
    ]);
  }

  async function elegirFiltro(f: Categoria | null) {
    await guardarFiltro(f); // 1. guardar en el disco
    setFiltro(f); // 2. refrescar el estado
  }

  // Formulario, filtro, resumen y aviso: van arriba de la lista y se desplazan con ella
  const encabezado = (
    <View>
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
        <FotoYUbicacion
          fotoUri={fotoUri}
          onFoto={setFotoUri}
          ubicacion={ubicacion}
          onUbicacion={elegirUbicacion}
          onError={setMensajeError}
        />
        {mensajeError !== '' && <Text style={styles.error}>{mensajeError}</Text>}
        <Pressable style={[styles.boton, guardando && styles.botonDeshabilitado]} onPress={guardar} disabled={guardando}>
          {guardando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.textoBoton}>Guardar reporte</Text>}
        </Pressable>
      </View>

      <Text style={styles.subtitulo}>Filtrar lista</Text>
      <View style={styles.chips}>
        <Pressable onPress={() => elegirFiltro(null)} style={[styles.chip, filtro === null && styles.chipActivo]}>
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

      {aviso && <Text style={[styles.aviso, { color: aviso.ok ? Colores.exito : Colores.error }]}>{aviso.texto}</Text>}
    </View>
  );

  return (
    <FlatList
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      data={reportes}
      keyExtractor={(r) => String(r.id)}
      ListHeaderComponent={encabezado}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => (
        <ReporteItem
          reporte={item}
          onAlternar={alternar}
          onEliminar={confirmarEliminar}
          onPublicar={publicar}
          publicando={publicandoId === item.id}
        />
      )}
      ListEmptyComponent={
        <Text style={styles.vacio}>
          {filtro ? 'No hay reportes en esta categoría.' : 'Aún no hay reportes.'}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colores.fondo },
  contenido: { padding: 16, paddingBottom: 24 },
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
  botonDeshabilitado: { opacity: 0.5 },
  textoBoton: { color: '#FFFFFF', fontWeight: 'bold' },
  subtitulo: { marginTop: 16, marginBottom: 8, fontWeight: '600', color: Colores.texto },
  resumen: { marginVertical: 12, color: Colores.textoSuave },
  aviso: { marginBottom: 10, fontSize: 13, fontWeight: '600' },
  vacio: { textAlign: 'center', color: Colores.textoSuave, marginTop: 24 },
});