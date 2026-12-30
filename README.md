# Lexy Client

Cliente de Minecraft con launcher Electron y mod Fabric para **Minecraft Java 1.21.4**.

## Estructura

- `launcher/`: aplicación Electron, autenticación Microsoft/offline, gestión de instalaciones, descarga completa de assets, Fabric, mods Modrinth, vista 3D de skin y autoactualización.
- `mod/`: mod Fabric con pantallas Lexy, menú de módulos, HUD modular y configuración local.
- `.github/workflows/release.yml`: build de Windows y publicación de instaladores + mod JAR al crear tags `v*`.

## Requisitos

- Windows 10/11 x64.
- Node.js 24 LTS o superior y npm.
- Java 21 para Minecraft 1.21.4.
- Un Client ID de aplicación pública de Microsoft/Azure para iniciar sesión con cuentas Microsoft.

## Ejecutar el launcher en desarrollo

1. Entra en `launcher/`.
2. Ejecuta `npm install`.
3. Ejecuta `npm run dev`.
4. Al pulsar “Iniciar con Microsoft” por primera vez, pega el Application (client) ID público de Microsoft Entra. El launcher lo guardará en los datos locales de la aplicación. Como alternativa para desarrollo, puedes definir `MICROSOFT_CLIENT_ID` en el entorno antes de iniciar Electron.

El launcher guarda el directorio de juego dentro de `%APPDATA%/Lexy Client/game`. En la primera instalación descargará metadata, cliente, bibliotecas y objetos del índice de assets de Mojang. Después instala Fabric desde Meta Fabric.

## Microsoft OAuth

Registra una aplicación en Microsoft Entra ID como **public client / mobile and desktop application**. Habilita el flujo de código de dispositivo y agrega los permisos delegados `XboxLive.signin` y `offline_access`. En el primer inicio de sesión, el launcher solicita el Application (client) ID y lo persiste en los datos de usuario de Electron. También acepta la variable de entorno `MICROSOFT_CLIENT_ID`. No se necesita ni debe incluir un client secret en el cliente.

El flujo implementado realiza OAuth device-code, Xbox Live, XSTS, Minecraft Services y consulta el perfil Java. Los tokens se guardan cifrados con `safeStorage` de Electron.

## Construir el instalador

```bash
cd launcher
npm install
npm run dist:win
```

El instalador NSIS queda en `launcher/release/`. Las actualizaciones se publican por GitHub Releases al crear un tag `vX.Y.Z`.

## No reinstalar el .exe en cada actualización

Instala el launcher una sola vez. El launcher usa `electron-updater` para buscar nuevas Releases y actualizar la instalación existente. Para actualizar el código, publica una nueva versión/tag (por ejemplo `v1.0.1`); el workflow compila y adjunta el nuevo instalador y `latest.yml`. El usuario abre el launcher ya instalado y acepta la actualización cuando se notifique. No debe ejecutar manualmente el instalador en cada versión.

Durante desarrollo no hace falta compilar ni instalar el .exe: ejecuta `npm run dev`.

## Mod Fabric

Consulta `mod/README.md`. El proyecto está fijado a Minecraft 1.21.4, Java 21, Yarn y Fabric API. Compílalo con Gradle usando `gradle build`; el JAR sale en `mod/build/libs/`.

## Seguridad y límites

- El launcher no almacena client secrets.
- Solo abre enlaces HTTPS desde acciones internas.
- Los mods de Modrinth se descargan desde la API oficial y se guardan en la carpeta `mods`.
- Modificar un JAR de mod no es necesario para desactivarlo: se renombra con extensión `.disabled`.
- El sistema de módulos evita ejecutar tick/render de módulos desactivados. Fabric usa un dispatcher central de bajo coste; los módulos se quitan de sus listas activas al deshabilitarse.
