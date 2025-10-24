import { useState } from 'react'
import type { Marker } from '@/types/marker'
import { Container, Text, Button } from '@/components/atoms'
import { DialogWrapper, FormField, SelectField } from '@/components/molecules'
import { useMarkerStore, useIsAuthenticated, useUser } from '@/stores'
import { SPECIES_COLORS } from '@/utils/constants'
import { logger } from '@/utils/logger'
import { createTempMarkerId } from '@/utils/marker'

interface MarkerEditModalProps {
  markerId?: string | null
  initialLat?: number
  initialLng?: number
  hideCoordinates?: boolean
  onClose: () => void
}

export function MarkerEditModal({
  markerId,
  initialLat,
  initialLng,
  hideCoordinates = false,
  onClose,
}: MarkerEditModalProps) {
  const isAuthenticated = useIsAuthenticated()
  const user = useUser()
  const addMarker = useMarkerStore((state) => state.addMarker)
  const updateMarker = useMarkerStore((state) => state.updateMarker)
  const getMarkerById = useMarkerStore((state) => state.getMarkerById)

  const existingMarker = markerId ? getMarkerById(markerId) : null
  const isEditMode = !!existingMarker

  const [species, setSpecies] = useState(existingMarker?.species || '')
  const [notes, setNotes] = useState(existingMarker?.notes || '')
  const [lat, setLat] = useState(existingMarker?.lat || initialLat || 0)
  const [lng, setLng] = useState(existingMarker?.lng || initialLng || 0)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const availableSpecies = Object.keys(SPECIES_COLORS).filter((s) => s !== 'Other')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!isAuthenticated || !user) {
      alert('You must be logged in to add or edit markers')
      return
    }

    if (!species) {
      alert('Please select a species')
      return
    }

    setIsSubmitting(true)

    try {
      if (isEditMode && existingMarker) {
        const updated: Marker = {
          ...existingMarker,
          species,
          notes,
          lat,
          lng,
        }
        await updateMarker(updated)
      } else {
        const newMarker: Omit<Marker, 'id' | 'createdAt'> & { id?: string; createdAt?: number } = {
          id: createTempMarkerId(),
          lat,
          lng,
          species,
          notes,
          createdBy: user.email,
          createdAt: Date.now(),
        }
        await addMarker(newMarker as Marker)
      }

      onClose()
    } catch (error) {
      logger.error('Modal', 'Submit error', error)
      alert('Failed to save marker. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <DialogWrapper
        open
        onClose={onClose}
        title="Authentication Required"
        maxWidth="xs"
        actions={
          <Button onClick={onClose} variant="primary">
            Close
          </Button>
        }
      >
        <Text variant="body">Please sign in to add or edit markers.</Text>
      </DialogWrapper>
    )
  }

  return (
    <DialogWrapper
      open
      onClose={onClose}
      title={isEditMode ? 'Edit Marker' : 'Add New Marker'}
      maxWidth="sm"
      draggable={true}
      storageKey="marker-edit-modal-position"
      actions={
        <>
          <Button onClick={onClose} variant="text">
            Cancel
          </Button>
          <Button type="submit" form="marker-form" loading={isSubmitting} variant="secondary">
            {isEditMode ? 'Update' : 'Add Marker'}
          </Button>
        </>
      }
    >
      <form
        id="marker-form"
        onSubmit={(e) => {
          void handleSubmit(e)
        }}
      >
        <Container variant="column" gap={2} sx={{ mt: 2 }}>
          <SelectField
            label="Species"
            value={species}
            onChange={setSpecies}
            options={availableSpecies}
            placeholder="Select species..."
            required
          />

          {!hideCoordinates && (
            <>
              <FormField
                label="Latitude"
                type="number"
                value={lat}
                onChange={(val) => setLat(parseFloat(val))}
                step={0.0001}
                required
              />

              <FormField
                label="Longitude"
                type="number"
                value={lng}
                onChange={(val) => setLng(parseFloat(val))}
                step={0.0001}
                required
              />
            </>
          )}

          <FormField
            label="Notes"
            value={notes}
            onChange={setNotes}
            multiline
            rows={4}
            placeholder="Additional observations..."
          />
        </Container>
      </form>
    </DialogWrapper>
  )
}
