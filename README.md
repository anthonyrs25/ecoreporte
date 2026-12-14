# EcoReporte Cuenca

Aplicación móvil para registrar problemas ambientales por barrio en Cuenca, Ecuador. Desarrollada con React Native y Expo para la materia Programación de Aplicaciones para Dispositivos Móviles del Instituto Superior Tecnológico Sudamericano.

## Tecnologías

- Expo SDK 58, React Native 0.88 y TypeScript
- Expo Router (pestañas y rutas protegidas)
- expo-sqlite: reportes, usuarios y sesiones
- AsyncStorage: perfil y filtro elegido
- expo-crypto: sal, hash SHA-256 y token
- expo-secure-store: token de sesión

## Cómo ejecutar

```bash
npm install
npx expo start
```

Escanea el código QR con Expo Go.

## Versiones

| Etiqueta | Contenido |
|---|---|
| `semana-7` | Persistencia local con AsyncStorage y SQLite, filtro por categoría |
| `semana-8` | Registro, inicio de sesión, hash con sal, sesiones y rutas protegidas |

## Flujo de autenticación

### Leyenda

```mermaid
flowchart LR
  K1["Pantalla"]:::pantalla
  K2{"Decisión"}:::decision
  K6["Paso normal"]:::neutro
  K3["Paso de seguridad"]:::seguridad
  K4["Error"]:::error
  K5["Error que también protege"]:::errorSeguro
  classDef pantalla fill:#2B1B4A,stroke:#2B1B4A,color:#FFFFFF
  classDef decision fill:#EDE9FE,stroke:#6D28D9,color:#2B1B4A
  classDef seguridad fill:#DFF7FB,stroke:#0891B2,stroke-width:3px,color:#164E63
  classDef error fill:#FDE2E2,stroke:#DC2626,color:#7F1D1D
  classDef errorSeguro fill:#FDE2E2,stroke:#0891B2,stroke-width:3px,color:#7F1D1D
  classDef neutro fill:#FFFFFF,stroke:#6B6380,color:#1F1633
```

### 1. Abrir la app

```mermaid
flowchart TD
  A0(["Abrir la app"]) --> A1{"¿Hay token en SecureStore?"}
  A1 -->|No| LOGIN["Pantalla de login"]
  A1 -->|Sí| A2{"¿El token sigue vigente en la tabla sesiones?"}
  A2 -->|No| A3["Borrar el token vencido de SecureStore"]
  A3 --> LOGIN
  A2 -->|Sí| TABS["Pestañas: Reportes y Mi perfil"]
  class A0 neutro
  class LOGIN,TABS pantalla
  class A1 decision
  class A2,A3 seguridad
  classDef pantalla fill:#2B1B4A,stroke:#2B1B4A,color:#FFFFFF
  classDef decision fill:#EDE9FE,stroke:#6D28D9,color:#2B1B4A
  classDef seguridad fill:#DFF7FB,stroke:#0891B2,stroke-width:3px,color:#164E63
  classDef error fill:#FDE2E2,stroke:#DC2626,color:#7F1D1D
  classDef errorSeguro fill:#FDE2E2,stroke:#0891B2,stroke-width:3px,color:#7F1D1D
  classDef neutro fill:#FFFFFF,stroke:#6B6380,color:#1F1633
```

### 2. Registro

Cada error se muestra en rojo en el formulario y el usuario puede corregir los datos.

```mermaid
flowchart TD
  R0["Pantalla de registro"] --> R1[/"Nombre, correo, contraseña y confirmación"/]
  R1 --> R2{"¿Nombre de 3 o más caracteres?"}
  R2 -->|No| RE1["Error: nombre muy corto"]
  R2 -->|Sí| R3{"¿Correo con formato válido?"}
  R3 -->|No| RE2["Error: correo no válido"]
  R3 -->|Sí| R4{"¿8 caracteres, una letra y un número?"}
  R4 -->|No| RE3["Error: indica el requisito que falta"]
  R4 -->|Sí| R5{"¿La confirmación coincide?"}
  R5 -->|No| RE4["Error: las contraseñas no coinciden"]
  R5 -->|Sí| R6{"¿El correo ya está registrado?"}
  R6 -->|Sí| RE5["Error: ese correo ya está registrado"]
  R6 -->|No| R7["Generar sal aleatoria de 16 bytes"]
  R7 --> R8["Hash SHA-256 de sal + contraseña, 1000 vueltas"]
  R8 --> R9[("Guardar en usuarios: hash y sal, nunca la contraseña")]
  R9 --> S1["Generar token aleatorio de 32 bytes"]
  S1 --> S2[("Guardar token en sesiones, vence en 7 días")]
  S2 --> S3["Guardar token en SecureStore"]
  S3 --> TABS["Pestañas: Reportes y Mi perfil"]
  class R0,TABS pantalla
  class R1 neutro
  class R2,R3,R4,R5,R6 decision
  class R7,R8,R9,S1,S2,S3 seguridad
  class RE1,RE2,RE3,RE4,RE5 error
  classDef pantalla fill:#2B1B4A,stroke:#2B1B4A,color:#FFFFFF
  classDef decision fill:#EDE9FE,stroke:#6D28D9,color:#2B1B4A
  classDef seguridad fill:#DFF7FB,stroke:#0891B2,stroke-width:3px,color:#164E63
  classDef error fill:#FDE2E2,stroke:#DC2626,color:#7F1D1D
  classDef errorSeguro fill:#FDE2E2,stroke:#0891B2,stroke-width:3px,color:#7F1D1D
  classDef neutro fill:#FFFFFF,stroke:#6B6380,color:#1F1633
```

### 3. Inicio de sesión

Los errores se muestran en la pantalla de login. El contador de intentos se reinicia al entrar correctamente.

```mermaid
flowchart TD
  L0["Pantalla de login"] --> L1[/"Correo y contraseña"/]
  L1 --> L2{"¿El login está bloqueado?"}
  L2 -->|Sí| LE0["Error: espera N s, con cuenta regresiva"]
  L2 -->|No| L3{"¿Correo válido y contraseña escrita?"}
  L3 -->|No| LE1["Error de validación"]
  L3 -->|Sí| L4["Buscar usuario por correo"]
  L4 --> L5{"¿Existe el usuario?"}
  L5 -->|No| LF["Sumar un intento fallido"]
  L5 -->|Sí| L6["Calcular el hash con la sal guardada"]
  L6 --> L7{"¿Hash igual? Comparación en tiempo constante"}
  L7 -->|No| LF
  LF --> L8{"¿Van 3 intentos fallidos?"}
  L8 -->|Sí| LE2["Bloquear el login 30 s"]
  L8 -->|No| LE3["Mensaje genérico: Correo o contraseña incorrectos"]
  L7 -->|Sí| L9["Reiniciar el contador de intentos"]
  L9 --> S1["Generar token y guardarlo en sesiones y SecureStore"]
  S1 --> TABS["Pestañas: Reportes y Mi perfil"]
  class L0,TABS pantalla
  class L1,L4 neutro
  class L3,L5,L8 decision
  class L2,L7 seguridad
  class L6,L9,LF,S1 seguridad
  class LE0,LE1 error
  class LE2,LE3 errorSeguro
  classDef pantalla fill:#2B1B4A,stroke:#2B1B4A,color:#FFFFFF
  classDef decision fill:#EDE9FE,stroke:#6D28D9,color:#2B1B4A
  classDef seguridad fill:#DFF7FB,stroke:#0891B2,stroke-width:3px,color:#164E63
  classDef error fill:#FDE2E2,stroke:#DC2626,color:#7F1D1D
  classDef errorSeguro fill:#FDE2E2,stroke:#0891B2,stroke-width:3px,color:#7F1D1D
  classDef neutro fill:#FFFFFF,stroke:#6B6380,color:#1F1633
```

### 4. Cierre de sesión y autorización

```mermaid
flowchart TD
  T0["Pestañas: Reportes y Mi perfil"] -.->|Cada consulta| AUT["Solo datos propios: WHERE usuario_id = ?"]
  T0 -->|Cerrar sesión| C0{"¿Confirma salir?"}
  C0 -->|No| T0
  C0 -->|Sí| C1[("Borrar el token de la tabla sesiones")]
  C1 --> C2["Borrar el token de SecureStore"]
  C2 --> C3["Pantalla de login"]
  class T0,C3 pantalla
  class C0 decision
  class AUT,C1,C2 seguridad
  classDef pantalla fill:#2B1B4A,stroke:#2B1B4A,color:#FFFFFF
  classDef decision fill:#EDE9FE,stroke:#6D28D9,color:#2B1B4A
  classDef seguridad fill:#DFF7FB,stroke:#0891B2,stroke-width:3px,color:#164E63
  classDef error fill:#FDE2E2,stroke:#DC2626,color:#7F1D1D
  classDef errorSeguro fill:#FDE2E2,stroke:#0891B2,stroke-width:3px,color:#7F1D1D
  classDef neutro fill:#FFFFFF,stroke:#6B6380,color:#1F1633
```

## Controles de seguridad

1. **Hash con sal y estiramiento:** la contraseña nunca se guarda; se guarda un hash SHA-256 repetido 1000 veces con una sal distinta para cada usuario.
2. **Mensaje genérico:** el login responde lo mismo si el correo no existe o si la contraseña es incorrecta.
3. **Bloqueo de intentos:** tras 3 intentos fallidos, el login se bloquea 30 segundos.
4. **Token en SecureStore:** la sesión es un token aleatorio de 32 bytes guardado en el almacén cifrado del sistema; al cerrar sesión se borra del teléfono y de la tabla `sesiones`.
5. **Rutas protegidas:** sin sesión solo se puede entrar al login y al registro.
6. **Filtro por usuario:** cada consulta incluye `WHERE usuario_id = ?`, así cada usuario solo ve y modifica sus propios reportes.