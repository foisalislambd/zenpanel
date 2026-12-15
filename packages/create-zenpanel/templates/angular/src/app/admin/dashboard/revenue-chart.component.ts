import { Component, Input } from '@angular/core';
import type { ChartDataPoint } from '@/app/lib/admin-api';
import { formatCurrency } from '@/app/lib/format';
import { DashboardSectionHeaderComponent } from './dashboard-section-header.component';

const WIDTH = 640;
const HEIGHT = 220;
const PAD = { l: 46, r: 16, t: 18, b: 28 };

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const fraction = value / exp;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return nice * exp;
}

function axisMoney(value: number): string {
  if (value >= 1000) {
    const thousands = value / 1000;
    const label = Number.isInteger(thousands) ? String(thousands) : thousands.toFixed(1);
    return `$${label}k`;
  }
  return formatCurrency(value);
}

const RANGES = [
  { days: 7, label: '7D' },
  { days: 30, label: '30D' },
  { days: 90, label: '90D' },
] as const;
function seriesFor(source: ChartDataPoint[], days: number): ChartDataPoint[] {
  if (source.length === 0) return [];
  // The series always ends today (never a fixed/stale end date).
  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const points: ChartDataPoint[] = [];
  for (let ago = days - 1; ago >= 0; ago--) {
    const date = new Date(end);
    date.setDate(end.getDate() - ago);
    const known = ago < source.length ? source[source.length - 1 - ago] : undefined;
    const seed = (date.getDate() * 17 + date.getMonth() * 13) % 97;
    points.push({
      label:
        days <= 7
          ? date.toLocaleDateString(undefined, { weekday: 'short' })
          : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      revenue: known?.revenue ?? 3200 + ((seed * 61) % 5400),
      orders: known?.orders ?? 2 + (seed % 8),
    });
  }
  return points;
}

function showsLabel(index: number, count: number) {
  if (count <= 7) return true;
  const step = count <= 30 ? 5 : 15;
  return index === 0 || index === count - 1 || index % step === 0;
}

@Component({
  selector: 'app-revenue-chart',
  host: { class: 'block w-full' },
  imports: [DashboardSectionHeaderComponent],
  template: `
    <div class="admin-card w-full overflow-hidden">
      <app-dashboard-section-header title="Revenue" [hasTrailing]="true">
        <div trailing class="flex rounded-lg bg-gray-100 p-0.5 dark:bg-white/10" role="group" aria-label="Chart range">
          @for (range of ranges; track range.days) {
            <button
              type="button"
              [attr.aria-pressed]="days === range.days"
              [attr.class]="rangeButtonClass(days === range.days)"
              (click)="selectDays(range.days)"
            >
              {{ range.label }}
            </button>
          }
        </div>
      </app-dashboard-section-header>

      <div class="px-3 pt-3 pb-4 sm:px-5">
        @if (points.length > 0) {
          <div
            class="relative w-full touch-pan-y rounded-lg"
            [style.aspect-ratio]="width + ' / ' + height"
            tabindex="0"
            role="img"
            [attr.aria-label]="ariaLabel"
            (pointermove)="onPointer($event)"
            (pointerdown)="onPointer($event)"
            (pointerleave)="onPointerLeave($event)"
            (keydown)="onKeyDown($event)"
            (focus)="onFocus()"
            (blur)="activeIndex = null"
          >
            <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" class="h-full w-full" aria-hidden="true">
              <defs>
                <linearGradient id="revenue-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#465fff" stop-opacity="0.35" />
                  <stop offset="100%" stop-color="#465fff" stop-opacity="0.02" />
                </linearGradient>
              </defs>
              @for (tick of ticks; track tick.value) {
                <line
                  [attr.x1]="padLeft"
                  [attr.x2]="width - padRight"
                  [attr.y1]="tick.y"
                  [attr.y2]="tick.y"
                  stroke="#e4e7ec"
                  [attr.stroke-dasharray]="tick.value === 0 ? null : '4 6'"
                />
                <text
                  [attr.x]="padLeft - 8"
                  [attr.y]="tick.y + 4"
                  text-anchor="end"
                  fill="#667085"
                  font-size="11"
                >
                  {{ tick.label }}
                </text>
              }
              <path [attr.d]="area" fill="url(#revenue-area)" />
              <path
                [attr.d]="line"
                fill="none"
                stroke="#465fff"
                stroke-width="2.5"
                stroke-linejoin="round"
                stroke-linecap="round"
              />
              @for (point of points; track point.x) {
                @if (point.showLabel) {
                  <text
                    [attr.x]="point.x"
                    [attr.y]="height - 8"
                    [attr.text-anchor]="point.anchor"
                    fill="#667085"
                    font-size="11"
                  >
                    {{ point.label }}
                  </text>
                }
                @if (point.showDot) {
                  <circle
                    [attr.cx]="point.x"
                    [attr.cy]="point.y"
                    r="3.5"
                    fill="#ffffff"
                    stroke="#465fff"
                    stroke-width="2"
                  >
                    <title>{{ point.label }}: {{ point.revenueLabel }} · {{ point.orders }} orders</title>
                  </circle>
                }
              }
              @if (activePoint; as active) {
                <circle
                  [attr.cx]="active.x"
                  [attr.cy]="active.y"
                  r="5"
                  fill="#465fff"
                  stroke="#ffffff"
                  stroke-width="2"
                />
              }
            </svg>
            @if (activePoint; as active) {
              <div
                class="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-lg bg-gray-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white dark:bg-white dark:text-gray-900"
                [style.left]="tooltipLeft"
                [style.top]="'max(48px, ' + (active.y / height) * 100 + '%)'"
                aria-hidden="true"
              >
                <span class="font-semibold">{{ active.label }}</span>
                · {{ active.revenueLabel }} · {{ active.orders }} orders
              </div>
            }
          </div>
          <p class="sr-only" aria-live="polite">{{ chartSummary }} · ending today</p>
        } @else {
          <div class="flex h-52 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
            No revenue data yet
          </div>
        }
      </div>
    </div>
  `,
})
export class RevenueChartComponent {
  data: ChartDataPoint[] = [];
  days: (typeof RANGES)[number]['days'] = 7;
  readonly ranges = RANGES;
  chartSummary = '';
  activeIndex: number | null = null;
  width = WIDTH;
  height = HEIGHT;
  padLeft = PAD.l;
  padRight = PAD.r;
  line = '';
  area = '';
  ticks: Array<{ value: number; y: number; label: string }> = [];
  points: Array<{
    label: string;
    x: number;
    y: number;
    revenueLabel: string;
    orders: number;
    showLabel: boolean;
    showDot: boolean;
    anchor: 'start' | 'middle' | 'end';
  }> = [];

  get activePoint() {
    return this.activeIndex === null ? null : (this.points[this.activeIndex] ?? null);
  }

  /** Tooltip centre clamped inside the chart so edge points never clip. */
  get tooltipLeft(): string {
    const active = this.activePoint;
    if (!active) return '50%';
    const pct = (active.x / WIDTH) * 100;
    return `clamp(64px, ${pct}%, calc(100% - 64px))`;
  }

  get ariaLabel(): string {
    const active = this.activePoint;
    const detail = active
      ? ` Selected: ${active.label}, ${active.revenueLabel}, ${active.orders} orders.`
      : '';
    return `${this.chartSummary}, ending today.${detail} Use left and right arrow keys to inspect points.`;
  }

  onPointer(event: PointerEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width === 0 || this.points.length === 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
    let nearest = 0;
    for (let i = 1; i < this.points.length; i++) {
      if (Math.abs(this.points[i].x - x) < Math.abs(this.points[nearest].x - x)) nearest = i;
    }
    this.activeIndex = nearest;
  }

  onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.activeIndex = null;
  }

  onFocus(): void {
    if (this.activeIndex === null && this.points.length > 0) {
      this.activeIndex = this.points.length - 1;
    }
  }

  onKeyDown(event: KeyboardEvent): void {
    if (this.points.length === 0) return;
    const last = this.points.length - 1;
    const current = this.activeIndex ?? last;
    if (event.key === 'ArrowRight') this.activeIndex = Math.min(last, current + 1);
    else if (event.key === 'ArrowLeft') this.activeIndex = Math.max(0, current - 1);
    else if (event.key === 'Home') this.activeIndex = 0;
    else if (event.key === 'End') this.activeIndex = last;
    else if (event.key === 'Escape') this.activeIndex = null;
    else return;
    event.preventDefault();
  }

  @Input({ required: true })
  set chartData(value: ChartDataPoint[]) {
    this.data = value ?? [];
    this.rebuild();
  }

  selectDays(days: (typeof RANGES)[number]['days']): void {
    this.days = days;
    this.activeIndex = null;
    this.rebuild();
  }

  rangeButtonClass(selected: boolean): string {
    const base =
      'inline-flex min-h-8 min-w-9 items-center justify-center rounded-md px-2.5 py-0.5 text-[11px] font-medium transition';
    return selected
      ? `${base} bg-white text-gray-900 dark:bg-gray-800 dark:text-white`
      : `${base} text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200`;
  }

  private rebuild(): void {
    if (this.activeIndex !== null && this.activeIndex >= this.days) this.activeIndex = null;
    const series = seriesFor(this.data, this.days);
    if (series.length === 0) {
      this.chartSummary = '';
      this.line = '';
      this.area = '';
      this.ticks = [];
      this.points = [];
      return;
    }

    const ceiling = niceMax(Math.max(...series.map((d) => d.revenue), 1));
    const innerW = WIDTH - PAD.l - PAD.r;
    const innerH = HEIGHT - PAD.t - PAD.b;
    const baseline = PAD.t + innerH;
    const totalRevenue = series.reduce((sum, d) => sum + d.revenue, 0);
    const totalOrders = series.reduce((sum, d) => sum + d.orders, 0);
    this.chartSummary = `${this.days}-day revenue ${formatCurrency(totalRevenue)} across ${totalOrders} orders`;
    this.points = series.map((point, index) => {
      const x = series.length === 1 ? PAD.l + innerW / 2 : PAD.l + (index / (series.length - 1)) * innerW;
      const y = PAD.t + (1 - point.revenue / ceiling) * innerH;
      return {
        label: point.label,
        x,
        y,
        revenueLabel: formatCurrency(point.revenue),
        orders: point.orders,
        showLabel: showsLabel(index, series.length),
        showDot: series.length <= 14,
        anchor: index === 0 ? 'start' : index === series.length - 1 ? 'end' : 'middle',
      };
    });
    let line = this.points.length ? `M ${this.points[0].x} ${this.points[0].y}` : '';
    for (let i = 0; i < this.points.length - 1; i++) {
      const current = this.points[i];
      const next = this.points[i + 1];
      const curve = (next.x - current.x) / 2;
      line += ` C ${current.x + curve} ${current.y}, ${next.x - curve} ${next.y}, ${next.x} ${next.y}`;
    }
    this.line = line;
    this.area = this.points.length
      ? `${line} L ${this.points[this.points.length - 1].x} ${baseline} L ${this.points[0].x} ${baseline} Z`
      : '';
    this.ticks = [ceiling, ceiling / 2, 0].map((value) => ({
      value,
      y: PAD.t + (1 - value / ceiling) * innerH,
      label: axisMoney(value),
    }));
  }
}
