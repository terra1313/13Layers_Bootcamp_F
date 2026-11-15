import { Component, computed, inject, input } from '@angular/core';

import { FormatService } from '../core/format.service';
import { I18nService } from '../core/i18n.service';

export interface ChartSeries {
  name: string;
  values: number[];
  kind: 'line' | 'bar';
}

interface Bar {
  x: number;
  y: number;
  width: number;
  height: number;
  value: number;
  name: string;
}

interface LinePoint {
  x: number;
  y: number;
  value: number;
  name: string;
}

interface LinePath {
  name: string;
  path: string;
  area: string;
  points: LinePoint[];
}

const WIDTH = 720;
const HEIGHT = 250;
const PAD = { top: 16, right: 14, bottom: 30, left: 52 };

/** Courbe et histogramme combinés, dessinés en SVG pour éviter toute librairie. */
@Component({
  selector: 'app-trend-chart',
  standalone: true,
  template: `
    <svg class="chart" [attr.viewBox]="'0 0 ' + width + ' ' + height" role="img">
      @for (tick of ticks(); track tick.value) {
        <line
          class="grid-line"
          [attr.x1]="pad.left"
          [attr.x2]="width - pad.right"
          [attr.y1]="tick.y"
          [attr.y2]="tick.y"
        />
        <text class="label" [attr.x]="pad.left - 8" [attr.y]="tick.y + 3" text-anchor="end">
          {{ tick.label }}
        </text>
      }

      @for (label of xLabels(); track label.index) {
        <text
          class="label"
          [attr.x]="label.x"
          [attr.y]="height - 10"
          text-anchor="middle"
        >
          {{ label.text }}
        </text>
      }

      @for (bar of bars(); track bar.name + bar.x) {
        <rect
          class="bar"
          [class.alt]="bar.name === altName()"
          [attr.x]="bar.x"
          [attr.y]="bar.y"
          [attr.width]="bar.width"
          [attr.height]="bar.height"
          rx="3"
        >
          <title>{{ bar.name }} : {{ bar.value }}</title>
        </rect>
      }

      @for (line of lines(); track line.name) {
        @if (line.area) {
          <path class="series-area" [attr.d]="line.area" />
        }
        <path class="series" [attr.d]="line.path" />
        @for (point of line.points; track point.x) {
          <circle class="dot" [attr.cx]="point.x" [attr.cy]="point.y" r="3">
            <title>{{ line.name }} : {{ point.value }}</title>
          </circle>
        }
      }
    </svg>

    <div class="legend">
      @for (entry of series(); track entry.name) {
        <span><i [class.alt]="entry.name === altName()"></i>{{ entry.name }}</span>
      }
    </div>
  `,
})
export class TrendChartComponent {
  private readonly i18n = inject(I18nService);
  private readonly format = inject(FormatService);

  readonly labels = input.required<string[]>();
  readonly series = input.required<ChartSeries[]>();
  readonly formatAsMoney = input(false);

  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  protected readonly pad = PAD;

  private readonly maxValue = computed(() => {
    const values = this.series().flatMap((entry) => entry.values);
    return Math.max(1, ...values.map((value) => (Number.isFinite(value) ? value : 0)));
  });

  protected readonly ticks = computed(() => {
    const max = this.maxValue();
    const usable = HEIGHT - PAD.top - PAD.bottom;
    return [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: ratio,
      y: PAD.top + usable * (1 - ratio),
      label: this.shortNumber(max * ratio),
    }));
  });

  protected readonly altName = computed(() => this.series()[1]?.name ?? '');

  protected readonly xLabels = computed(() => {
    const labels = this.labels();
    if (labels.length === 0) {
      return [];
    }
    const step = Math.max(1, Math.ceil(labels.length / 8));
    const usable = WIDTH - PAD.left - PAD.right;
    const slot = usable / labels.length;
    return labels
      .map((text, index) => ({
        index,
        text,
        x: PAD.left + slot * (index + 0.5),
      }))
      .filter((entry) => entry.index % step === 0 || entry.index === labels.length - 1);
  });

  protected readonly bars = computed<Bar[]>(() => {
    const barSeries = this.series().filter((entry) => entry.kind === 'bar');
    const count = this.labels().length;
    if (count === 0 || barSeries.length === 0) {
      return [];
    }
    const usableWidth = WIDTH - PAD.left - PAD.right;
    const usableHeight = HEIGHT - PAD.top - PAD.bottom;
    const slot = usableWidth / count;
    const groupWidth = slot * 0.62;
    const barWidth = groupWidth / barSeries.length;
    const max = this.maxValue();
    const result: Bar[] = [];

    barSeries.forEach((entry, seriesIndex) => {
      entry.values.forEach((value, index) => {
        const ratio = Math.max(0, Math.min(1, value / max));
        const height = Math.max(0, ratio * usableHeight);
        result.push({
          x: PAD.left + slot * index + (slot - groupWidth) / 2 + barWidth * seriesIndex,
          y: PAD.top + usableHeight - height,
          width: Math.max(2, barWidth - 2),
          height,
          value,
          name: entry.name,
        });
      });
    });
    return result;
  });

  protected readonly lines = computed<LinePath[]>(() => {
    const lineSeries = this.series().filter((entry) => entry.kind === 'line');
    const count = this.labels().length;
    if (count === 0 || lineSeries.length === 0) {
      return [];
    }
    const usableWidth = WIDTH - PAD.left - PAD.right;
    const usableHeight = HEIGHT - PAD.top - PAD.bottom;
    const slot = usableWidth / count;
    const max = this.maxValue();

    return lineSeries.map((entry) => {
      const points: LinePoint[] = entry.values.map((value, index) => {
        const ratio = Math.max(0, Math.min(1, value / max));
        return {
          x: PAD.left + slot * (index + 0.5),
          y: PAD.top + usableHeight - ratio * usableHeight,
          value,
          name: entry.name,
        };
      });
      const path = points
        .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
        .join(' ');
      const area =
        points.length > 1
          ? `${path} L${points[points.length - 1].x.toFixed(1)} ${PAD.top + usableHeight} L${points[0].x.toFixed(1)} ${PAD.top + usableHeight} Z`
          : '';
      return { name: entry.name, path, area, points };
    });
  });

  private shortNumber(value: number): string {
    if (this.formatAsMoney()) {
      if (value >= 1_000_000) {
        return `${(value / 1_000_000).toFixed(1)} M`;
      }
      if (value >= 1_000) {
        return `${Math.round(value / 1_000)} k`;
      }
      return this.format.amount(value);
    }
    return this.i18n.lang() === 'fr'
      ? new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(value)
      : new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value);
  }
}

export interface DonutSlice {
  label: string;
  value: number;
  tone: string;
}

@Component({
  selector: 'app-donut-chart',
  standalone: true,
  template: `
    <div class="donut-wrap">
      <svg viewBox="0 0 170 170" class="donut" role="img">
        <circle cx="85" cy="85" r="64" fill="none" stroke="var(--surface-2)" stroke-width="20" />
        @for (slice of slices(); track slice.label) {
          <circle
            cx="85"
            cy="85"
            r="64"
            fill="none"
            [attr.stroke]="color(slice.tone)"
            stroke-width="20"
            [attr.stroke-dasharray]="slice.dash"
            [attr.stroke-dashoffset]="slice.offset"
            transform="rotate(-90 85 85)"
            stroke-linecap="butt"
          >
            <title>{{ slice.label }} : {{ slice.value }}</title>
          </circle>
        }
        <text x="85" y="80" text-anchor="middle" class="donut-total">{{ total() }}</text>
        <text x="85" y="98" text-anchor="middle" class="donut-caption">{{ caption() }}</text>
      </svg>

      <ul class="donut-legend">
        @for (entry of data(); track entry.label) {
          <li>
            <i [style.background]="color(entry.tone)"></i>
            <span>{{ entry.label }}</span>
            <strong>{{ entry.value }}</strong>
          </li>
        }
      </ul>
    </div>
  `,
  styles: [
    `
      .donut-wrap {
        display: flex;
        align-items: center;
        gap: 1.2rem;
        flex-wrap: wrap;
      }
      .donut {
        width: 170px;
        height: 170px;
        flex: none;
      }
      .donut-total {
        fill: var(--text);
        font-size: 24px;
        font-weight: 700;
        font-family: var(--font);
      }
      .donut-caption {
        fill: var(--muted);
        font-size: 10px;
        font-family: var(--font);
        text-transform: uppercase;
        letter-spacing: 0.08em;
      }
      .donut-legend {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 0.4rem;
        margin: 0;
        padding: 0;
        list-style: none;
        min-width: 130px;
      }
      .donut-legend li {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-size: 0.8rem;
        color: var(--text-2);
      }
      .donut-legend i {
        width: 9px;
        height: 9px;
        border-radius: 3px;
        flex: none;
      }
      .donut-legend span {
        flex: 1;
      }
      .donut-legend strong {
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class DonutChartComponent {
  readonly data = input.required<DonutSlice[]>();
  readonly caption = input('');

  private readonly circumference = 2 * Math.PI * 64;

  protected readonly total = computed(() =>
    this.data().reduce((sum, entry) => sum + (Number.isFinite(entry.value) ? entry.value : 0), 0),
  );

  protected readonly slices = computed(() => {
    const total = this.total() || 1;
    let offset = 0;
    return this.data()
      .filter((entry) => entry.value > 0)
      .map((entry) => {
        const length = (entry.value / total) * this.circumference;
        const slice = {
          label: entry.label,
          value: entry.value,
          tone: entry.tone,
          dash: `${length} ${this.circumference - length}`,
          offset: -offset,
        };
        offset += length;
        return slice;
      });
  });

  protected color(tone: string): string {
    return `var(--${tone})`;
  }
}
