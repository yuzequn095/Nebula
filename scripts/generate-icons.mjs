import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'

const root = resolve(import.meta.dirname, '..')
const outputDirectory = resolve(root, 'build/generated/icons')

await mkdir(outputDirectory, { recursive: true })

for (const variant of ['dark', 'light']) {
  const source = resolve(root, `assets/icons/nebula-${variant}.webp`)
  const destination = resolve(outputDirectory, `nebula-${variant}.png`)

  await sharp(source).png({ compressionLevel: 9 }).toFile(destination)
}

console.log('Generated transparent PNG app icons.')
