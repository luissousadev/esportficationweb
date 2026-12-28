import { Pipe, PipeTransform } from '@angular/core';

const NOT_RECORDED = 'Não registrada';

@Pipe({ name: 'distance' })
export class DistancePipe implements PipeTransform {
  transform(km: number | null): string {
    return km === null
      ? NOT_RECORDED
      : `${km.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km`;
  }
}

@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  transform(totalSeconds: number | null): string {
    if (totalSeconds === null) return NOT_RECORDED;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.round(totalSeconds % 60);
    if (hours) return `${hours} h ${minutes} min`;
    return seconds ? `${minutes} min ${seconds} s` : `${minutes} min`;
  }
}

/** Pace is only shown when both values exist. */
@Pipe({ name: 'pace' })
export class PacePipe implements PipeTransform {
  transform(run: { distanceKm: number | null; durationSeconds: number | null }): string {
    if (!run.distanceKm || !run.durationSeconds) return 'Não disponível';
    const secondsPerKm = Math.round(run.durationSeconds / run.distanceKm);
    return `${Math.floor(secondsPerKm / 60)}:${String(secondsPerKm % 60).padStart(2, '0')} min/km`;
  }
}
