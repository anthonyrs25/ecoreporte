import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colores } from '@/constants/colores';
import { useSesion } from '@/context/SesionContext';
import { guardarPerfil, obtenerPerfil, PERFIL_VACIO, validarPerfil, type Perfil } from '@/storage/perfil';

export default function PerfilScreen() {
  const { usuario, cerrarSesion } = useSesion();
  const usuarioId = usuario?.id ?? 0;
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [mensaje, setMensaje] = useState('');
  const [esError, setEsError] = useState(false);

  // Lee el barrio guardado de ESTE usuario
  useEffect(() => {
    obtenerPerfil(usuarioId).then(setPerfil);
  }, [usuarioId]);

  async function guardar() {
    const error = validarPerfil(perfil);
    if (error) {
      setEsError(true);
      setMensaje(error);
      return;
    }
    await guardarPerfil(usuarioId, perfil);
    setEsError(false);
    setMensaje('Barrio guardado en el teléfono.');
  }

  function salir() {
    Alert.alert('Cerrar sesión', '¿Quieres salir de tu cuenta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Salir', style: 'destructive', onPress: () => cerrarSesion() },
    ]);
  }

  return (
    <View style={styles.contenedor}>
      <View style={styles.tarjeta}>
        <Text style={styles.saludo}>Hola, {usuario?.nombre}</Text>
        <Text style={styles.correo}>{usuario?.correo}</Text>
      </View>

      <Text style={styles.etiqueta}>Barrio</Text>
      <TextInput
        style={styles.input}
        value={perfil.barrio}
        onChangeText={(t) => setPerfil({ barrio: t })}
        placeholder="Ej.: El Vergel"
        placeholderTextColor={Colores.textoSuave}
      />

      {mensaje !== '' && <Text style={{ color: esError ? Colores.error : Colores.exito }}>{mensaje}</Text>}

      <Pressable style={styles.botonPrimario} onPress={guardar}>
        <Text style={styles.textoPrimario}>Guardar barrio</Text>
      </Pressable>
      <Pressable style={styles.botonSecundario} onPress={salir}>
        <Text style={styles.textoSecundario}>Cerrar sesión</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo, padding: 16, gap: 8 },
  tarjeta: {
    backgroundColor: Colores.tarjeta, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: Colores.borde, marginBottom: 8,
  },
  saludo: { fontSize: 20, fontWeight: 'bold', color: Colores.primario },
  correo: { color: Colores.textoSuave, marginTop: 2 },
  etiqueta: { fontWeight: '600', color: Colores.texto },
  input: {
    backgroundColor: Colores.tarjeta, borderWidth: 1, borderColor: Colores.borde,
    borderRadius: 8, padding: 10, color: Colores.texto,
  },
  botonPrimario: { backgroundColor: Colores.primario, borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 8 },
  textoPrimario: { color: '#FFFFFF', fontWeight: 'bold' },
  botonSecundario: { borderWidth: 1, borderColor: Colores.error, borderRadius: 8, padding: 12, alignItems: 'center' },
  textoSecundario: { color: Colores.error, fontWeight: 'bold' },
});