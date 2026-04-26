declare module 'react-leaflet' {
  import type { ComponentType, ReactNode } from 'react';

  export const MapContainer: ComponentType<{
    center: [number, number];
    zoom: number;
    scrollWheelZoom?: boolean;
    className?: string;
    children?: ReactNode;
  }>;

  export const TileLayer: ComponentType<{
    attribution?: string;
    url: string;
  }>;

  export const CircleMarker: ComponentType<{
    center: [number, number];
    radius?: number;
    pathOptions?: Record<string, unknown>;
    eventHandlers?: Record<string, () => void>;
    children?: ReactNode;
  }>;

  export const Popup: ComponentType<{
    children?: ReactNode;
  }>;
}

