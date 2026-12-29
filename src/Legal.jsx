import { getLang, t } from './i18n.js'

const NAME = import.meta.env.VITE_LEGAL_NAME, MAIL = import.meta.env.VITE_LEGAL_EMAIL

const TEXTS = {
  es: (who, mail) => ({
    draft: 'Borrador: faltan los datos del responsable. Complétalos antes de abrir la app al público.',
    privacy: ['Política de privacidad', [
      ['Quién es el responsable', `${who}. Contacto: ${mail}.`],
      ['Qué datos guardamos', 'Tu correo, tu contraseña cifrada (si no entras con Google), los datos técnicos de acceso (como fecha e IP), tus preferencias de la app y lo que anotas en tu álbum. Si entras con Google, recibimos de Google tu correo, tu nombre y tu foto de perfil; no accedemos a nada más de tu cuenta de Google. No usamos publicidad ni herramientas de seguimiento.'],
      ['Para qué', 'Para darte acceso a tu álbum y mantenerlo seguro. La base legal es la prestación del servicio que pides al registrarte y nuestro interés legítimo en proteger la app.'],
      ['Quién más interviene', 'Supabase guarda las cuentas y los álbumes, Vercel sirve la app, Google interviene si eliges entrar con tu cuenta de Google y un proveedor de correo envía los mensajes de la cuenta. Tratan los datos por encargo nuestro y algunos pueden hacerlo fuera del Espacio Económico Europeo, con las garantías que exige la ley. No vendemos ni cedemos tus datos.'],
      ['Cuánto tiempo', 'Mientras tengas la cuenta. Puedes borrarla en Ajustes y se eliminan tu cuenta y tus fichas. Las copias de seguridad y los registros técnicos de los proveedores pueden tardar un tiempo en desaparecer.'],
      ['Tus derechos', `Puedes acceder a tus datos, corregirlos, borrarlos, llevártelos u oponerte a su uso. En la app puedes exportarlos y borrarlos; para lo demás, escribe a ${mail}. También puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).`],
      ['Si compartes tu colección', 'Solo si creas un enlace en Ajustes. Quien lo tenga ve las cartas de tu álbum, su estado, sus datos (set, numeración, idioma, ilustrador, fechas) y las cartas que buscas, pero no tus notas, tus anotaciones ni tu correo. Puedes dejar de compartir cuando quieras y el enlace deja de funcionar al momento.'],
      ['Tu perfil y tus amigos', 'Si creas un perfil, las demás personas con cuenta pueden encontrarte escribiendo al menos las 3 primeras letras de tu nombre de usuario, y ver entonces ese nombre, tu nombre visible y tu foto. Solo tus amigos (las personas cuya solicitud has aceptado, o que han aceptado la tuya) ven tu colección, con los mismos datos que un enlace compartido y nunca tus notas, tus anotaciones ni tu correo. También ven en sus novedades cuántas cartas has registrado cada día, y cuáles. La foto se recorta y se reduce en tu dispositivo antes de subirla, lo que borra sus datos ocultos, como el lugar donde se hizo. Puedes quitar la foto, cambiar tu nombre o dejar de ser amigo de alguien cuando quieras, y al borrar la cuenta se borra todo.'],
      ['En tu dispositivo', 'Guardamos tu sesión, tus preferencias y una copia del álbum para que puedas consultarlo sin conexión. La sesión y el álbum se borran al cerrar sesión.'],
    ]],
    terms: ['Condiciones de uso', [
      ['El servicio', `Fundario sirve para anotar tu colección de cartas y completar la Pokédex Nacional. Lo ofrece ${who}. Es gratuito y puede cambiar o dejar de ofrecerse; si ocurre, intentaremos avisarte con tiempo para que descargues tus datos.`],
      ['Tu cuenta', 'Necesitas tener 14 años o más. Cuida tu contraseña y no intentes acceder a datos de otras personas ni saturar el servicio.'],
      ['Tus datos', 'Lo que anotas es tuyo. Te recomendamos exportar una copia de vez en cuando.'],
      ['Sin relación con las marcas', 'Fundario es un proyecto independiente. No está afiliado a The Pokémon Company, Nintendo, Creatures ni GAME FREAK, ni cuenta con su respaldo. Los nombres y las ilustraciones se usan solo para identificar las cartas y pertenecen a sus titulares.'],
      ['Contacto', mail],
    ]],
  }),
  en: (who, mail) => ({
    draft: 'Draft: the details of the person responsible are missing. Fill them in before opening the app to the public.',
    privacy: ['Privacy policy', [
      ['Who is responsible', `${who}. Contact: ${mail}.`],
      ['What we store', 'Your email, your encrypted password (unless you sign in with Google), technical access data (such as date and IP), your app preferences and what you note in your album. If you sign in with Google, we receive your email, name and profile picture from Google; we do not access anything else in your Google account. We use no advertising or tracking tools.'],
      ['Why', 'To give you access to your album and keep it secure. The legal basis is providing the service you ask for when you sign up, and our legitimate interest in protecting the app.'],
      ['Who else is involved', 'Supabase stores accounts and albums, Vercel serves the app, Google takes part if you choose to sign in with your Google account, and an email provider sends account messages. They process data on our behalf, and some may do so outside the European Economic Area, with the safeguards the law requires. We do not sell or share your data.'],
      ['How long', 'For as long as you keep your account. You can delete it in Settings, and your account and cards are removed. Provider backups and technical logs may take some time to disappear.'],
      ['Your rights', `You can access, correct, delete or take your data with you, or object to its use. In the app you can export and delete it; for anything else, write to ${mail}. You can also complain to the Spanish Data Protection Agency (aepd.es).`],
      ['If you share your collection', 'Only if you create a link in Settings. Anyone with it sees the cards in your album, their status, their details (set, number, language, illustrator, dates) and the cards you want, but not your notes, your annotations or your email. You can stop sharing at any time and the link stops working straight away.'],
      ['Your profile and friends', 'If you create a profile, other people with an account can find you by typing at least the first 3 letters of your username, and then see it, your display name and your photo. Only your friends (people whose request you accepted, or who accepted yours) see your collection, with the same details as a shared link and never your notes, annotations or email. Their news also shows how many cards you added each day, and which ones. Your photo is cropped and shrunk on your device before it is uploaded, which removes its hidden data, such as where it was taken. You can remove the photo, change your name or unfriend someone at any time, and deleting your account deletes everything.'],
      ['On your device', 'We keep your session, your preferences and a copy of the album so you can look at it offline. The session and the album are removed when you sign out.'],
    ]],
    terms: ['Terms of use', [
      ['The service', `Fundario helps you note your card collection and complete the National Pokédex. It is provided by ${who}. It is free and may change or stop being offered; if that happens, we will try to warn you in time to download your data.`],
      ['Your account', 'You must be 14 or older. Look after your password and do not try to access other people\'s data or overload the service.'],
      ['Your data', 'What you note is yours. We recommend exporting a copy now and then.'],
      ['No link with the brands', 'Fundario is an independent project. It is not affiliated with or endorsed by The Pokémon Company, Nintendo, Creatures or GAME FREAK. Names and artwork are used only to identify the cards and belong to their owners.'],
      ['Contact', mail],
    ]],
  }),
}

export default function Legal({ page, go }) {
  const en = getLang() === 'en'
  const who = NAME || (en ? '[name of the person responsible missing]' : '[falta el nombre del responsable]')
  const mail = MAIL || (en ? '[contact email missing]' : '[falta el correo de contacto]')
  const text = TEXTS[en ? 'en' : 'es'](who, mail)
  const [title, parts] = page === '/privacidad' ? text.privacy : text.terms
  return (
    <main className="legal">
      <button className="ghost" onClick={() => go('/')}>{t('back')}</button>
      {(!NAME || !MAIL) && <p className="error">{text.draft}</p>}
      <h1>{title}</h1>
      {parts.map(([h, p]) => <section key={h}><h2>{h}</h2><p>{p}</p></section>)}
    </main>
  )
}
