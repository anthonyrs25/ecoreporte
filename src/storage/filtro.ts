import AsyncStorage from '@react-native-async-storage/async-storage';

import { CATEGORIAS, type Categoria } from '@/db/reportes';

const CLAVE_FILTRO = '@ecoreporte/filtro';

// null significa "Todas"
export async function guardarFiltro(filtro: Categoria | null): Promise<void> {
  if (filtro === null) await AsyncStorage.removeItem(CLAVE_FILTRO);
  else await AsyncStorage.setItem(CLAVE_FILTRO, filtro);
}

export async function obtenerFiltro(): Promise<Categoria | null> {
  const texto = await AsyncStorage.getItem(CLAVE_FILTRO);
  // Si lo guardado no es una categoría válida, se muestran todas
  return CATEGORIAS.some((c) => c.valor === texto) ? (texto as Categoria) : null;
}