// Foto de perfil: se recorta al cuadrado del centro y se reduce a 256 px en el propio navegador.
// Así se sube poco (unos 20-40 KB) y se pierden los datos ocultos de la foto, como el lugar donde se hizo.
const SIZE = 256

export async function squarePhoto(file) {
  if (!/^image\//.test(file.type)) throw new Error('not an image')
  if (file.size > 20 * 1024 * 1024) throw new Error('too big')
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const side = Math.min(img.width, img.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
  img.close?.()
  const blob = (type) => new Promise((r) => canvas.toBlob(r, type, 0.85))
  // Safari no sabe guardar WebP: entonces devuelve PNG, y se usa JPEG.
  const webp = await blob('image/webp')
  return webp?.type === 'image/webp' ? webp : blob('image/jpeg')
}
