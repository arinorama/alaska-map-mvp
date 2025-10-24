//Converter utilities for transforming between storage types and Protobuf messages
//Centralizes Marker <-> proto conversions to avoid repetition

import { Marker as ProtoMarker } from '../gen/markers_pb.js'
import type { Marker } from '../storage/jsonStore.js'

//Convert storage Marker to Protobuf Marker
//Handles Number -> BigInt conversion and optional field defaults
export function markerToProto(marker: Marker): ProtoMarker {
  return new ProtoMarker({
    id: marker.id,
    lat: marker.lat,
    lng: marker.lng,
    species: marker.species,
    createdBy: marker.createdBy,
    createdAt: BigInt(marker.createdAt),
    notes: marker.notes || '',
    photoUrl: marker.photoUrl || '',
  })
}

//Convert multiple storage Markers to Protobuf Markers
export function markersToProto(markers: Marker[]): ProtoMarker[] {
  return markers.map(markerToProto)
}

//Convert Protobuf Marker to storage Marker
//Handles BigInt -> Number conversion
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
