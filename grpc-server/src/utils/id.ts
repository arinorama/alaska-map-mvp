//ID generation utilities
//Centralizes marker ID generation logic

//Generate a unique marker ID
//Format: marker-{timestamp}-{random}
export function generateMarkerId(): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).substr(2, 9)
  return `marker-${timestamp}-${random}`
}

//Generate a temporary marker ID (for client-side optimistic updates)
//Format: temp-{timestamp}-{random}
export function generateTempMarkerId(): string {
  const timestamp = Date.now()
  const random = Math.random().toString(36).slice(2, 11)
  return `temp-${timestamp}-${random}`
}
