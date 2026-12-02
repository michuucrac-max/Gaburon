# Gaburon

**Gaburon** es un bot público y mult servidor de Discord centrado en la seguridad, la moderación y la administración de servidores. Puede añadirse a distintas comunidades; cada servidor configura sus propios canales, roles y sistemas sin registrar ni proporcionar un ID manual. Su identidad está inspirada en el guardián de la Capital de *Made in Abyss*: una presencia firme, metódica y protectora.

> La protección del servidor comienza con una configuración clara, registros útiles y herramientas fiables.

## Sistemas

### Administración y panel
- Dashboard administrativo: cada servidor configura sus propios sistemas y solo los miembros autorizados pueden modificarlo.
- Comandos Slash globales, disponibles en todos los servidores donde esté invitado Gaburon, con comprobación de permisos.
- Configuración independiente por servidor.
- Mensajes de administración y herramientas de servidor.

### Seguridad y moderación
- AutoMod configurable: spam, enlaces, invitaciones, mayúsculas, menciones masivas y palabras bloqueadas.
- Eliminación de mensajes infractores y timeout configurable.
- Registro de actividad administrativa y soporte para auditoría.
- CAPTCHA y verificación interactiva de miembros.

### Tickets
- Panel interactivo con selección del tipo de solicitud.
- Creación de canales privados.
- Roles de soporte, categoría y canal de registros configurables.
- Formularios para describir cada solicitud.
- Embeds personalizados para el panel y los tickets.
- Cierre de tickets y registro de actividad.

### Constructores
- Creador visual de embeds con título, descripción, color, imágenes, miniaturas, autor, pie, campos, marca de tiempo y botones HTTPS.
- Biblioteca de plantillas de embeds reutilizables.
- Constructor de paneles y mensajes.
- Placeholders para personalizar mensajes automáticos.

### Contadores y herramientas
- Contadores de miembros, personas, bots, baneos y roles.
- Actualización periódica de contadores.
- Juego de conteo con operaciones matemáticas.
- Mensajes automáticos de bienvenida.
- Estado y estadísticas del servidor.

### Presencia del bot
Gaburon rota automáticamente sus estados informativos cada 45 segundos para mostrar qué áreas supervisa: seguridad y moderación, panel administrativo, tickets, verificación y cantidad de servidores conectados.

## Comandos principales

El comando **/dashboard** abre el panel administrativo del servidor actual. Los comandos se publican globalmente: no hace falta añadir IDs de servidores a variables de entorno ni a archivos de configuración.

| Comando | Función |
| --- | --- |
| `/embed create` | Abrir el constructor visual de embeds |
| `/verification setup` | Configurar CAPTCHA y roles de verificación |
| `/security-config set` | Configurar Honeypot y anti-spam |
| `/automod configurar` | Configurar los filtros automáticos |
| `/automod estado` | Consultar AutoMod |
| `/counter crear` | Crear un contador |
| `/counter listar` | Ver contadores configurados |
| `/counter renombrar` | Cambiar la etiqueta de un contador |
| `/counter eliminar` | Eliminar un contador |
| `/counting configurar` | Configurar el canal de conteo |
| `/automessage bienvenida` | Configurar mensajes de bienvenida |
| `/serverstatus` | Consultar estadísticas del servidor |
| `/tickets setup` | Configurar y publicar el panel de tickets |
| `/tickets tipos` | Personalizar los tipos de solicitud |

Los comandos de Gaburon conservan los comandos originales de seguridad y configuración disponibles en `cmd.json`.

## Instalación

- Node.js 20 o superior.
- Una aplicación de bot creada en el [Portal de desarrolladores de Discord](https://discord.com/developers/applications).
- Permisos de Discord adecuados para moderar, administrar canales y enviar embeds.

1. Instala dependencias con `npm install`.
2. Configura las variables de entorno.
3. Ejecuta `npm start`.

### Variables de entorno

| Variable | Uso |
| --- | --- |
| `TOKEN` | Token del bot |
| `CLIENT_ID` | ID de la aplicación de Discord |
| `PORT` | Puerto HTTP (opcional) |
| `GITHUB_TOKEN` | Token para respaldos de configuración |
| `GITHUB_OWNER` | Propietario del repositorio (por defecto `michuucrac-max`) |
| `GITHUB_REPO` | Repositorio de respaldo (por defecto `Gaburon`) |
| `GITHUB_BRANCH` | Rama de respaldo (por defecto `main`) |

**Importante:** nunca publiques el token del bot ni el token de GitHub en el repositorio.

## Datos y persistencia

La configuración se guarda separada por ID de cada servidor de Discord de forma interna. No necesitas introducir esos IDs manualmente: Gaburon identifica el servidor a partir de la interacción o evento recibido. Archivos de datos:
- `config.json`: configuración original de Gaburon.
- `server-tools-config.json`: AutoMod, contadores, conteo y mensajes automáticos.
- `tickets-state.json`: paneles, tipos y tickets abiertos.
- `saved-embeds.json`: biblioteca de embeds.
- `community-config.json` y `community-state.json`: configuración y estado de comunidad.

Realiza copias de seguridad antes de sustituir archivos de datos existentes.

## Identidad

Gaburon no pretende ser un bot social o de economía. Su propósito es mantener el orden, facilitar la administración y ayudar al equipo de moderación a proteger el servidor, con una interfaz y mensajes coherentes con su temática de *Made in Abyss*.
