import { saveImage } from './repo'

/** Shrinks a photo in the browser before storing it. Falls back to JPEG where WebP cannot be written. */
export const storePhoto = async (file: File, longest = 1400): Promise<string> => {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('That file could not be read as a picture. Try a JPG, PNG or WebP.')
  }
  const k = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * k))
  canvas.height = Math.max(1, Math.round(bitmap.height * k))
  const g = canvas.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const make = (type: string) => new Promise<Blob | null>(r => canvas.toBlob(r, type, 0.82))
  const webp = await make('image/webp')
  const blob = webp?.type === 'image/webp' ? webp : await make('image/jpeg')
  if (!blob) throw new Error('That picture could not be saved. Try a smaller one.')
  return saveImage(blob)
}
