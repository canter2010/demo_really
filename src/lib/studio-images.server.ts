import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

export const maxStudioImageBytes = 12 * 1024 * 1024;
const directory = () => join(process.env.STUDIO_LOCAL_DATA_DIR ?? join(process.cwd(), '.studio-data'), 'images');

export async function saveStudioImage(file: File) {
  if (file.size > maxStudioImageBytes) throw new Error('La foto supera el límite.');
  const source = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 64_000_000 });
  const { format } = await source.metadata();
  if (!format || !['jpeg', 'png', 'webp', 'heif'].includes(format)) throw new Error('Formato de imagen no admitido.');
  const image = await source.rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  const name = createHash('sha256').update(image).digest('hex') + '.webp';
  const folder = directory();
  await mkdir(folder, { recursive: true });
  try {
    await writeFile(join(folder, name), image, { flag: 'wx' });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
  }
  return '/imagenes-admin/' + name;
}

export async function readStudioImage(name: string) {
  if (!/^[a-f0-9]{64}\.webp$/.test(name)) return undefined;
  try {
    return await readFile(join(directory(), name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
}
