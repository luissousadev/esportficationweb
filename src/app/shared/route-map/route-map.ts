import { Component, computed, inject, input } from '@angular/core';
import { RoutePoint } from '../../core/runs/run.models';
import { MapPreference } from './map-preference';

const WIDTH = 320;
const HEIGHT = 240;
const MARGIN = 28;
const TILE = 256;
const MAX_ZOOM = 17;

/**
 * Draws the route on the device. The street map behind it is optional, because loading it tells
 * OpenStreetMap which region is on the screen. The route itself is never sent.
 */
@Component({
  selector: 'app-route-map',
  template: `
    <svg [attr.viewBox]="viewBox" role="img" [attr.aria-label]="label()">
      @if (view(); as view) {
        @for (tile of view.tiles; track tile.url) {
          <image
            [attr.href]="tile.url"
            [attr.x]="tile.x"
            [attr.y]="tile.y"
            width="256.5"
            height="256.5"
          />
        }
        @for (line of view.lines; track $index) {
          <polyline class="outline" [attr.points]="line" />
          <polyline class="line" [attr.points]="line" />
        }
        @if (view.start; as start) {
          <circle class="start" [attr.cx]="start[0]" [attr.cy]="start[1]" r="6" />
        }
        @if (view.end; as end) {
          <circle class="end" [attr.cx]="end[0]" [attr.cy]="end[1]" r="8" />
        }
      }
    </svg>
    @if (preference.streets()) {
      <p>
        Mapa ©
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener"
          >colaboradores do OpenStreetMap</a
        >
      </p>
      <button class="button secondary" type="button" (click)="preference.set(false)">
        Ocultar ruas
      </button>
    } @else {
      <button class="button secondary" type="button" (click)="preference.set(true)">
        Mostrar ruas no mapa
      </button>
      <p>
        As ruas vêm do OpenStreetMap, um serviço externo que fica sabendo a região mostrada. O seu
        percurso não é enviado.
      </p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }
    svg {
      width: 100%;
      border: 1px solid var(--color-border);
      border-radius: 22px;
      background: var(--color-raised);
    }
    /* The street map only exists in light colors. */
    :host-context([data-theme='dark']) image {
      filter: invert(1) hue-rotate(180deg) brightness(0.95) contrast(0.85);
    }
    /* The route keeps its colors: the white outline makes it readable on both themes. */
    polyline {
      fill: none;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .outline {
      stroke: #fff;
      stroke-width: 8;
    }
    .line {
      stroke: #1c66b3;
      stroke-width: 4;
    }
    circle {
      stroke: #fff;
      stroke-width: 3;
    }
    .start {
      fill: #1c66b3;
    }
    .end {
      fill: #d3303c;
    }
    p {
      margin: 0;
      color: var(--color-muted);
      font-size: 12px;
      line-height: 1.5;
    }
  `,
})
export class RouteMap {
  protected readonly preference = inject(MapPreference);

  readonly segments = input.required<readonly RoutePoint[][]>();
  /** Current position, while the run is open. */
  readonly position = input<RoutePoint | null>(null);

  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly label = computed(() =>
    this.segments().some((segment) => segment.length > 1)
      ? 'Desenho do percurso. O ponto azul é o início e o vermelho é a última posição.'
      : 'Sua posição atual.',
  );

  protected readonly view = computed(() => {
    const segments = this.segments();
    const last = this.position() ?? segments.at(-1)?.at(-1);
    if (!last) return null;
    const points = [...segments.flat(), last];
    let zoom = MAX_ZOOM;
    let box = bounds(points, zoom);
    while (zoom > 1 && (box.width > WIDTH - 2 * MARGIN || box.height > HEIGHT - 2 * MARGIN)) {
      box = bounds(points, --zoom);
    }
    const left = box.centerX - WIDTH / 2;
    const top = box.centerY - HEIGHT / 2;
    const place = (point: RoutePoint): RoutePoint => {
      const [x, y] = project(point, zoom);
      return [Math.round((x - left) * 10) / 10, Math.round((y - top) * 10) / 10];
    };
    const start = segments.find((segment) => segment.length)?.[0];
    return {
      tiles: this.preference.streets() ? tilesFor(left, top, zoom) : [],
      lines: segments
        .filter((segment) => segment.length > 1)
        .map((segment) => segment.map((point) => place(point).join(',')).join(' ')),
      start: start && place(start),
      end: place(last),
    };
  });
}

/** Web Mercator, in pixels of the whole world at the given zoom. */
function project([lat, lng]: RoutePoint, zoom: number): RoutePoint {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return [
    ((lng + 180) / 360) * size,
    (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  ];
}

function bounds(points: readonly RoutePoint[], zoom: number) {
  let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const point of points) {
    const [x, y] = project(point, zoom);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  return {
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

function tilesFor(left: number, top: number, zoom: number) {
  const tiles: { url: string; x: number; y: number }[] = [];
  const count = 2 ** zoom;
  for (let row = Math.floor(top / TILE); row * TILE < top + HEIGHT; row++) {
    for (let column = Math.floor(left / TILE); column * TILE < left + WIDTH; column++) {
      if (row < 0 || row >= count || column < 0 || column >= count) continue;
      tiles.push({
        url: `https://tile.openstreetmap.org/${zoom}/${column}/${row}.png`,
        x: column * TILE - left,
        y: row * TILE - top,
      });
    }
  }
  return tiles;
}
