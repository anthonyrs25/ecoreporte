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

```mermaid
flowchart TD
  %% 1. Abrir la app
  A0(["Abrir la app"]) --> A1{"¿Hay token en SecureStore?"}
  A1 -->|No| LOGIN["Pantalla de login"]
  A1 -->|Sí| A2{"¿Token vigente en la tabla sesiones?"}
  A2 -->|Sí| TABS["Pestañas: Reportes y Mi perfil"]
  A2 -->|No| A3["Borrar el token vencido"]
  A3 --> LOGIN

  %% 2. Registro
  LOGIN -->|"¿No tienes cuenta?"| R0["Pantalla de registro"]
  R0 --> R1[/"Nombre, correo, contraseña y confirmación"/]
  R1 --> R2{"¿Nombre de 3 o más caracteres?"}
  R2 -->|No| RE1["Error: nombre muy corto"]
  R2 -->|Sí| R3{"¿Correo con formato válido?"}
  R3 -->|No| RE2["Error: correo no válido"]
  R3 -->|Sí| R4{"¿Contraseña con 8 caracteres, una letra y un número?"}
  R4 -->|No| RE3["Error: indica el requisito que falta"]
  R4 -->|Sí| R5{"¿La confirmación coincide?"}
  R5 -->|No| RE4["Error: las contraseñas no coinciden"]
  R5 -->|Sí| R6{"¿El correo ya está registrado?"}
  R6 -->|Sí| RE5["Error: ese correo ya está registrado"]
  R6 -->|No| R7["Generar sal aleatoria de 16 bytes"]
  R7 --> R8["Hash SHA-256 de sal + contraseña, repetido 1000 veces"]
  R8 --> R9[("Guardar en usuarios: hash y sal, nunca la contraseña")]
  R9 --> S1
  RE1 & RE2 & RE3 & RE4 & RE5 -.-> R0

  %% Crear sesión (registro y login)
  S1["Generar token aleatorio de 32 bytes"] --> S2[("Guardar token en la tabla sesiones, vence en 7 días")]
  S2 --> S3["Guardar token en SecureStore"]
  S3 --> TABS

  %% 3. Inicio de sesión
  LOGIN --> L0[/"Correo y contraseña"/]
  L0 --> L1{"¿El login está bloqueado?"}
  L1 -->|Sí| LE0["Error: espera N s, con cuenta regresiva"]
  L1 -->|No| L2{"¿Correo válido y contraseña escrita?"}
  L2 -->|No| LE1["Error de validación"]
  L2 -->|Sí| L3["Buscar usuario por correo"]
  L3 --> L4{"¿Existe el usuario?"}
  L4 -->|No| LF["Sumar un intento fallido"]
  L4 -->|Sí| L5["Calcular el hash con la sal guardada"]
  L5 --> L6{"¿Hash igual? Comparación en tiempo constante"}
  L6 -->|No| LF
  L6 -->|Sí| L7["Reiniciar el contador de intentos"]
  L7 --> S1
  LF --> L8{"¿Van 3 intentos fallidos?"}
  L8 -->|Sí| LE2["Bloquear el login 30 s"]
  L8 -->|No| LE3["Mensaje genérico: Correo o contraseña incorrectos"]
  LE0 & LE1 & LE2 & LE3 -.-> LOGIN

  %% Autorización dentro de la app
  TABS -.->|Cada consulta| AUT["Solo datos propios: WHERE usuario_id = ?"]

  %% 4. Cierre de sesión
  TABS -->|Cerrar sesión| C0{"¿Confirma salir?"}
  C0 -->|No| TABS
  C0 -->|Sí| C1[("Borrar el token de la tabla sesiones")]
  C1 --> C2["Borrar el token de SecureStore"]
  C2 --> LOGIN

  %% Leyenda
  subgraph LEYENDA["Leyenda"]
    direction LR
    K1["Pantalla"]:::pantalla
    K2{"Decisión"}:::decision
    K3["Paso de seguridad"]:::seguridad
    K4["Error"]:::error
    K5["Error que también protege"]:::errorSeguro
  end

  classDef pantalla fill:#2B1B4A,stroke:#2B1B4A,color:#FFFFFF
  classDef decision fill:#EDE9FE,stroke:#6D28D9,color:#2B1B4A
  classDef seguridad fill:#DFF7FB,stroke:#0891B2,stroke-width:3px,color:#164E63
  classDef error fill:#FDE2E2,stroke:#DC2626,color:#7F1D1D
  classDef errorSeguro fill:#FDE2E2,stroke:#0891B2,stroke-width:3px,color:#7F1D1D

  class LOGIN,R0,TABS pantalla
  class A1,R2,R3,R4,R5,R6,L2,L4,L8,C0 decision
  class A2,L1,L6 seguridad
  class A3,R7,R8,R9,S1,S2,S3,L5,L7,LF,AUT,C1,C2 seguridad
  class RE1,RE2,RE3,RE4,RE5,LE0,LE1 error
  class LE2,LE3 errorSeguro
```

## Controles de seguridad

1. **Hash con sal y estiramiento:** la contraseña nunca se guarda; se guarda un hash SHA-256 repetido 1000 veces con una sal distinta para cada usuario.
2. **Mensaje genérico:** el login responde lo mismo si el correo no existe o si la contraseña es incorrecta.
3. **Bloqueo de intentos:** tras 3 intentos fallidos, el login se bloquea 30 segundos.
4. **Token en SecureStore:** la sesión es un token aleatorio de 32 bytes guardado en el almacén cifrado del sistema; al cerrar sesión se borra del teléfono y de la tabla `sesiones`.
5. **Rutas protegidas:** sin sesión solo se puede entrar al login y al registro.
6. **Filtro por usuario:** cada consulta incluye `WHERE usuario_id = ?`, así cada usuario solo ve y modifica sus propios reportes.