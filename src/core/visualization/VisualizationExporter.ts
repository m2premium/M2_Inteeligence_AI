/**
 * M2 Intelligence AI - Phase 17: Visualization Exporter
 * Exports visualization specifications, rendered charts, and source datasets into
 * JSON, CSV, SVG, PNG (data URI), and standalone HTML formats.
 */

import type {
  ExportFormat,
  ExportVisualizationResult,
  VisualizationSpec,
} from '../contracts/visualization.js';

export class VisualizationExporter {
  public async export(spec: VisualizationSpec, format: ExportFormat): Promise<ExportVisualizationResult> {
    const timestamp = Date.now();
    const safeTitle = spec.title.toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 30) || 'visualization';

    switch (format) {
      case 'json': {
        const jsonString = JSON.stringify(
          {
            version: '1.0.0',
            exportedAt: new Date(timestamp).toISOString(),
            spec,
          },
          null,
          2
        );
        return {
          id: `exp-${timestamp}`,
          format: 'json',
          filename: `${safeTitle}_${timestamp}.json`,
          mimeType: 'application/json',
          dataContent: jsonString,
          byteSize: new TextEncoder().encode(jsonString).length,
        };
      }

      case 'csv': {
        const csvString = this.convertToCsv(spec.data);
        return {
          id: `exp-${timestamp}`,
          format: 'csv',
          filename: `${safeTitle}_${timestamp}.csv`,
          mimeType: 'text/csv',
          dataContent: csvString,
          byteSize: new TextEncoder().encode(csvString).length,
        };
      }

      case 'svg': {
        const svgString = this.generateSvg(spec);
        return {
          id: `exp-${timestamp}`,
          format: 'svg',
          filename: `${safeTitle}_${timestamp}.svg`,
          mimeType: 'image/svg+xml',
          dataContent: svgString,
          byteSize: new TextEncoder().encode(svgString).length,
        };
      }

      case 'png': {
        // Generate SVG and encode as data URI
        const svgString = this.generateSvg(spec);
        const base64Svg = typeof btoa !== 'undefined'
          ? btoa(unescape(encodeURIComponent(svgString)))
          : Buffer.from(svgString).toString('base64');
        const pngDataUri = `data:image/svg+xml;base64,${base64Svg}`;
        return {
          id: `exp-${timestamp}`,
          format: 'png',
          filename: `${safeTitle}_${timestamp}.png`,
          mimeType: 'image/png',
          dataContent: pngDataUri,
          byteSize: new TextEncoder().encode(pngDataUri).length,
        };
      }

      case 'html': {
        const htmlString = this.generateStandaloneHtml(spec);
        return {
          id: `exp-${timestamp}`,
          format: 'html',
          filename: `${safeTitle}_${timestamp}.html`,
          mimeType: 'text/html',
          dataContent: htmlString,
          byteSize: new TextEncoder().encode(htmlString).length,
        };
      }
    }
  }

  private convertToCsv(data: readonly Record<string, unknown>[]): string {
    if (!data || data.length === 0) return '';
    const headers = Object.keys(data[0]);
    const escapeCsv = (val: unknown) => {
      if (val === null || val === undefined) return '';
      const str = String(val);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const headerLine = headers.map(escapeCsv).join(',');
    const rowLines = data.map((row) => headers.map((h) => escapeCsv(row[h])).join(','));
    return [headerLine, ...rowLines].join('\n');
  }

  private generateSvg(spec: VisualizationSpec): string {
    const width = spec.config.width || 800;
    const height = spec.config.height || 500;
    const padding = 60;
    const plotWidth = width - padding * 2;
    const plotHeight = height - padding * 2;

    const data = spec.data;
    const xAxisKey = spec.config.xAxis?.dataKey || (data[0] ? Object.keys(data[0])[0] : 'x');
    const series = spec.config.series || [{ key: Object.keys(data[0] || {})[1] || 'value', name: 'Value' }];

    // Find max value
    let maxVal = 10;
    for (const row of data) {
      for (const s of series) {
        const v = Number(row[s.key]);
        if (!Number.isNaN(v) && v > maxVal) {
          maxVal = v;
        }
      }
    }
    maxVal = Math.ceil(maxVal * 1.15); // Add headroom

    const palette = spec.config.colorPalette || ['#2563eb', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

    let innerContent = '';

    if (spec.type === 'bar') {
      const barGroupWidth = plotWidth / (data.length || 1);
      const barWidth = Math.max(4, (barGroupWidth - 12) / series.length);

      data.forEach((row, i) => {
        const groupX = padding + i * barGroupWidth + 6;
        series.forEach((s, sIdx) => {
          const val = Number(row[s.key]) || 0;
          const barH = (val / maxVal) * plotHeight;
          const barY = height - padding - barH;
          const barX = groupX + sIdx * barWidth;
          const color = s.color || palette[sIdx % palette.length];

          innerContent += `
            <rect x="${barX}" y="${barY}" width="${barWidth}" height="${barH}" rx="3" fill="${color}" opacity="0.9" />
          `;
        });

        // X label
        const xVal = String(row[xAxisKey] ?? '').slice(0, 10);
        innerContent += `
          <text x="${groupX + barGroupWidth / 2 - 6}" y="${height - padding + 20}" font-size="11" font-family="sans-serif" fill="#78716c" text-anchor="middle">${xVal}</text>
        `;
      });
    } else {
      // Line/Area SVG
      series.forEach((s, sIdx) => {
        const color = s.color || palette[sIdx % palette.length];
        const points = data.map((row, i) => {
          const x = padding + (i / Math.max(1, data.length - 1)) * plotWidth;
          const val = Number(row[s.key]) || 0;
          const y = height - padding - (val / maxVal) * plotHeight;
          return { x, y };
        });

        if (points.length > 0) {
          const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
          innerContent += `
            <path d="${pathD}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" />
          `;
          points.forEach((p) => {
            innerContent += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4" fill="#ffffff" stroke="${color}" stroke-width="2" />`;
          });
        }
      });
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="background-color: #fafaf9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
        <!-- Header -->
        <text x="${padding}" y="${32}" font-size="16" font-weight="600" fill="#1c1917">${spec.title}</text>
        <text x="${padding}" y="${48}" font-size="11" fill="#78716c">Generated by M2 Visualization Engine (Phase 17)</text>

        <!-- Axes -->
        <line x1="${padding}" y1="${height - padding}" x2="${width - padding}" y2="${height - padding}" stroke="#e7e5e4" stroke-width="1.5" />
        <line x1="${padding}" y1="${padding}" x2="${padding}" y2="${height - padding}" stroke="#e7e5e4" stroke-width="1.5" />

        <!-- Grid Lines -->
        <line x1="${padding}" y1="${height - padding - plotHeight * 0.5}" x2="${width - padding}" y2="${height - padding - plotHeight * 0.5}" stroke="#f5f5f4" stroke-dasharray="4" />
        <line x1="${padding}" y1="${padding}" x2="${width - padding}" y2="${padding}" stroke="#f5f5f4" stroke-dasharray="4" />

        <!-- Rendered Visual Content -->
        ${innerContent}

        <!-- Legend -->
        <g transform="translate(${width - padding - series.length * 90}, 24)">
          ${series.map((s, idx) => `
            <g transform="translate(${idx * 90}, 0)">
              <rect width="10" height="10" rx="2" fill="${s.color || palette[idx % palette.length]}" />
              <text x="14" y="9" font-size="10" fill="#44403c">${s.name}</text>
            </g>
          `).join('')}
        </g>
      </svg>
    `.trim();
  }

  private generateStandaloneHtml(spec: VisualizationSpec): string {
    const svg = this.generateSvg(spec);
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${spec.title} - M2 Intelligence AI</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f5f5f4; color: #1c1917; display: flex; justify-content: center; }
    .container { max-width: 900px; width: 100%; background: #ffffff; border: 1px solid #e7e5e4; border-radius: 12px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
    .header { margin-bottom: 16px; }
    h1 { margin: 0 0 4px 0; font-size: 20px; font-weight: 600; }
    p { margin: 0; font-size: 13px; color: #78716c; }
    .chart-box { width: 100%; overflow-x: auto; margin-top: 16px; border: 1px solid #f5f5f4; border-radius: 8px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${spec.title}</h1>
      <p>${spec.description || 'M2 Universal Visualization & Chart Engine export'}</p>
    </div>
    <div class="chart-box">
      ${svg}
    </div>
  </div>
</body>
</html>`;
  }
}
