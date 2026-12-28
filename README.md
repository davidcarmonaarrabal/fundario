# Fundario

Gestor personal para completar la Pokédex Nacional con cartas del Pokémon TCG. React + Vite, Supabase y PWA.

- Álbum por generaciones, ficha de cada carta (set, numeración, era, categoría, idioma, año, ilustrador, notas) y lista de pendientes.
- El usuario decide qué cuenta para completar: formas alternativas, Mega (incluye Greninja-Ash y los Primigenios), Gigamax (incluye Eternamax) y formas regionales. Sin formas alternativas, en especies sin forma base (Burmy, Oricorio, Meowstic…) vale una carta de cualquier forma.
- Estadísticas como las del Excel, importar y exportar Excel, español e inglés, tema claro y oscuro.
- Cuentas con correo o con Google. Las preferencias se guardan en la cuenta.

## Probarla en tu ordenador

Necesitas Node.js 22.12 o posterior (con 22.11 o anteriores falla `npm run dev` con «Cannot find native binding»).

```
npm install
npm run dev
```

Sin configurar nada se abre en **modo demo**: no hay cuentas y los datos se quedan en el navegador.

## Publicarla

### 1. Supabase (cuentas y datos)

1. Crea un proyecto en supabase.com, en una región de la Unión Europea.
2. Abre **SQL Editor**, pega entero `supabase/schema.sql` y pulsa **Run**.
3. En los ajustes de la API copia la **URL** del proyecto y la clave **publishable** (o `anon`).
   La clave `secret` o `service_role` no se usa y no debe salir de Supabase.
4. En **Authentication**, pon 8 como longitud mínima de contraseña y deja activada la confirmación por correo.

### 1b. Entrar con Google

1. En console.cloud.google.com crea un proyecto y abre **APIs y servicios > Pantalla de consentimiento de OAuth**: tipo *Externo*, nombre de la app, correo de soporte y, en dominios autorizados, el de la web y `supabase.co`.
2. En **Credenciales > Crear credenciales > ID de cliente de OAuth**, elige *Aplicación web*.
   En **URI de redirección autorizados** pon la *Callback URL* que muestra Supabase en **Authentication > Sign In / Providers > Google** (`https://<tu-proyecto>.supabase.co/auth/v1/callback`).
3. Copia el *ID de cliente* y el *secreto* en ese mismo apartado de Supabase y activa Google.
4. Publica la pantalla de consentimiento (sale de "En pruebas") para que pueda entrar cualquiera.

Hasta que lo actives, el botón «Continuar con Google» muestra «El acceso con Google todavía no está activado».

### 2. GitHub y Vercel (la web)

1. Sube esta carpeta a un repositorio de GitHub.
2. En vercel.com, importa el repositorio. Detecta Vite sin cambiar nada.
3. Añade las variables de `.env.example` y publica.
4. Con la dirección definitiva, vuelve a Supabase > **Authentication > URL Configuration** y ponla en **Site URL** y en **Redirect URLs**.

### 3. Correo (obligatorio para abrirla al público)

El correo incluido en Supabase solo escribe a miembros de tu proyecto y envía 2 mensajes por hora.
Configura un proveedor propio en **Authentication > SMTP Settings**.

## Antes de abrirla a cualquiera

- [ ] `VITE_LEGAL_NAME` y `VITE_LEGAL_EMAIL` rellenos, y los textos de `src/Legal.jsx` revisados.
- [ ] SMTP propio configurado y probado con un correo ajeno al proyecto.
- [ ] Registro, entrada con Google, recuperación de contraseña y borrado de cuenta probados en la web publicada.
- [ ] CAPTCHA activado en Supabase si empiezan a llegar registros falsos (hay que añadir su control al formulario).
- [ ] Copias de seguridad: el plan gratuito de Supabase no permite descargarlas y pausa los proyectos con poca actividad.

## Imágenes

Las ilustraciones están en `public/img` (WebP de 320 px como máximo, calidad 75) y la lista de las que hay, en `src/images.json`.
Para regenerarlas, por ejemplo tras añadir imágenes nuevas:

```
node scripts/imagenes.mjs "<carpeta Sugimori que contiene «Pokémon By Generation»>" "<carpeta RESTANTES>"
```

Las imágenes de RESTANTES se asignan a mano en la lista `EXTRA` del script. Las cartas sin imagen muestran solo el número y el nombre.

## Cartas reales (TCGdex)

En la ficha, «Buscar la carta» busca en [TCGdex](https://tcgdex.dev) (gratis, sin clave). El idioma de búsqueda
depende del de la carta: las japonesas, coreanas y chinas se buscan en japonés (con el nombre japonés de la especie,
de `src/names-ja.json`); las españolas, en español; el resto, en inglés. Sin idioma, se usa el de la app.
Al elegir una se guarda el enlace (`tcg_id` y `tcg_image`), se rellenan set, numeración, era, año e ilustrador
(el idioma y la categoría solo si estaban vacíos), y el álbum muestra la imagen de la carta en lugar de la ilustración.

`src/names-ja.json` se genera con `node scripts/nombres-ja.mjs pokemon_species_names.csv`, a partir del CSV de
[PokéAPI](https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv).

Si la base de datos se creó antes de esto, vuelve a ejecutar `supabase/schema.sql` para añadir las dos columnas.
Hasta entonces la app guarda todo lo demás y avisa de que el enlace no se ha guardado.

## Carpeta

La pestaña **Carpeta** muestra el álbum como una carpeta física, página a página. Puedes elegir el formato de página
(2×2, 3×3, 4×2, 3×4, 4×3 o 4×4, en columnas × filas) y hacer que cada generación empiece en una página nueva.
Las dos opciones se guardan en la cuenta. En el ordenador se ven dos páginas a la vez, con la primera a la derecha
como en una carpeta real. Para pasar de página: los botones, la barra, las flechas del teclado o deslizar el dedo.
El reparto en páginas está en `binderPages` de `src/model.js`. **Guardar imagen** descarga la página que ves como PNG
(o abre el menú de compartir en el móvil); lo dibuja `src/snapshot.js`.

## Compartir y progreso

- **Compartir**: en Ajustes se crea un enlace `/c/<código>` que enseña la carpeta y los pendientes sin poder cambiar nada,
  y sin notas ni anotaciones. Lo sirve la función `shared_collection` de `schema.sql`; dejar de compartir borra el código.
- **Progreso en el tiempo**: la base de datos guarda cuándo conseguiste cada carta y cuándo pasó a definitiva
  (`obtained_at`, `final_at`). Las cartas de antes de esta función toman la fecha de su último cambio.
- **Seleccionar varias** (Álbum) marca muchas cartas de una vez, con deshacer.

Estas tres cosas necesitan la versión actual de `supabase/schema.sql` aplicada en la base de datos.

## Perfil y amigos

El botón con tu foto, arriba a la derecha, abre `/perfil`:

- **Nombre de usuario** único (3 a 20 minúsculas, números o `_`), nombre visible y **foto**. La foto se recorta y se reduce a
  256 px en el navegador (`src/photo.js`) y se guarda en Supabase Storage, en el bucket `avatars`, dentro de la carpeta de cada cuenta.
- **Amigos**: se buscan por el principio del nombre de usuario y se envía una solicitud; cuando la otra persona la acepta,
  cada uno puede ver la colección del otro en `/amigos/<nombre>`, sin notas ni anotaciones.
- La base de datos decide quién ve qué: tablas `profiles` y `friendships` y funciones `befriend`, `unfriend`,
  `my_friends`, `search_profiles` y `friend_collection` en `schema.sql`. Las pruebas de permisos lo comprueban.

El bucket de fotos y sus permisos los crea el mismo `schema.sql`. Si Supabase no deja crear los permisos desde el editor
SQL, avisa con un mensaje y hay que crearlos en **Storage > Policies**: cada persona solo puede subir, cambiar y borrar
archivos dentro de la carpeta con su id.

## Seguridad

- **Base de datos**: cada tabla tiene permisos por fila. Cada persona solo lee y cambia lo suyo; lo que se enseña a otros
  (enlace compartido, amigos, buscador) sale de funciones que comprueban el permiso y devuelven lo mínimo: nunca notas,
  anotaciones, correos ni identificadores internos. Las amistades solo se tocan a través de esas funciones, que limitan
  las solicitudes sin responder (30) y los amigos (500); una solicitud rechazada no se puede repetir.
  `npm test` lo comprueba todo contra un Postgres de prueba.
- **Fotos**: solo WebP o JPEG de hasta 512 KB, como mucho 5 por persona y solo en su carpeta.
- **Nombres**: hay nombres de usuario reservados (`admin`, `soporte`, `fundario...`) y el nombre visible no admite
  caracteres invisibles ni de los que dan la vuelta al texto.
- **Web** (`vercel.json`): la política de contenido solo deja cargar código propio y conectar con este proyecto de
  Supabase y con TCGdex. Si cambias de proyecto de Supabase, cambia también su dirección ahí.
- **Cuentas** (`supabase/config.toml`): contraseñas de 8 caracteres o más, correo confirmado y, para cambiar la
  contraseña, haber entrado hace poco.

## Instalarla en el móvil

- Android (Chrome): menú > **Instalar aplicación**.
- iPhone (Safari): Compartir > **Añadir a pantalla de inicio**.

## Pruebas

`npm test` comprueba los permisos de la base de datos y la importación y exportación de Excel.

## Dónde está cada cosa

| Archivo | Qué hace |
|---|---|
| `supabase/schema.sql` | Tablas, permisos y catálogo |
| `src/catalog.json` | Lista de cartas. Si la cambias, añade también la fila en `schema.sql` |
| `src/Binder.jsx` | Vista de carpeta |
| `src/Shared.jsx` | Página pública de una colección compartida |
| `src/History.jsx` | Gráfica de progreso en el tiempo |
| `src/Profile.jsx` | Perfil, amigos, solicitudes y buscador |
| `src/Friend.jsx` | Colección de un amigo |
| `src/Collection.jsx` | Vista de solo lectura que comparten el enlace y los amigos |
| `src/store.js` | Sesión, carga y guardado |
| `src/excel.js` | Importar y exportar Excel |
| `src/Legal.jsx` | Privacidad y condiciones |
| `src/app.css` | Colores y diseño |

## Licencia

El código se publica bajo licencia [MIT](LICENSE). Las ilustraciones, los nombres y las marcas de Pokémon pertenecen a sus propietarios y no están cubiertos por ella.
