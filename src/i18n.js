// Textos de la app en español e inglés. t('clave', { variable }) devuelve el del idioma activo.
const ES = {
  'state.falta': 'Falta', 'state.mejorable': 'Mejorable', 'state.definitiva': 'Definitiva',
  'states.falta': 'Faltan', 'states.mejorable': 'Mejorables', 'states.definitiva': 'Definitivas',
  'form.Normal': 'Normal', 'form.Alternativa': 'Alternativa', 'form.Mega': 'Mega', 'form.Gigamax': 'Gigamax',
  'form.Alola': 'Alola', 'form.Galar': 'Galar', 'form.Hisui': 'Hisui', 'form.Paldea': 'Paldea',
  'opt.alt': 'Formas alternativas', 'opt.alt.help': 'Machos y hembras distintos, Castform, Darmanitan Daruma, Rotom, Ultra-Necrozma… Desactivadas, en especies como Burmy u Oricorio vale una carta de cualquier forma.',
  'opt.mega': 'Megaevoluciones', 'opt.mega.help': 'Incluye Greninja-Ash y Kyogre y Groudon Primigenios.',
  'opt.gmax': 'Gigamax', 'opt.gmax.help': 'Incluye Eternatus Eternamax.',
  'opt.regional': 'Formas regionales', 'opt.regional.help': 'Alola, Galar, Hisui y Paldea.',

  'tab.album': 'Álbum', 'tab.binder': 'Carpeta', 'tab.hunt': 'Pendientes', 'tab.stats': 'Estadísticas', 'tab.settings': 'Ajustes',
  'nav': 'Secciones', 'opening': 'Abriendo tu álbum…',
  'notice.demo': 'Demo: lo que marques se guarda solo en este navegador.',
  'notice.offline': 'Sin conexión. Ves la última copia guardada y no puedes hacer cambios.',
  'say.offline': 'Sin conexión puedes consultar, pero no cambiar nada.', 'say.loading': 'Espera un momento, estamos cargando tu álbum.',
  'say.notSaved': 'No se ha guardado. {why}', 'say.saved': '{name}: ficha guardada', 'say.state': '{name}: {state}', 'undo': 'Deshacer',

  'album.gens': 'Generaciones', 'album.all': 'Todo el álbum', 'album.gen': 'Generación {g}',
  'album.search': 'Busca por nombre o número', 'album.allForms': 'Todas las formas', 'album.formLabel': 'Forma', 'album.stateLabel': 'Estado',
  'view.todas': 'Todas', 'view.falta': 'Me faltan', 'view.mejorable': 'Mejorables', 'view.definitiva': 'Definitivas', 'view.funda': 'Cambiar funda',
  'album.cards': '{n} cartas', 'album.card': '1 carta', 'album.noQuery': 'No hay nada con «{q}» y estos filtros.', 'album.none': 'No hay cartas con estos filtros.',
  'album.clear': 'Quitar filtros', 'album.open': 'Abrir la ficha de {name}', 'album.cycle': '{name}: {state}. Cambiar estado', 'album.anyForm': 'Cualquier forma',
  'album.by': 'Ver por', 'album.allValues': 'Todas las conseguidas', 'album.without': 'Sin {field}',
  'album.noOwned': 'Aquí aparecerán las cartas que tengas, agrupadas por este dato.',
  'by.gen': 'Generación', 'by.artist': 'Ilustrador', 'by.year': 'Año', 'by.era': 'Era', 'by.set_name': 'Set', 'by.category': 'Categoría', 'by.language': 'Idioma',
  'flag.sleeve': 'Cambiar funda',
  'album.pick': 'Seleccionar varias', 'album.pickBar': 'Cartas seleccionadas', 'album.picked': 'seleccionadas', 'album.pickedOne': 'seleccionada',
  'album.pickAll': 'Añadir las {n} que se ven', 'album.markAs': 'Marcar como', 'album.pickOne': 'Seleccionar {name}',
  'say.bulk': '{n} cartas: {what}',

  'binder.layout': 'Páginas de', 'binder.size': '{c} columnas por {r} filas ({n} cartas por página)',
  'binder.find': 'Ir a un Pokémon: nombre o número', 'binder.toGen': 'Ir a una generación', 'binder.genShort': 'Generación…', 'binder.notFound': 'No hay nada con «{q}» en la carpeta.',
  'binder.genBreak': 'Cada generación empieza en una página nueva', 'binder.pages': 'Páginas', 'binder.page': 'Página',
  'binder.pageN': 'Página {n}', 'binder.of': 'Página {p} de {n}', 'binder.prev': 'Página anterior', 'binder.next': 'Página siguiente',
  'binder.open': '{name}: {state}. Abrir la ficha', 'binder.gallery': 'Ver mis cartas ({n})', 'binder.galleryShared': 'Ver las cartas ({n})', 'binder.state': '{name}: {state}', 'binder.pagesN': 'Páginas {p}',
  'snap.save': 'Guardar imagen', 'snap.busy': 'Preparando la imagen…', 'snap.saved': 'Imagen descargada.', 'snap.shared': 'Imagen compartida.',
  'snap.error': 'No se ha podido crear la imagen. Comprueba la conexión y vuelve a probar.', 'snap.file': 'Fundario pagina {p}.png', 'snap.credit': 'Hecho con Fundario · {host}', 'binder.see': '{name}: {state}. Ver la carta en grande',
  'viewer.title': '{name}, carta a tamaño completo', 'viewer.close': 'Cerrar', 'viewer.prev': 'Carta anterior', 'viewer.next': 'Carta siguiente',
  'viewer.count': '{i} de {n}', 'viewer.zoom': 'Lupa', 'viewer.edit': 'Abrir la ficha', 'viewer.original': 'Imagen original', 'viewer.artist': 'ilustración de {a}',

  'hunt.leadShared': 'Lo que le queda por conseguir o mejorar.',
  'share.title': 'Compartir tu colección', 'share.lead': 'Crea un enlace para que cualquiera vea tu carpeta y tus pendientes, sin poder cambiar nada. Tus notas y anotaciones no se ven.',
  'share.create': 'Crear enlace', 'share.link': 'Enlace para compartir', 'share.copy': 'Copiar enlace', 'share.send': 'Compartir enlace', 'share.open': 'Ver cómo se ve',
  'share.stop': 'Dejar de compartir', 'share.stopped': 'El enlace ya no funciona.', 'share.copied': 'Enlace copiado.', 'share.copyFail': 'No se ha podido copiar. Selecciona el enlace y cópialo a mano.',
  'share.text': 'Mira mi colección en Fundario', 'share.fail': 'No se ha podido. {why}', 'share.demo': 'Disponible con una cuenta: en la demo no hay nada que compartir.',
  'share.schema': 'Para compartir hace falta volver a ejecutar supabase/schema.sql en la base de datos.',
  'shared.loading': 'Abriendo la colección…', 'shared.notice': 'Colección compartida, solo para mirar: {have} de {total} conseguidas, {fin} definitivas.',
  'shared.mine': 'Crea tu propio álbum', 'shared.goneTitle': 'Este enlace no funciona', 'shared.gone': 'Puede que quien lo compartió haya dejado de compartirlo o que el enlace esté incompleto.',
  'shared.errorTitle': 'No se ha podido abrir', 'shared.error': 'Comprueba la conexión y vuelve a cargar la página.',

  'hunt.title': 'Pendientes', 'hunt.lead': 'Lo que te queda por conseguir o mejorar. Toca el estado para cambiarlo.',
  'hunt.both': 'Faltan y mejorables', 'hunt.count': '{n} pendientes', 'hunt.done': 'No te queda nada pendiente con estos filtros.',
  'hunt.allGens': 'Todas las generaciones', 'hunt.current': 'Ahora: {what}', 'hunt.genLabel': 'Generación',

  'card.form': 'Forma de la carta', 'card.gen': 'Generación {g}', 'card.notes': 'Notas', 'card.sleeve': 'Hay que cambiarle la funda',
  'f.set_name': 'Set', 'f.number': 'Numeración', 'f.era': 'Era', 'f.category': 'Categoría', 'f.language': 'Idioma', 'f.year': 'Año',
  'f.artist': 'Ilustrador', 'f.annotation': 'Anotación', 'cancel': 'Cancelar', 'save': 'Guardar',
  'tcg.lead': 'Busca tu carta para ver su imagen y rellenar sus datos.', 'tcg.linked': 'Carta enlazada: {id}. Toca la imagen para verla en grande.',
  'tcg.find': 'Buscar la carta', 'tcg.change': 'Cambiar de carta', 'tcg.unlink': 'Quitar el enlace', 'tcg.query': 'Nombre de la carta', 'tcg.search': 'Buscar',
  'tcg.results': '{n} cartas. Toca la tuya.', 'tcg.empty': 'No hay cartas con ese nombre en este idioma. Prueba con otro idioma o en japonés con su nombre japonés.',
  'tcg.error': 'No se ha podido conectar con TCGdex. Comprueba la conexión y vuelve a probar.', 'tcg.picking': 'Cargando los datos de la carta…',
  'tcg.pick': 'Elegir {name} ({id})', 'tcg.big': 'Ver la carta en grande', 'tcg.credit': 'Cartas e imágenes de TCGdex.net',
  'lang.es': 'Español', 'lang.en': 'Inglés', 'lang.ja': 'Japonés', 'lang.it': 'Italiano', 'lang.fr': 'Francés', 'lang.de': 'Alemán',
  'lang.pt-br': 'Portugués', 'lang.ko': 'Coreano', 'lang.zh-tw': 'Chino',

  'stats.title': 'Estadísticas', 'stats.empty': 'Tu álbum está por estrenar', 'stats.full': 'Álbum completo', 'stats.left': 'Te faltan {n} de {t}',
  'stats.big': '{d} definitivas, {m} mejorables, {f} faltan', 'stats.total': 'Total', 'stats.got': 'Conseguidas', 'stats.sleeves': 'Fundas por cambiar',
  'stats.noLang': 'Con ficha sin idioma', 'stats.byGen': 'Progreso por generación', 'stats.byForm': 'Por tipo de forma', 'stats.byLang': 'Definitivas por idioma',
  'stats.byEra': 'Definitivas por era', 'stats.gen': 'Generación', 'stats.form': 'Forma', 'stats.pctGot': '% conseguida', 'stats.pctFinal': '% definitiva',
  'stats.langEmpty': 'Aparecerá cuando anotes el idioma de alguna carta definitiva.', 'stats.eraEmpty': 'Aparecerá cuando anotes la era de alguna carta definitiva.',
  'stats.counting': 'Cuentan {list}. Puedes cambiarlo en Ajustes.', 'stats.onlyBase': 'Solo cuentan las formas normales. Puedes cambiarlo en Ajustes.',

  'hist.title': 'Tu progreso en el tiempo', 'hist.empty': 'Aparecerá cuando consigas cartas: desde ahora se guarda el día en que consigues cada una.',
  'hist.onlyUndated': 'Tus {n} cartas conseguidas son de antes de que se guardaran las fechas. Las que consigas a partir de ahora irán apareciendo aquí.',
  'hist.undated1': 'No aparece 1 carta conseguida antes de que se guardaran las fechas.', 'hist.undated': 'No aparecen {n} cartas conseguidas antes de que se guardaran las fechas.', 'hist.table': 'Ver como tabla', 'hist.month': 'Mes',
  'hist.aria': 'Desde {from}: {got} conseguidas y {fin} definitivas hoy.',

  'set.title': 'Ajustes', 'set.forms': 'Qué cuenta para completar', 'set.formsLead': 'Lo que desactives desaparece del álbum, de los pendientes y de las estadísticas. Tus fichas no se borran.',
  'set.look': 'Idioma y aspecto', 'set.lang': 'Idioma', 'set.theme': 'Tema', 'theme.auto': 'Como el sistema', 'theme.light': 'Claro', 'theme.dark': 'Oscuro',
  'set.import': 'Importar un Excel', 'set.importLead': 'Usa un archivo con la hoja «Colección». Las cartas que tengan datos en el Excel sustituirán a las del álbum; las demás no cambian.',
  'set.pick': 'Elegir archivo', 'busy': 'Un momento…', 'set.found': '{n} fichas listas para importar.', 'set.unknown': ' No reconozco {n}: {list}',
  'set.doImport': 'Importar', 'set.imported': '{n} fichas importadas',
  'set.export': 'Exportar a Excel', 'set.exportLead': 'Una copia de todo tu álbum, que puedes volver a importar.',
  'set.previewNoDownload': 'Disponible al publicar la app; esta vista previa no permite descargas.', 'set.download': 'Descargar Excel', 'set.exportFail': 'No se ha podido crear el Excel.',
  'set.account': 'Tu cuenta', 'set.demoAccount': 'Modo demo', 'set.leaveDemo': 'Salir y borrar la demo', 'set.signOut': 'Cerrar sesión',
  'set.delete': 'Borrar la cuenta', 'set.deleteLead': 'Se borran para siempre tu cuenta y todas tus fichas. Descarga antes el Excel si quieres conservarlas.',
  'set.deleteWord': 'BORRAR', 'set.deleteConfirm': 'Escribe BORRAR para confirmar', 'set.deleteBtn': 'Borrar mi cuenta', 'set.deleteFail': 'No se ha borrado la cuenta. {why}',
  'set.prefsFail': 'El cambio se aplica en este dispositivo, pero no se ha guardado en tu cuenta.',

  'auth.pitchTitle': 'Completa tu Pokédex Nacional, carta a carta',
  'auth.pitch': 'Marca las que tienes, las que quieres mejorar y las que te faltan, de cualquier set e idioma. En el móvil y en el ordenador.',
  'auth.in': 'Entra en tu álbum', 'auth.up': 'Crea tu álbum', 'auth.reset': 'Recupera tu contraseña',
  'auth.inBtn': 'Entrar', 'auth.upBtn': 'Crear cuenta', 'auth.resetBtn': 'Enviar enlace',
  'auth.google': 'Continuar con Google', 'auth.or': 'o con tu correo', 'auth.googleTerms': 'Si es tu primera vez, al continuar con Google confirmas que tienes 14 años o más y aceptas las <a>condiciones</a> y la <b>política de privacidad</b>.',
  'auth.email': 'Correo', 'auth.password': 'Contraseña', 'auth.min': '8 caracteres o más.',
  'auth.accept': 'Tengo 14 años o más y acepto las <a>condiciones</a> y la <b>política de privacidad</b>.',
  'auth.checkMail': 'Revisa tu correo y abre el enlace para confirmar la cuenta. Si ya tenías una, entra con tu contraseña.',
  'auth.resetSent': 'Si hay una cuenta con ese correo, te llegará un enlace para cambiar la contraseña.',
  'auth.toUp': 'Crear una cuenta', 'auth.toReset': 'He olvidado la contraseña', 'auth.toIn': 'Ya tengo cuenta',
  'auth.demoTitle': 'Prueba el álbum', 'auth.demoLead': 'Es una demo sin cuentas. Lo que marques se guarda solo en este navegador.', 'auth.demoBtn': 'Abrir la demo',
  'auth.newPass': 'Elige una contraseña nueva', 'auth.newPassBtn': 'Guardar y entrar',

  'err.login': 'El correo o la contraseña no son correctos.', 'err.confirm': 'Falta confirmar tu correo. Abre el enlace que te enviamos.',
  'err.rate': 'Demasiados intentos seguidos. Espera un poco y vuelve a probar.', 'err.weak': 'Elige una contraseña más larga: 8 caracteres o más.',
  'err.same': 'La contraseña nueva tiene que ser distinta de la anterior.', 'err.mail': 'No hemos podido enviar el correo. Inténtalo más tarde.',
  'err.provider': 'El acceso con Google todavía no está activado.', 'err.net': 'No hay conexión. Comprueba internet y vuelve a probar.',
  'err.other': 'Algo ha fallado. Vuelve a intentarlo.',
  'err.tcgSchema': 'Lo demás se ha guardado, pero el enlace con la carta no: falta volver a ejecutar supabase/schema.sql.',
  'excel.noSheet': 'No encuentro una hoja con las columnas «Nº» y «Nombre». Usa la hoja Colección del Excel.',
  'excel.bad': 'No se ha podido abrir. Comprueba que es un archivo .xlsx.', 'excel.file': 'Mi coleccion.xlsx', 'excel.sheet': 'Colección',

  'legal.privacy': 'Privacidad', 'legal.terms': 'Condiciones', 'back': 'Volver',
}

const EN = {
  'state.falta': 'Missing', 'state.mejorable': 'Upgradable', 'state.definitiva': 'Final',
  'states.falta': 'Missing', 'states.mejorable': 'Upgradable', 'states.definitiva': 'Final',
  'form.Normal': 'Normal', 'form.Alternativa': 'Alternate', 'form.Mega': 'Mega', 'form.Gigamax': 'Gigantamax',
  'form.Alola': 'Alola', 'form.Galar': 'Galar', 'form.Hisui': 'Hisui', 'form.Paldea': 'Paldea',
  'opt.alt': 'Alternate forms', 'opt.alt.help': 'Different males and females, Castform, Zen Mode Darmanitan, Rotom, Ultra Necrozma… When off, one card of any form counts for species like Burmy or Oricorio.',
  'opt.mega': 'Mega Evolutions', 'opt.mega.help': 'Includes Ash-Greninja and Primal Kyogre and Groudon.',
  'opt.gmax': 'Gigantamax', 'opt.gmax.help': 'Includes Eternamax Eternatus.',
  'opt.regional': 'Regional forms', 'opt.regional.help': 'Alola, Galar, Hisui and Paldea.',

  'tab.album': 'Album', 'tab.binder': 'Binder', 'tab.hunt': 'To find', 'tab.stats': 'Stats', 'tab.settings': 'Settings',
  'nav': 'Sections', 'opening': 'Opening your album…',
  'notice.demo': 'Demo: what you mark is saved only in this browser.',
  'notice.offline': 'Offline. You see the last saved copy and cannot make changes.',
  'say.offline': 'Offline you can look, but not change anything.', 'say.loading': 'One moment, your album is loading.',
  'say.notSaved': 'Not saved. {why}', 'say.saved': '{name}: card saved', 'say.state': '{name}: {state}', 'undo': 'Undo',

  'album.gens': 'Generations', 'album.all': 'Whole album', 'album.gen': 'Generation {g}',
  'album.search': 'Search by name or number', 'album.allForms': 'All forms', 'album.formLabel': 'Form', 'album.stateLabel': 'Status',
  'view.todas': 'All', 'view.falta': 'Missing', 'view.mejorable': 'Upgradable', 'view.definitiva': 'Final', 'view.funda': 'Change sleeve',
  'album.cards': '{n} cards', 'album.card': '1 card', 'album.noQuery': 'Nothing matches “{q}” with these filters.', 'album.none': 'No cards match these filters.',
  'album.clear': 'Clear filters', 'album.open': 'Open the card for {name}', 'album.cycle': '{name}: {state}. Change status', 'album.anyForm': 'Any form',
  'album.by': 'View by', 'album.allValues': 'All collected', 'album.without': 'No {field}',
  'album.noOwned': 'The cards you own will show up here, grouped by this detail.',
  'by.gen': 'Generation', 'by.artist': 'Illustrator', 'by.year': 'Year', 'by.era': 'Era', 'by.set_name': 'Set', 'by.category': 'Category', 'by.language': 'Language',
  'flag.sleeve': 'Change sleeve',
  'album.pick': 'Select several', 'album.pickBar': 'Selected cards', 'album.picked': 'selected', 'album.pickedOne': 'selected',
  'album.pickAll': 'Add the {n} shown', 'album.markAs': 'Mark as', 'album.pickOne': 'Select {name}',
  'say.bulk': '{n} cards: {what}',

  'binder.layout': 'Pages of', 'binder.size': '{c} columns by {r} rows ({n} cards per page)',
  'binder.find': 'Go to a Pokémon: name or number', 'binder.toGen': 'Go to a generation', 'binder.genShort': 'Generation…', 'binder.notFound': 'Nothing matches “{q}” in the binder.',
  'binder.genBreak': 'Start each generation on a new page', 'binder.pages': 'Pages', 'binder.page': 'Page',
  'binder.pageN': 'Page {n}', 'binder.of': 'Page {p} of {n}', 'binder.prev': 'Previous page', 'binder.next': 'Next page',
  'binder.open': '{name}: {state}. Open the card', 'binder.gallery': 'See my cards ({n})', 'binder.galleryShared': 'See the cards ({n})', 'binder.state': '{name}: {state}', 'binder.pagesN': 'Pages {p}',
  'snap.save': 'Save image', 'snap.busy': 'Preparing the image…', 'snap.saved': 'Image downloaded.', 'snap.shared': 'Image shared.',
  'snap.error': 'The image could not be created. Check your connection and try again.', 'snap.file': 'Fundario page {p}.png', 'snap.credit': 'Made with Fundario · {host}', 'binder.see': '{name}: {state}. See the card large',
  'viewer.title': '{name}, full-size card', 'viewer.close': 'Close', 'viewer.prev': 'Previous card', 'viewer.next': 'Next card',
  'viewer.count': '{i} of {n}', 'viewer.zoom': 'Magnifier', 'viewer.edit': 'Open the card details', 'viewer.original': 'Original image', 'viewer.artist': 'illustrated by {a}',

  'hunt.leadShared': 'What they still need to get or upgrade.',
  'share.title': 'Share your collection', 'share.lead': 'Create a link so anyone can see your binder and your to-find list without changing anything. Your notes and annotations stay private.',
  'share.create': 'Create link', 'share.link': 'Link to share', 'share.copy': 'Copy link', 'share.send': 'Share link', 'share.open': 'See how it looks',
  'share.stop': 'Stop sharing', 'share.stopped': 'The link no longer works.', 'share.copied': 'Link copied.', 'share.copyFail': 'Could not copy. Select the link and copy it by hand.',
  'share.text': 'Check out my collection on Fundario', 'share.fail': 'That did not work. {why}', 'share.demo': 'Available with an account: the demo has nothing to share.',
  'share.schema': 'Sharing needs supabase/schema.sql to be run again on the database.',
  'shared.loading': 'Opening the collection…', 'shared.notice': 'Shared collection, view only: {have} of {total} collected, {fin} final.',
  'shared.mine': 'Create your own album', 'shared.goneTitle': 'This link does not work', 'shared.gone': 'The person who shared it may have stopped sharing, or the link is incomplete.',
  'shared.errorTitle': 'Could not open it', 'shared.error': 'Check your connection and reload the page.',

  'hunt.title': 'To find', 'hunt.lead': 'What you still need to get or upgrade. Tap the status to change it.',
  'hunt.both': 'Missing and upgradable', 'hunt.count': '{n} to go', 'hunt.done': 'Nothing left to find with these filters.',
  'hunt.allGens': 'All generations', 'hunt.current': 'Now: {what}', 'hunt.genLabel': 'Generation',

  'card.form': 'Form of the card', 'card.gen': 'Generation {g}', 'card.notes': 'Notes', 'card.sleeve': 'Its sleeve needs changing',
  'f.set_name': 'Set', 'f.number': 'Number', 'f.era': 'Era', 'f.category': 'Category', 'f.language': 'Language', 'f.year': 'Year',
  'f.artist': 'Illustrator', 'f.annotation': 'Annotation', 'cancel': 'Cancel', 'save': 'Save',
  'tcg.lead': 'Find your card to see its picture and fill in its details.', 'tcg.linked': 'Linked card: {id}. Tap the picture to see it large.',
  'tcg.find': 'Find the card', 'tcg.change': 'Change card', 'tcg.unlink': 'Remove link', 'tcg.query': 'Card name', 'tcg.search': 'Search',
  'tcg.results': '{n} cards. Tap yours.', 'tcg.empty': 'No cards with that name in this language. Try another language, or Japanese with its Japanese name.',
  'tcg.error': 'Could not connect to TCGdex. Check your connection and try again.', 'tcg.picking': 'Loading the card details…',
  'tcg.pick': 'Choose {name} ({id})', 'tcg.big': 'See the card large', 'tcg.credit': 'Cards and images from TCGdex.net',
  'lang.es': 'Spanish', 'lang.en': 'English', 'lang.ja': 'Japanese', 'lang.it': 'Italian', 'lang.fr': 'French', 'lang.de': 'German',
  'lang.pt-br': 'Portuguese', 'lang.ko': 'Korean', 'lang.zh-tw': 'Chinese',

  'stats.title': 'Stats', 'stats.empty': 'Your album is brand new', 'stats.full': 'Album complete', 'stats.left': '{n} of {t} to go',
  'stats.big': '{d} final, {m} upgradable, {f} missing', 'stats.total': 'Total', 'stats.got': 'Collected', 'stats.sleeves': 'Sleeves to change',
  'stats.noLang': 'With details but no language', 'stats.byGen': 'Progress by generation', 'stats.byForm': 'By form type', 'stats.byLang': 'Final cards by language',
  'stats.byEra': 'Final cards by era', 'stats.gen': 'Generation', 'stats.form': 'Form', 'stats.pctGot': '% collected', 'stats.pctFinal': '% final',
  'stats.langEmpty': 'Shows up once you note the language of a final card.', 'stats.eraEmpty': 'Shows up once you note the era of a final card.',
  'stats.counting': 'Counting {list}. You can change this in Settings.', 'stats.onlyBase': 'Only normal forms count. You can change this in Settings.',

  'hist.title': 'Your progress over time', 'hist.empty': 'Shows up once you collect cards: from now on, the day you get each one is saved.',
  'hist.onlyUndated': 'Your {n} collected cards are from before dates were saved. The ones you get from now on will show up here.',
  'hist.undated1': '1 card collected before dates were saved is not shown.', 'hist.undated': '{n} cards collected before dates were saved are not shown.', 'hist.table': 'See as a table', 'hist.month': 'Month',
  'hist.aria': 'Since {from}: {got} collected and {fin} final today.',

  'set.title': 'Settings', 'set.forms': 'What counts towards completion', 'set.formsLead': 'What you turn off disappears from the album, the to-find list and the stats. Your card details are kept.',
  'set.look': 'Language and appearance', 'set.lang': 'Language', 'set.theme': 'Theme', 'theme.auto': 'Same as system', 'theme.light': 'Light', 'theme.dark': 'Dark',
  'set.import': 'Import an Excel file', 'set.importLead': 'Use a file with the “Colección” (or “Collection”) sheet. Cards with data in the file replace those in the album; the rest stay as they are.',
  'set.pick': 'Choose file', 'busy': 'One moment…', 'set.found': '{n} cards ready to import.', 'set.unknown': ' {n} not recognised: {list}',
  'set.doImport': 'Import', 'set.imported': '{n} cards imported',
  'set.export': 'Export to Excel', 'set.exportLead': 'A copy of your whole album, which you can import again.',
  'set.previewNoDownload': 'Available once the app is published; this preview cannot download files.', 'set.download': 'Download Excel', 'set.exportFail': 'The Excel file could not be created.',
  'set.account': 'Your account', 'set.demoAccount': 'Demo mode', 'set.leaveDemo': 'Leave and delete the demo', 'set.signOut': 'Sign out',
  'set.delete': 'Delete account', 'set.deleteLead': 'Your account and all your cards are deleted for good. Download the Excel first if you want to keep them.',
  'set.deleteWord': 'DELETE', 'set.deleteConfirm': 'Type DELETE to confirm', 'set.deleteBtn': 'Delete my account', 'set.deleteFail': 'The account was not deleted. {why}',
  'set.prefsFail': 'The change applies on this device, but it was not saved to your account.',

  'auth.pitchTitle': 'Complete your National Pokédex, card by card',
  'auth.pitch': 'Mark the ones you have, the ones to upgrade and the ones you are missing, from any set and language. On your phone and your computer.',
  'auth.in': 'Open your album', 'auth.up': 'Create your album', 'auth.reset': 'Reset your password',
  'auth.inBtn': 'Sign in', 'auth.upBtn': 'Create account', 'auth.resetBtn': 'Send link',
  'auth.google': 'Continue with Google', 'auth.or': 'or with your email', 'auth.googleTerms': 'If this is your first time, by continuing with Google you confirm you are 14 or older and accept the <a>terms</a> and the <b>privacy policy</b>.',
  'auth.email': 'Email', 'auth.password': 'Password', 'auth.min': '8 characters or more.',
  'auth.accept': 'I am 14 or older and accept the <a>terms</a> and the <b>privacy policy</b>.',
  'auth.checkMail': 'Check your email and open the link to confirm your account. If you already had one, sign in with your password.',
  'auth.resetSent': 'If there is an account with that email, you will get a link to change the password.',
  'auth.toUp': 'Create an account', 'auth.toReset': 'I forgot my password', 'auth.toIn': 'I already have an account',
  'auth.demoTitle': 'Try the album', 'auth.demoLead': 'This is a demo without accounts. What you mark is saved only in this browser.', 'auth.demoBtn': 'Open the demo',
  'auth.newPass': 'Choose a new password', 'auth.newPassBtn': 'Save and continue',

  'err.login': 'The email or password is not correct.', 'err.confirm': 'Your email is not confirmed yet. Open the link we sent you.',
  'err.rate': 'Too many attempts in a row. Wait a little and try again.', 'err.weak': 'Choose a longer password: 8 characters or more.',
  'err.same': 'The new password must be different from the old one.', 'err.mail': 'We could not send the email. Try again later.',
  'err.provider': 'Google sign-in is not turned on yet.', 'err.net': 'No connection. Check your internet and try again.',
  'err.other': 'Something went wrong. Please try again.',
  'err.tcgSchema': 'The rest was saved, but not the card link: supabase/schema.sql needs to be run again.',
  'excel.noSheet': 'There is no sheet with the “Nº” and “Name” columns. Use the Collection sheet of the file.',
  'excel.bad': 'The file could not be opened. Check that it is an .xlsx file.', 'excel.file': 'My collection.xlsx', 'excel.sheet': 'Collection',

  'legal.privacy': 'Privacy', 'legal.terms': 'Terms', 'back': 'Back',
}

const DICT = { es: ES, en: EN }
export const LANGS = [['es', 'Español'], ['en', 'English']]

const detect = () => (typeof navigator !== 'undefined' && /^es\b/i.test(navigator.language || '') ? 'es' : 'en')
let lang = detect()
export const getLang = () => lang
export const defaultLang = detect
export function setLang(l) {
  lang = DICT[l] ? l : 'es'
  if (typeof document !== 'undefined') document.documentElement.lang = lang
}

export function t(key, vars) {
  let s = DICT[lang][key] ?? ES[key] ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v)
  return s
}

export const nameOf = (item) => (lang === 'en' ? item.en : item.name)
export const slotName = (slot) => slot.species || nameOf(slot.items[0])
export const formName = (form) => t(`form.${form}`)
