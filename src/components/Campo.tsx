import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Colores } from '@/constants/colores';

type Props = TextInputProps & { etiqueta: string; secreto?: boolean };

/** Campo con etiqueta. Si es secreto, muestra el botón Mostrar/Ocultar. */
export default function Campo({ etiqueta, secreto = false, style, autoCapitalize = 'none', ...resto }: Props) {
  const [oculto, setOculto] = useState(secreto);

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.fila}>
        <TextInput
          {...resto}
          autoCapitalize={autoCapitalize}
          secureTextEntry={oculto}
          placeholderTextColor={Colores.textoSuave}
          style={[styles.input, style]}
        />
        {secreto && (
          <Pressable onPress={() => setOculto(!oculto)} hitSlop={8} style={styles.boton}>
            <Text style={styles.textoBoton}>{oculto ? 'Mostrar' : 'Ocultar'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 6 },
  etiqueta: { fontWeight: '600', color: Colores.texto },
  fila: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colores.tarjeta, borderWidth: 1, borderColor: Colores.borde, borderRadius: 8,
  },
  input: { flex: 1, padding: 12, color: Colores.texto },
  boton: { paddingHorizontal: 12 },
  textoBoton: { color: Colores.primario, fontWeight: '600' },
});