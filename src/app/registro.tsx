import { Link } from 'expo-router';
import { useState } from 'react';
import {
    ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Campo from '@/components/Campo';
import { Colores } from '@/constants/colores';
import { estilosAuth as e } from '@/constants/estilosAuth';
import { useSesion } from '@/context/SesionContext';
import { REGLAS_CONTRASENA, validarRegistro } from '@/seguridad/validacion';

export default function RegistroScreen() {
  const { registrar } = useSesion();
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [barrio, setBarrio] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function crearCuenta() {
    const datos = { nombre, correo, contrasena, confirmacion };
    const errorValidacion = validarRegistro(datos);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await registrar(datos, barrio);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={e.pantalla}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={e.contenido} keyboardShouldPersistTaps="handled">
          <Text style={e.titulo}>Crear cuenta</Text>
          <Text style={e.subtitulo}>Tus reportes quedarán guardados a tu nombre</Text>

          <Campo etiqueta="Nombre" value={nombre} onChangeText={setNombre} autoCapitalize="words" placeholder="Tu nombre" />
          <Campo
            etiqueta="Correo"
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            placeholder="tucorreo@ejemplo.com"
          />
          <Campo etiqueta="Contraseña" value={contrasena} onChangeText={setContrasena} secreto placeholder="Mínimo 8 caracteres" />

          {/* Requisitos en vivo: gris si falta, verde si se cumple */}
          <View style={styles.reglas}>
            {REGLAS_CONTRASENA.map((r) => {
              const cumple = r.cumple(contrasena);
              return (
                <Text key={r.texto} style={[styles.regla, cumple && styles.reglaCumplida]}>
                  {cumple ? '✓' : '○'} {r.texto}
                </Text>
              );
            })}
          </View>

          <Campo
            etiqueta="Confirmar contraseña"
            value={confirmacion}
            onChangeText={setConfirmacion}
            secreto
            placeholder="Repite la contraseña"
          />
          <Campo etiqueta="Barrio (opcional)" value={barrio} onChangeText={setBarrio} autoCapitalize="words" placeholder="Ej.: El Vergel" />

          {error !== '' && <Text style={e.error}>{error}</Text>}

          <Pressable style={[e.boton, enviando && e.botonDeshabilitado]} onPress={crearCuenta} disabled={enviando}>
            {enviando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={e.textoBoton}>Registrarme</Text>}
          </Pressable>

          <Link href="/login" replace style={e.enlace}>
            ¿Ya tienes cuenta? Inicia sesión
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  reglas: { gap: 2, marginTop: -6 },
  regla: { fontSize: 13, color: Colores.textoSuave },
  reglaCumplida: { color: Colores.exito },
});