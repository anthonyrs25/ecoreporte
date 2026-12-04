import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colores } from '@/constants/colores';
import {
    borrarPerfil, guardarPerfil, obtenerPerfil, PERFIL_VACIO, validarPerfil, type Perfil,
} from '@/storage/perfil';

export default function PerfilScreen() {
  const [perfil, setPerfil] = useState<Perfil>(PERFIL_VACIO);
  const [mensaje, setMensaje] = useState('');
  const [esError, setEsError] = useState(false);

  // Al abrir la pantalla, lee lo guardado en el teléfono
  useEffect(() => {
    obtenerPerfil().then(setPerfil);
  }, []);

  async function guardar() {
    const error = validarPerfil(perfil);
    if (error) {
      setEsError(true);
      setMensaje(error);
      return;
    }
    await guardarPerfil(perfil);
    setEsError(false);
    setMensaje(`Perfil guardado en el teléfono. ¡Hola, ${perfil.nombre.trim()}!`);
  }

  async function borrar() {
    await borrarPerfil();
    setPerfil(PERFIL_VACIO);
    setEsError(false);
    setMensaje('Perfil borrado.');
  }

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>Nombre</Text>
      <TextInput
        style={styles.input}
        value={perfil.nombre}
        onChangeText={(t) => setPerfil({ ...perfil, nombre: t })}
        placeholder="Tu nombre"
      />
      <Text style={styles.etiqueta}>Barrio</Text>
      <TextInput
        style={styles.input}
        value={perfil.barrio}
        onChangeText={(t) => setPerfil({ ...perfil, barrio: t })}
        placeholder="Ej.: El Vergel"
      />
      <Text style={styles.etiqueta}>Correo (opcional)</Text>
      <TextInput
        style={styles.input}
        value={perfil.correo}
        onChangeText={(t) => setPerfil({ ...perfil, correo: t })}
        placeholder="tucorreo@ejemplo.com"
        keyboardType="email-address"
        autoCapitalize="none"
      />

      {mensaje !== '' && (
        <Text style={{ color: esError ? Colores.error : Colores.exito }}>{mensaje}</Text>
      )}

      <Pressable style={styles.botonPrimario} onPress={guardar}>
        <Text style={styles.textoPrimario}>Guardar perfil</Text>
      </Pressable>
      <Pressable style={styles.botonSecundario} onPress={borrar}>
        <Text style={styles.textoSecundario}>Borrar perfil</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, backgroundColor: Colores.fondo, padding: 16, gap: 8 },
  etiqueta: { fontWeight: '600', color: Colores.texto },
  input: {
    backgroundColor: Colores.tarjeta, borderWidth: 1, borderColor: Colores.borde,
    borderRadius: 8, padding: 10, color: Colores.texto,
  },
  botonPrimario: {
    backgroundColor: Colores.primario, borderRadius: 8, padding: 12,
    alignItems: 'center', marginTop: 8,
  },
  textoPrimario: { color: '#FFFFFF', fontWeight: 'bold' },
  botonSecundario: {
    borderWidth: 1, borderColor: Colores.error, borderRadius: 8,
    padding: 12, alignItems: 'center',
  },
  textoSecundario: { color: Colores.error, fontWeight: 'bold' },
});