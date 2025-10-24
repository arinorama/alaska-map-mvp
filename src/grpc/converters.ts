//Converter utilities for transforming between Protobuf messages and application types
//Centralizes proto <-> Marker conversions to avoid repetition

import type { Marker as ProtoMarker } from './gen/markers_pb'
import type { Marker } from '@/types/marker'

//Convert a Protobuf Marker to application Marker type
//Handles BigInt -> Number conversion and optional field normalization
export function protoToMarker(proto: ProtoMarker): Marker {
  return {
    id: proto.id,
    lat: proto.lat,
    lng: proto.lng,
    species: proto.species,
    createdBy: proto.createdBy,
    createdAt: Number(proto.createdAt),
    notes: proto.notes || undefined,
    photoUrl: proto.photoUrl || undefined,
  }
}

//Convert multiple Protobuf Markers to application Marker types
export function protoToMarkers(protos: ProtoMarker[]): Marker[] {
  return protos.map(protoToMarker)
}

//Convert application Marker to Protobuf Marker format
//Handles Number -> BigInt conversion and optional field defaults
export function markerToProto(marker: Marker): {
  id: string
  lat: number
  lng: number
  species: string
  createdBy: string
  createdAt: bigint
  notes: string
  photoUrl: string
} {
  return {
    id: marker.id,
    lat: marker.lat,
    lng: marker.lng,
    species: marker.species,
    createdBy: marker.createdBy,
    createdAt: BigInt(marker.createdAt),
    notes: marker.notes || '',
    photoUrl: marker.photoUrl || '',
  }
}

//Convert partial Marker data (for creation) to Protobuf format
export function partialMarkerToProto(marker: Omit<Marker, 'id' | 'createdAt'>): {
  id: string
  lat: number
  lng: number
  species: string
  createdBy: string
  createdAt: bigint
  notes: string
  photoUrl: string
} {
  return {
    id: '', // Server will generate
    lat: marker.lat,
    lng: marker.lng,
    species: marker.species,
    createdBy: marker.createdBy,
    createdAt: BigInt(0), // Server will generate
    notes: marker.notes || '',
    photoUrl: marker.photoUrl || '',
  }
}
