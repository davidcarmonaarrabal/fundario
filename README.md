# Fundario

Álbum digital para llevar el control de una colección de cartas. React + Vite, Supabase y PWA.

## Probarla en tu ordenador

Necesitas Node.js 22 o posterior.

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
- [ ] Registro, recuperación de contraseña y borrado de cuenta probados en la web publicada.
- [ ] CAPTCHA activado en Supabase si empiezan a llegar registros falsos (hay que añadir su control al formulario).
- [ ] Copias de seguridad: el plan gratuito de Supabase no permite descargarlas y pausa los proyectos con poca actividad.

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
| `src/store.js` | Sesión, carga y guardado |
| `src/excel.js` | Importar y exportar Excel |
| `src/Legal.jsx` | Privacidad y condiciones |
| `src/app.css` | Colores y diseño |
