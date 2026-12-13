import { chromium } from 'playwright-core';
import { preview } from 'vite';

export async function withPreview(run) {
  const server = await preview({
    build: { outDir: process.argv[2] || 'dist' },
    preview: { host: '127.0.0.1', port: 0, open: false },
  });
  try {
    const browser = await chromium.launch({
      executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    });
    try {
      await run(browser, server.resolvedUrls.local[0]);
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
}

export async function performanceMetrics(cdp) {
  const { metrics } = await cdp.send('Performance.getMetrics');
  return Object.fromEntries(metrics.map(m => [m.name, m.value]));
}

export function medianRow(rows, keys = Object.keys(rows[0])) {
  return Object.fromEntries(keys.map(key => {
    const samples = rows.map(row => row[key]).sort((a, b) => a - b);
    return [key, samples[Math.floor(samples.length / 2)]];
  }));
}
