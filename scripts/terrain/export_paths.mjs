import { readFile, writeFile } from 'node:fs/promises'

// The game computes its bank and water levels directly from the centre lines.
const directory = new URL('../../src/world/', import.meta.url)
const source = JSON.parse(await readFile(new URL('far_rivers.json', directory), 'utf8'))
const { version, source: attribution, license, timestamp, tile, extent, paths } = source
const asset = { version, source: attribution, license, timestamp, tile, extent, paths }
await writeFile(new URL('channels.json', directory), JSON.stringify(asset))
