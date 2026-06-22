import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents, CircleMarker } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
})

L.Marker.prototype.options.icon = defaultIcon

interface LocationMapProps {
  latitude?: number
  longitude?: number
  onLocationSelect?: (lat: number, lng: number) => void
  markers?: Array<{
    lat: number
    lng: number
    label: string
    size?: number
    color?: string
  }>
  height?: string
  interactive?: boolean
  zoom?: number
}

function MapClickHandler({
  onLocationSelect,
}: {
  onLocationSelect: (lat: number, lng: number) => void
}) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

export function LocationMap({
  latitude = 12.9716,
  longitude = 77.5946,
  onLocationSelect,
  markers,
  height = '300px',
  interactive = true,
  zoom = 7,
}: LocationMapProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div
        className="rounded-lg bg-muted animate-pulse flex items-center justify-center text-sm text-muted-foreground"
        style={{ height }}
      >
        Loading map...
      </div>
    )
  }

  return (
    <div style={{ height }} className="rounded-lg overflow-hidden border">
      <MapContainer
        center={[latitude, longitude]}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={interactive}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {onLocationSelect && interactive && (
          <MapClickHandler onLocationSelect={onLocationSelect} />
        )}
        {onLocationSelect && latitude && longitude && (
          <Marker position={[latitude, longitude]} />
        )}
        {markers?.map((m, i) => (
          <CircleMarker
            key={i}
            center={[m.lat, m.lng]}
            radius={Math.max(8, (m.size || 1) * 6)}
            pathOptions={{
              fillColor: m.color || '#2F6F4F',
              fillOpacity: 0.7,
              color: '#fff',
              weight: 2,
            }}
          />
        ))}
      </MapContainer>
    </div>
  )
}
