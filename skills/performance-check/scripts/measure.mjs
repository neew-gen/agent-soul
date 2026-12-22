#!/usr/bin/env node
/**
 * Measures a page or an endpoint several times and prints medians.
 *
 *   page <url> [--runs 5] [--desktop]                cold load; needs Playwright in the current project
 *   api <url> [--requests 200] [--parallel 10]       GET, localhost only: it is a load. Redirects are errors, they may lead away
 *
 * The page is loaded as a mid-range phone on a slow network, close to the Lighthouse mobile profile.
 */
import { createRequire } from 'node:module';
import { join } from 'node:path';

const LOCAL_HOST = /^(?:localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/;
const PHONE = { cpu: 4, latencyMs: 150, bytesPerSecond: (1.6 * 1024 * 1024) / 8, viewport: { width: 390, height: 844 } };
const DESKTOP = { cpu: 1, latencyMs: 40, bytesPerSecond: (10 * 1024 * 1024) / 8, viewport: { width: 1440, height: 900 } };
/** LCP and layout shifts may come after the load event. */
const SETTLE_MS = 2000;
const LONG_TASK_MS = 50;
const LARGEST_FILES = 6;
const LIMITS = { LCP: [2500, 4000], CLS: [0.1, 0.25], TBT: [200, 600] };

const stop = (message) => {
  console.error(`NOT MEASURED: ${message}`);
  process.exit(2);
};
const at = (values, part) => values.toSorted((a, b) => a - b)[Math.min(values.length - 1, Math.floor(values.length * part))];
const grade = (name, value) => (value <= LIMITS[name][0] ? 'good' : value <= LIMITS[name][1] ? 'needs work' : 'poor');
const toKb = (bytes) => `${Math.round(bytes / 1024)} KB`;

const loadChromium = () => {
  const require = createRequire(join(process.cwd(), 'package.json'));
  for (const name of ['@playwright/test', 'playwright', 'playwright-core']) {
    try {
      return require(name).chromium;
    } catch {
      // The next package may be the installed one.
    }
  }
  return stop('no Playwright in this project');
};

const loadOnce = async (browser, url, profile) => {
  const context = await browser.newContext({ viewport: profile.viewport });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  const files = new Map();
  await session.send('Network.enable');
  await session.send('Network.setCacheDisabled', { cacheDisabled: true });
  await session.send('Network.emulateNetworkConditions', { offline: false, latency: profile.latencyMs, downloadThroughput: profile.bytesPerSecond, uploadThroughput: profile.bytesPerSecond });
  await session.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  session.on('Network.responseReceived', ({ requestId, response, type }) => files.set(requestId, { url: response.url, type, size: 0 }));
  session.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
    if (files.has(requestId)) files.get(requestId).size = encodedDataLength;
  });
  const broken = new Set();
  session.on('Network.responseReceived', ({ response }) => response.status >= 400 && broken.add(`${response.status} ${response.url}`));
  session.on('Network.loadingFailed', ({ requestId, errorText, canceled }) => !canceled && broken.add(`${errorText} ${files.get(requestId)?.url ?? 'a file'}`));
  await page.addInitScript(() => {
    window.__vitals = { lcp: 0, element: '', cls: 0, tasks: [] };
    new PerformanceObserver((list) => {
      const last = list.getEntries().at(-1);
      window.__vitals.lcp = last.startTime;
      window.__vitals.element = last.element ? `<${last.element.tagName.toLowerCase()}> ${(last.element.currentSrc || last.element.textContent || '').trim().slice(0, 60)}` : '';
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    // CLS is the worst window of shifts: up to 5 s long, with pauses under 1 s.
    let sum = 0;
    let first = 0;
    let previous = 0;
    new PerformanceObserver((list) => {
      for (const { startTime, value, hadRecentInput } of list.getEntries()) {
        if (hadRecentInput) continue;
        if (startTime - previous > 1000 || startTime - first > 5000) [sum, first] = [0, startTime];
        sum += value;
        previous = startTime;
        window.__vitals.cls = Math.max(window.__vitals.cls, sum);
      }
    }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((list) => window.__vitals.tasks.push(...list.getEntries().map(({ duration }) => duration))).observe({ type: 'longtask', buffered: true });
  });
  const response = await page.goto(url, { waitUntil: 'load', timeout: 60_000 });
  if (!response?.ok()) stop(`${url} answered ${response?.status()}`);
  await page.waitForTimeout(SETTLE_MS);
  const vitals = await page.evaluate(() => ({ ...window.__vitals, ttfb: performance.getEntriesByType('navigation')[0].responseStart }));
  await context.close();
  return { ...vitals, tbt: vitals.tasks.reduce((sum, duration) => sum + duration - LONG_TASK_MS, 0), files: [...files.values()], broken: [...broken] };
};

const measurePage = async (url, runs, isDesktop) => {
  const browser = await loadChromium().launch();
  const results = [];
  try {
    for (let run = 0; run < runs; run += 1) results.push(await loadOnce(browser, url, isDesktop ? DESKTOP : PHONE));
  } finally {
    await browser.close();
  }
  const describe = (key) => {
    const values = results.map((result) => result[key]);
    return { median: at(values, 0.5), range: `${Math.round(Math.min(...values))}–${Math.round(Math.max(...values))}` };
  };
  const [lcp, tbt, ttfb] = ['lcp', 'tbt', 'ttfb'].map(describe);
  const cls = at(results.map((result) => result.cls), 0.5);
  const { files, element } = results.at(-1);
  const broken = [...new Set(results.flatMap((result) => result.broken))];
  const isLcpSeen = results.every((result) => result.lcp > 0);
  if (broken.length) console.log(`BROKEN PAGE, the numbers below prove nothing: ${broken.length} files did not load in some run\n${broken.slice(0, LARGEST_FILES).map((line) => `  ${line.slice(0, 140)}`).join('\n')}`);
  console.log(`${url}  ${isDesktop ? 'desktop' : 'phone, slow network'}, ${runs} runs, medians`);
  console.log(isLcpSeen ? `LCP   ${Math.round(lcp.median)} ms (${lcp.range})  ${grade('LCP', lcp.median)}  ${element}` : `LCP   NOT SEEN within ${SETTLE_MS / 1000} s after load in some run: the content comes too late or the page is empty`);
  console.log(`TBT   ${Math.round(tbt.median)} ms (${tbt.range})  ${grade('TBT', tbt.median)}`);
  console.log(`CLS   ${cls.toFixed(3)}  ${grade('CLS', cls)}`);
  console.log(`TTFB  ${Math.round(ttfb.median)} ms (${ttfb.range})`);
  const byType = Map.groupBy(files, ({ type }) => type);
  const sizes = [...byType].map(([type, list]) => ({ type, count: list.length, size: list.reduce((sum, file) => sum + file.size, 0) }));
  console.log(`Weight ${toKb(sizes.reduce((sum, { size }) => sum + size, 0))}, ${files.length} requests: ${sizes.toSorted((a, b) => b.size - a.size).map(({ type, count, size }) => `${type} ${toKb(size)} (${count})`).join(', ')}`);
  for (const file of files.toSorted((a, b) => b.size - a.size).slice(0, LARGEST_FILES)) console.log(`  ${toKb(file.size).padStart(8)}  ${file.url.slice(0, 120)}`);
};

const measureApi = async (url, requests, parallel) => {
  if (!LOCAL_HOST.test(new URL(url).hostname)) stop('load goes only to localhost');
  const times = [];
  const failures = {};
  let left = requests;
  const started = performance.now();
  const work = async () => {
    while (left > 0) {
      left -= 1;
      const start = performance.now();
      try {
        const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30_000) });
        await response.arrayBuffer();
        if (response.ok) times.push(performance.now() - start);
        else failures[response.status] = (failures[response.status] ?? 0) + 1;
      } catch (error) {
        failures[error.name] = (failures[error.name] ?? 0) + 1;
      }
    }
  };
  await Promise.all(Array.from({ length: parallel }, work));
  const failed = Object.entries(failures).map(([reason, count]) => `${reason} ×${count}`).join(', ');
  if (!times.length) stop(`every request failed: ${failed}`);
  console.log(`${url}  ${requests} requests, ${parallel} in parallel`);
  console.log(`p50 ${at(times, 0.5).toFixed(1)} ms, p95 ${at(times, 0.95).toFixed(1)} ms, max ${Math.max(...times).toFixed(1)} ms, ${Math.round((requests / (performance.now() - started)) * 1000)} per second`);
  console.log(`Errors: ${failed || 'none'}`);
};

const [command, url, ...args] = process.argv.slice(2);
const numberOf = (name, fallback) => {
  if (!args.includes(name)) return fallback;
  const value = Number(args[args.indexOf(name) + 1]);
  return Number.isInteger(value) && value > 0 ? value : stop(`${name} needs a positive number`);
};
if (!['page', 'api'].includes(command) || !URL.canParse(url ?? '')) stop('usage: page <url> [--runs 5] [--desktop] | api <url> [--requests 200] [--parallel 10]');
try {
  if (command === 'page') await measurePage(url, numberOf('--runs', 5), args.includes('--desktop'));
  else await measureApi(url, numberOf('--requests', 200), numberOf('--parallel', 10));
} catch (error) {
  stop(error.message.split('\n')[0]);
}
