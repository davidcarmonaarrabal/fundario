const NAME = import.meta.env.VITE_LEGAL_NAME, MAIL = import.meta.env.VITE_LEGAL_EMAIL
const who = NAME || '[falta el nombre del responsable]', mail = MAIL || '[falta el correo de contacto]'

export default function Legal({ page, go }) {
  return (
    <main className="legal">
      <button className="ghost" onClick={() => go('/')}>Volver</button>
      {(!NAME || !MAIL) && <p className="error">Borrador: faltan los datos del responsable. Complétalos antes de abrir la app al público.</p>}
      {page === '/privacidad' ? (
        <>
          <h1>Política de privacidad</h1>
          <h2>Quién es el responsable</h2><p>{who}. Contacto: {mail}.</p>
          <h2>Qué datos guardamos</h2><p>Tu correo, tu contraseña cifrada, los datos técnicos de acceso (como fecha e IP) y lo que anotas en tu álbum. No usamos publicidad ni herramientas de seguimiento.</p>
          <h2>Para qué</h2><p>Para darte acceso a tu álbum y mantenerlo seguro. La base legal es la prestación del servicio que pides al registrarte y nuestro interés legítimo en proteger la app.</p>
          <h2>Quién más interviene</h2><p>Supabase guarda las cuentas y los álbumes, Vercel sirve la app y un proveedor de correo envía los mensajes de la cuenta. Tratan los datos por encargo nuestro y algunos pueden hacerlo fuera del Espacio Económico Europeo, con las garantías que exige la ley. No vendemos ni cedemos tus datos.</p>
          <h2>Cuánto tiempo</h2><p>Mientras tengas la cuenta. Puedes borrarla en Ajustes y se eliminan tu cuenta y tus fichas. Las copias de seguridad y los registros técnicos de los proveedores pueden tardar un tiempo en desaparecer.</p>
          <h2>Tus derechos</h2><p>Puedes acceder a tus datos, corregirlos, borrarlos, llevártelos u oponerte a su uso. En la app puedes exportarlos y borrarlos; para lo demás, escribe a {mail}. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).</p>
          <h2>En tu dispositivo</h2><p>Guardamos tu sesión y una copia del álbum para que puedas consultarlo sin conexión. Se borran al cerrar sesión.</p>
        </>
      ) : (
        <>
          <h1>Condiciones de uso</h1>
          <h2>El servicio</h2><p>Fundario sirve para anotar tu colección de cartas. Lo ofrece {who}. Es gratuito y puede cambiar o dejar de ofrecerse; si ocurre, intentaremos avisarte con tiempo para que descargues tus datos.</p>
          <h2>Tu cuenta</h2><p>Necesitas tener 14 años o más. Cuida tu contraseña y no intentes acceder a datos de otras personas ni saturar el servicio.</p>
          <h2>Tus datos</h2><p>Lo que anotas es tuyo. Te recomendamos exportar una copia de vez en cuando.</p>
          <h2>Sin relación con las marcas</h2><p>Fundario es un proyecto independiente. No está afiliado a The Pokémon Company, Nintendo, Creatures ni GAME FREAK, ni cuenta con su respaldo. Los nombres se usan solo para identificar las cartas y pertenecen a sus titulares.</p>
          <h2>Contacto</h2><p>{mail}</p>
        </>
      )}
    </main>
  )
}
