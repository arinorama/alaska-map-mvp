/**
 * Seed script to populate markers.json with 1000 markers
 * Run with: tsx scripts/seedData.ts
 */

import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_FILE = path.join(__dirname, '../src/data/markers.json')

const SPECIES = [
  'Reed Canarygrass',
  'White Sweetclover',
  'Bird Vetch',
  'Elodea',
  'Orange Hawkweed',
  'Spotted Knapweed',
]

interface Marker {
  id: string
  lat: number
  lng: number
  species: string
  createdBy: string
  createdAt: number
  notes?: string
}

function generateMarkers(count: number): Marker[] {
  const markers: Marker[] = []
  const baseTime = Date.now()
  const thirtyDaysAgo = baseTime - 30 * 24 * 60 * 60 * 1000

  for (let i = 0; i < count; i++) {
    // Alaska approximate bounds: 51-71 N, -180 to -130 W
    const lat = 51 + Math.random() * 20
    const lng = -180 + Math.random() * 50

    const marker: Marker = {
      id: `seed-${i}-${Math.random().toString(36).substr(2, 9)}`,
      lat: Math.round(lat * 1000000) / 1000000, // 6 decimal places
      lng: Math.round(lng * 1000000) / 1000000,
      species: SPECIES[Math.floor(Math.random() * SPECIES.length)],
      createdBy: `user-${Math.floor(Math.random() * 50)}@alaska-map.local`,
      createdAt: Math.floor(thirtyDaysAgo + Math.random() * (baseTime - thirtyDaysAgo)),
    }

    // Add notes to ~30% of markers
    if (Math.random() > 0.7) {
      const notes = [
        'Observed near water source',
        'Large infestation area',
        'Spreading rapidly',
        'First sighting in this area',
        'Follow-up needed',
        'Treatment recommended',
      ]
      marker.notes = notes[Math.floor(Math.random() * notes.length)]
    }

    markers.push(marker)
  }

  return markers
}

async function main() {
  console.log('[Seed] Generating 1000 markers...')

  const markers = generateMarkers(1000)

  console.log('[Seed] Generated markers:')
  console.log(`  - Total: ${markers.length}`)
  console.log(`  - Species distribution:`)

  const speciesCounts = SPECIES.reduce(
    (acc, species) => {
      acc[species] = markers.filter((m) => m.species === species).length
      return acc
    },
    {} as Record<string, number>
  )

  Object.entries(speciesCounts).forEach(([species, count]) => {
    console.log(`    - ${species}: ${count}`)
  })

  const withNotes = markers.filter((m) => m.notes).length
  console.log(`  - With notes: ${withNotes} (${Math.round((withNotes / markers.length) * 100)}%)`)

  const data = { markers }

  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8')

  console.log(`\n[Seed] ✓ Saved to ${DATA_FILE}`)
  console.log(`[Seed] ✓ File size: ${(JSON.stringify(data).length / 1024).toFixed(1)} KB`)
}

main().catch((error) => {
  console.error('[Seed] Error:', error)
  process.exit(1)
})
