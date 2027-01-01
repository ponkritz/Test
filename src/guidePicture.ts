// CON-276: a picture from the person's computer made ready for the guide — drawn again as a JPEG of at most 1,600 pixels
// wide, so hidden data of the file (place, author, camera) is not kept and the file stays small.
const maxWidth = 1600, maxSourceBytes = 20_000_000
export async function preparePicture(file: Blob): Promise<Uint8Array> {
  if (!/^image\/(png|jpeg|webp|gif|bmp)$/.test(file.type)) throw new Error('Choose a picture: PNG, JPEG, WebP, GIF or BMP.')
  if (file.size > maxSourceBytes) throw new Error('The picture is larger than 20 MB.')
  let image: ImageBitmap
  try { image = await createImageBitmap(file) } catch { throw new Error('This file cannot be read as a picture.') }
  const scale = Math.min(1, maxWidth / image.width), canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale))
  const draw = canvas.getContext('2d')!
  draw.fillStyle = 'white'; draw.fillRect(0, 0, canvas.width, canvas.height); draw.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((made) => made ? resolve(made) : reject(new Error('The picture could not be made.')), 'image/jpeg', 0.88))
  return new Uint8Array(await blob.arrayBuffer())
}
