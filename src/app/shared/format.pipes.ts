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

/** Pace is only shown when both values exist. Time without GPS is left out, as its distance is. */
@Pipe({ name: 'pace' })
export class PacePipe implements PipeTransform {
  transform(run: {
    distanceKm: number | null;
    durationSeconds: number | null;
    gapSeconds?: number;
  }): string {
    const measuredSeconds = (run.durationSeconds ?? 0) - (run.gapSeconds ?? 0);
    if (!run.distanceKm || measuredSeconds <= 0) return 'Não disponível';
    const secondsPerKm = Math.round(measuredSeconds / run.distanceKm);
    return `${Math.floor(secondsPerKm / 60)}:${String(secondsPerKm % 60).padStart(2, '0')} min/km`;
  }
}

/** Running clock, such as 5:07 or 1:05:07. */
@Pipe({ name: 'clock' })
export class ClockPipe implements PipeTransform {
  transform(totalSeconds: number): string {
    const two = (value: number) => String(value).padStart(2, '0');
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = two(totalSeconds % 60);
    return hours ? `${hours}:${two(minutes)}:${seconds}` : `${minutes}:${seconds}`;
  }
}
