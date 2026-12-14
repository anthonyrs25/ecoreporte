import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Campo from '@/components/Campo';
import { estilosAuth as e } from '@/constants/estilosAuth';
import { useSesion } from '@/context/SesionContext';
import { validarLogin } from '@/seguridad/validacion';

export default function LoginScreen() {
  const { iniciarSesion, bloqueadoHasta } = useSesion();
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ahora, setAhora] = useState(Date.now());

  // Reloj de la cuenta regresiva mientras hay bloqueo
  useEffect(() => {
    if (!bloqueadoHasta) return;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [bloqueadoHasta]);

  const segundosBloqueo = bloqueadoHasta ? Math.max(0, Math.ceil((bloqueadoHasta - ahora) / 1000)) : 0;
  const bloqueado = segundosBloqueo > 0;

  // Al terminar el bloqueo, se borra el mensaje
  useEffect(() => {
    if (bloqueadoHasta && segundosBloqueo === 0) setError('');
  }, [bloqueadoHasta, segundosBloqueo]);

  async function entrar() {
    const errorValidacion = validarLogin(correo, contrasena);
    if (errorValidacion) {
      setError(errorValidacion);
      return;
    }
    setEnviando(true);
    setError('');
    try {
      await iniciarSesion(correo, contrasena);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error.');
      setContrasena('');
      setAhora(Date.now());
    } finally {
      setEnviando(false);
    }
  }

  return (
    <SafeAreaView style={e.pantalla}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={e.contenido} keyboardShouldPersistTaps="handled">
          <Text style={e.titulo}>EcoReporte Cuenca</Text>
          <Text style={e.subtitulo}>Inicia sesión para ver tus reportes</Text>

          <Campo
            etiqueta="Correo"
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            placeholder="tucorreo@ejemplo.com"
          />
          <Campo etiqueta="Contraseña" value={contrasena} onChangeText={setContrasena} secreto placeholder="Tu contraseña" />

          {(bloqueado || error !== '') && (
            <Text style={e.error}>{bloqueado ? `Demasiados intentos. Espera ${segundosBloqueo} s.` : error}</Text>
          )}

          <Pressable
            style={[e.boton, (bloqueado || enviando) && e.botonDeshabilitado]}
            onPress={entrar}
            disabled={bloqueado || enviando}
          >
            {enviando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={e.textoBoton}>Iniciar sesión</Text>}
          </Pressable>

          <Link href="/registro" style={e.enlace}>
            ¿No tienes cuenta? Regístrate
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}