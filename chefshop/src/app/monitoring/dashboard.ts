import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Heading } from '../shared/shared';
import { exportStatus, latestPaint, metrics, samples } from './performance';

@Component({
  selector: 'app-performance-dashboard',
  imports: [Heading, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <a class="secondary" routerLink="/admin">← User administration</a>
    <app-heading
      eyebrow="ADMINISTRATION"
      title="Site performance"
      copy="Live timings from this browser tab. Open the shop or save a change, then return to compare the measurements."
    />
    <p class="small muted">{{ status() }} · Durations in milliseconds</p>
    <div class="stats">
      @for (card of cards(); track card.key) {
        <section class="panel stat">
          <h2>{{ card.label }}</h2>
          <p class="value">{{ card.latest === undefined ? '—' : card.latest + ' ms' }}</p>
          <p>{{ card.description }}</p>
          <p class="small muted">
            {{ card.count }} samples ·
            {{
              card.average === undefined ? 'Awaiting measurement' : 'Mean ' + card.average + ' ms'
            }}
          </p>
        </section>
      }
    </div>
    <div class="table-wrap">
      <table class="responsive-table">
        <caption>
          Recent activity · latest first
        </caption>
        <thead>
          <tr>
            <th>Measurement</th>
            <th>Area</th>
            <th>Outcome</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          @for (r of recent(); track $index) {
            <tr>
              <th scope="row" data-label="Measurement">{{ r.label }}</th>
              <td data-label="Area">{{ r.area }}</td>
              <td data-label="Outcome">{{ r.outcome }}</td>
              <td data-label="Time">{{ r.ms }} ms</td>
            </tr>
          }
        </tbody>
      </table>
    </div>`,
})
export class PerformanceDashboard {
  readonly status = exportStatus;
  readonly cards = computed(() =>
    metrics.map((metric) => {
      const rows = samples().filter((s) => s.key === metric.key);
      const paint = latestPaint();
      if (metric.key === 'fcp' && !rows.length && paint) rows.push(paint);
      return {
        ...metric,
        latest: rows.at(-1)?.ms,
        count: rows.length,
        average: rows.length
          ? Math.round(rows.reduce((sum, r) => sum + r.ms, 0) / rows.length)
          : undefined,
      };
    }),
  );
  readonly recent = computed(() =>
    samples()
      .slice(-24)
      .reverse()
      .map((sample) => ({
        ...sample,
        label: metrics.find((m) => m.key === sample.key)!.label,
      })),
  );
}
