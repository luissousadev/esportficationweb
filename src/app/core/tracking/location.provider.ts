import { Injectable } from '@angular/core';
import { Fix } from './run-session';

export type LocationError = 'denied' | 'unavailable' | 'unsupported';

/** Browser GPS. The browser asks for permission on the first `watch`. */
@Injectable({ providedIn: 'root' })
export class LocationProvider {
  /** Returns a function that stops the capture. */
  watch(onFix: (fix: Fix) => void, onError: (error: LocationError) => void): () => void {
    // Browsers only offer the location on HTTPS pages and on localhost.
    if (!('geolocation' in navigator) || !window.isSecureContext) {
      onError('unsupported');
      return () => undefined;
    }
    let active = true;
    let permission: PermissionStatus | undefined;
    const onPermissionChange = () => {
      if (active && permission?.state === 'denied') onError('denied');
    };
    const id = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!active) return;
        onFix({ lat: coords.latitude, lng: coords.longitude, accuracyM: coords.accuracy });
      },
      (error) => {
        if (active) onError(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
    );
    // Not every browser reports a revoked permission through watchPosition.
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((status) => {
        permission = status;
        if (active) status.addEventListener('change', onPermissionChange);
      })
      .catch(() => undefined);
    return () => {
      active = false;
      navigator.geolocation.clearWatch(id);
      permission?.removeEventListener('change', onPermissionChange);
    };
  }
}
