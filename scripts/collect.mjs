import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = process.cwd();
const config = JSON.parse(await readFile(resolve(root, 'config/veille.json'), 'utf8'));
const outputPath = resolve(root, 'data/veille.json');
let previous = { events: [], sources: [], weather: null };
try { previous = JSON.parse(await readFile(outputPath, 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const sourceDirectory = resolve(root, 'config/sources');
const files = (await readdir(sourceDirectory)).filter((file) => file.endsWith('.json')).sort();
const sourceConfigs = await Promise.all(files.map(async (file) => JSON.parse(await readFile(resolve(sourceDirectory, file), 'utf8'))));
const now = new Date();
const cutoff = new Date(now.getTime() - config.joursConservation * 86400000);
const timeout = (url) => fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'TetesPlatesVeille/1.0 (tableau de bord statique)' } });

function decodeXml(value = '') {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16))).replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).replace(/&(amp|lt|gt|quot|apos);/g, (_, name) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[name]).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}
function tag(item, name) {
  const match = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return match ? decodeXml(match[1]) : '';
}
function stableId(source, title, url) {
  return `${source}-${Buffer.from(`${title}|${url}`).toString('base64url').slice(0, 28)}`;
}
function getLocation(text, source) {
  const normalized = text.toLocaleLowerCase('fr');
  for (const [city, coordinates] of Object.entries(source.locations || {})) {
    if (normalized.includes(city.toLocaleLowerCase('fr'))) return { city, latitude: coordinates[0], longitude: coordinates[1] };
  }
  if (source.mapFallback === false) return { city: source.defaultCity || null };
  return { city: 'Narbonne', latitude: config.lieu.latitude, longitude: config.lieu.longitude };
}
function relevance(text, source) {
  const normalized = text.toLocaleLowerCase('fr').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
  const matches = (terms) => (terms || []).filter((word) => normalized.includes(word.toLocaleLowerCase('fr').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')));
  const focusMatches = matches(source.focusKeywords);
  const topicMatches = matches(source.keywords || config.motsCles);
  const zones = matches(config.zones || []);
  const companyMention = matches([config.entreprise, 'tetes plates', 'têtes plates']).length > 0;
  const score = Math.min(100, 12 + focusMatches.length * 17 + topicMatches.length * 5 + zones.length * 7 + (companyMention ? 30 : 0));
  return { score, focusMatches, topicMatches };
}
function parseRss(xml, source) {
  return [...xml.matchAll(/<(?:item|entry)\\b[^>]*>([\\s\\S]*?)<\\/(?:item|entry)>/gi)].map(([, item]) => {
    const title = tag(item, 'title');
    const description = tag(item, 'description') || tag(item, 'summary') || tag(item, 'content:encoded');
    const rawLink = tag(item, 'link') || item.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || '';
    const url = decodeXml(rawLink);
    const dateText = tag(item, 'pubDate') || tag(item, 'published') || tag(item, 'updated');
    const date = new Date(dateText);
    const publishedAt = Number.isNaN(date.getTime()) ? now.toISOString() : date.toISOString();
    const text = `${title} ${description}`;
    const location = getLocation(text, source);
    const relevanceResult = relevance(text, source);
    return { id: stableId(source.id, title, url), title, description: description.slice(0, 380), url, date: publishedAt, publishedAt, kind: source.kind || 'event', category: source.category, sourceId: source.id, sourceName: source.name, score: relevanceResult.score, relevanceReasons: [...relevanceResult.focusMatches, ...relevanceResult.topicMatches].slice(0, 5), ...location };
  }).filter((item) => item.title && item.url && new Date(item.date) >= cutoff && item.score >= (source.minScore ?? 0));
}
async function collectRss(source) {
  const response = await timeout(source.url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return parseRss(await response.text(), source);
}

const sourceStatuses = [];
const collected = [];
for (const source of sourceConfigs.filter((item) => item.enabled)) {
  try {
    if (source.type !== 'rss') throw new Error(`Type de source non pris en charge : ${source.type}`);
    const events = await collectRss(source);
    collected.push(...events);
    sourceStatuses.push({ id: source.id, name: source.name, ok: true, checkedAt: now.toISOString(), count: events.length });
    console.log(`${source.name}: ${events.length} éléments pertinents`);
  } catch (error) {
    console.error(`${source.name}: ${error.message}`);
    const retained = previous.events.filter((item) => item.sourceId === source.id && new Date(item.date) >= cutoff);
    collected.push(...retained);
    sourceStatuses.push({ id: source.id, name: source.name, ok: false, error: error.message, checkedAt: now.toISOString(), count: retained.length });
  }
}

let weather = previous.weather;
try {
  const { latitude, longitude } = config.lieu;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Europe%2FParis&forecast_days=7`;
  const response = await timeout(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const result = await response.json();
  weather = { updatedAt: now.toISOString(), days: result.daily.time.map((date, index) => ({ date, code: result.daily.weather_code[index], max: result.daily.temperature_2m_max[index], min: result.daily.temperature_2m_min[index], precipitation: result.daily.precipitation_probability_max[index] })) };
} catch (error) {
  console.error(`Météo Open-Meteo: ${error.message}`);
  sourceStatuses.push({ id: 'meteo-open-meteo', name: 'Météo Open-Meteo', ok: false, error: error.message, checkedAt: now.toISOString(), count: 0 });
}

const unique = new Map();
for (const item of [...collected, ...previous.events.filter((event) => !sourceConfigs.some((source) => source.id === event.sourceId))]) {
  const key = `${item.title.toLocaleLowerCase('fr').replace(/[^\\p{L}\\p{N}]+/gu, ' ').trim()}|${item.city || ''}`;
  if (!unique.has(key) || (item.score || 0) > (unique.get(key).score || 0)) unique.set(key, item);
}
const events = [...unique.values()].filter((item) => new Date(item.date) >= cutoff).sort((a, b) => new Date(b.date) - new Date(a.date));
const result = { updatedAt: now.toISOString(), location: config.lieu, sources: sourceStatuses, events, weather };
await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\\n`);
console.log(`Écrit ${events.length} éléments pertinents dans data/veille.json`);
