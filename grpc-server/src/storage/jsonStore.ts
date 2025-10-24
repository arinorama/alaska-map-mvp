//JSON-based storage layer for markers
import { promises as fs } from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { logger } from '../utils/logger.js'
import { generateMarkerId } from '../utils/id.js'
import { isMarkerInBounds } from '../utils/spatial.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_FILE = path.join(__dirname, '../data/markers.json')

export interface Marker {
  id: string
  lat: number
  lng: number
  species: string
  createdBy: string
  createdAt: number
  notes?: string
  photoUrl?: string
}

export interface MarkersData {
  markers: Marker[]
}

type UpdateListener = (marker: Marker) => void

//JSON-based marker storage with event system for streaming
class JsonStore {
  private data: MarkersData = { markers: [] }
  private updateListeners: Set<UpdateListener> = new Set()

  //Load markers from JSON file
  async load(): Promise<void> {
    try {
      const content = await fs.readFile(DATA_FILE, 'utf-8')
      this.data = JSON.parse(content)
      logger.info('Storage', `Loaded ${this.data.markers.length} markers from ${DATA_FILE}`)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        logger.info('Storage', 'No data file found, starting with empty dataset')
        this.data = { markers: [] }
        await this.save()
      } else {
        logger.error('Storage', 'Error loading data', error)
        throw error
      }
    }
  }

  //Save markers to JSON file
  async save(): Promise<void> {
    try {
      await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })
      await fs.writeFile(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf-8')
      logger.info('Storage', `Saved ${this.data.markers.length} markers to ${DATA_FILE}`)
    } catch (error) {
      logger.error('Storage', 'Error saving data', error)
      throw error
    }
  }

  //Get all markers within geographic bounds
  //Handles International Date Line (180 degree meridian) wrap-around
  getMarkersInBounds(swLat: number, swLng: number, neLat: number, neLng: number): Marker[] {
    const filtered = this.data.markers.filter((m) =>
      isMarkerInBounds(m, swLat, swLng, neLat, neLng)
    )

    logger.info(
      'Storage',
      `Query bounds: [${swLat}, ${swLng}] to [${neLat}, ${neLng}] - Found ${filtered.length} markers`
    )
    return filtered
  }

  //Add new marker
  async addMarker(marker: Omit<Marker, 'id' | 'createdAt'>): Promise<Marker> {
    const newMarker: Marker = {
      ...marker,
      id: generateMarkerId(),
      createdAt: Date.now(),
    }

    this.data.markers.push(newMarker)
    await this.save()

    logger.info('Storage', `Added marker ${newMarker.id}`)

    // Notify stream listeners
    this.notifyUpdate(newMarker)

    return newMarker
  }

  //Update existing marker
  async updateMarker(marker: Marker): Promise<Marker> {
    const index = this.data.markers.findIndex((m) => m.id === marker.id)
    if (index === -1) {
      throw new Error(`Marker ${marker.id} not found`)
    }

    this.data.markers[index] = marker
    await this.save()

    logger.info('Storage', `Updated marker ${marker.id}`)

    // Notify stream listeners
    this.notifyUpdate(marker)

    return marker
  }

  //Delete marker
  async deleteMarker(id: string): Promise<void> {
    const index = this.data.markers.findIndex((m) => m.id === id)
    if (index === -1) {
      throw new Error(`Marker ${id} not found`)
    }

    this.data.markers.splice(index, 1)
    await this.save()

    logger.info('Storage', `Deleted marker ${id}`)
  }

  //Register listener for marker updates (for server streaming)
  //Returns an unsubscribe function
  onUpdate(listener: UpdateListener): () => void {
    this.updateListeners.add(listener)
    console.log(`[Storage] Registered update listener (${this.updateListeners.size} total)`)

    return () => {
      this.updateListeners.delete(listener)
      console.log(`[Storage] Unregistered update listener (${this.updateListeners.size} remaining)`)
    }
  }

  /**
   * Notify all listeners of a marker update
   */
  private notifyUpdate(marker: Marker): void {
    logger.info(
      'Storage',
      `Broadcasting update for marker ${marker.id} to ${this.updateListeners.size} listeners`
    )
    this.updateListeners.forEach((listener) => {
      try {
        listener(marker)
      } catch (error) {
        logger.error('Storage', 'Error in update listener', error)
      }
    })
  }

  //Get total marker count
  getMarkerCount(): number {
    return this.data.markers.length
  }
}

// Singleton instance
export const store = new JsonStore()
