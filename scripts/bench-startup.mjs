import { withPreview, medianRow, performanceMetrics } from './with-preview.mjs';

await withPreview(async (browser, url) => {
  const rows = [];
  for (let i = 0; i < 5; i++) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false, latency: 40, downloadThroughput: 2500000, uploadThroughput: 1250000,
    });
    await page.addInitScript(() => {
      new PerformanceObserver(list => window.lastPaint = list.getEntries().at(-1).startTime)
        .observe({ type: 'largest-contentful-paint', buffered: true });
    });
    await page.goto(url);
    await page.waitForSelector('#root button');
    const metrics = () => performanceMetrics(cdp);
    const start = await metrics();
    const data = await page.evaluate(async () => {
      const frames = [];
      const t = performance.now();
      let last = t;
      await new Promise(resolve => requestAnimationFrame(function sample(now) {
        if (now > last) frames.push(now - last);
        last = now;
        if (now < t + 2000) requestAnimationFrame(sample);
        else resolve();
      }));
      const resources = performance.getEntriesByType('resource');
      return {
        js: resources.filter(r => r.name.endsWith('.js')).reduce((s,r) => s + r.encodedBodySize,0),
        fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        lcp: window.lastPaint, frames: frames.length,
        p95: frames.sort((a,b) => a-b)[Math.floor(frames.length * .95)],
      };
    });
    const end = await metrics();
    await cdp.send('HeapProfiler.collectGarbage');
    rows.push({ ...data, taskMs: (end.TaskDuration-start.TaskDuration)*1000,
      heapMB: (await metrics()).JSHeapUsedSize/1e6, nodes: (await metrics()).Nodes });
    await page.close();
  }
  const median = medianRow(rows);
  console.log(JSON.stringify({chrome: browser.version(),rows,median},null,2));
});
