const DATA_URL = './data/veille.json';
const STATUSES = { todo: 'À traiter', follow: 'Suivi', ignored: 'Ignoré' };
const STATUS_KEY = 'tetes-plates-veille-statuses';
const THEME_KEY = 'tetes-plates-veille-theme';
const $ = (selector) => document.querySelector(selector);
let data = { events: [], sources: [], weather: null };
let map;
let markers;

function readStatuses() {
  try { return JSON.parse(localStorage.getItem(STATUS_KEY) || '{}'); }
  catch { return {}; }
}
function escapeText(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function dateParts(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { day: '–', month: '' };
  return { day: new Intl.DateTimeFormat('fr-FR', { day: '2-digit' }).format(date), month: new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(date).replace('.', '') };
}
function displayDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date non précisée' : new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(date);
}
function renderHighlights() {
  const items = [...data.events].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 5);
  $('#highlight-count').textContent = `${items.length} info${items.length > 1 ? 's' : ''}`;
  $('#highlights').innerHTML = items.length ? items.map((item) => `<article class="highlight-card"><div class="highlight-top"><span class="tag">${escapeText(item.category || 'À surveiller')}</span><span class="score">${item.score || 0} pts</span></div><h3>${escapeText(item.title)}</h3><p>${escapeText(item.city || 'Autour de Narbonne')} · Publié ${escapeText(displayDate(item.publishedAt || item.date))}</p><a href="#evenements" data-event-link="${escapeText(item.id)}">Voir le détail →</a></article>`).join('') : '<p class="empty-state">Aucune information à retenir pour le moment.</p>';
}
function renderEvents() {
  const query = $('#search').value.trim().toLocaleLowerCase('fr');
  const source = $('#source-filter').value;
  const category = $('#category-filter').value;
  const statusFilter = $('#status-filter').value;
  const statuses = readStatuses();
  const filtered = data.events.filter((item) => {
    const haystack = `${item.title} ${item.description} ${item.city} ${item.category}`.toLocaleLowerCase('fr');
    return (!query || haystack.includes(query)) && (source === 'all' || item.sourceId === source) && (category === 'all' || item.category === category) && (statusFilter === 'all' || (statuses[item.id] || '') === statusFilter);
  });
  $('#event-list').innerHTML = filtered.length ? filtered.map((item) => {
    const parts = dateParts(item.publishedAt || item.date);
    const status = statuses[item.id] || '';
    return `<article class="event-card" id="event-${escapeText(item.id)}"><div class="event-date"><strong>${parts.day}</strong><span>${escapeText(parts.month)}</span></div><div class="event-info"><div class="event-meta"><span>${escapeText(item.city || 'Veille nationale')}</span><span>·</span><span>${escapeText(item.category || 'Actualité locale')}</span><span class="soon-badge">Publié</span></div><h3><a href="${escapeText(item.url || '#')}" target="_blank" rel="noopener noreferrer">${escapeText(item.title)}</a></h3><p>${escapeText(item.description || 'Consulter la source pour en savoir plus.')}</p><div class="event-actions"><span class="event-source">Source : ${escapeText(item.sourceName || 'Veille locale')}</span><label><span class="sr-only">Statut : ${escapeText(item.title)}</span><select class="status-select" data-status-id="${escapeText(item.id)}"><option value="" ${!status ? 'selected' : ''}>À classer</option>${Object.entries(STATUSES).map(([key, label]) => `<option value="${key}" ${status === key ? 'selected' : ''}>${label}</option>`).join('')}</select></label></div></div></article>`;
  }).join('') : '<p class="empty-state">Aucun résultat avec ces filtres.</p>';
  renderMap(filtered);
}
function renderMap(items) {
  if (!map || !markers) return;
  markers.clearLayers();
  items.filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude)).forEach((item) => {
    L.marker([item.latitude, item.longitude]).bindPopup(`<strong>${escapeText(item.title)}</strong><br>${escapeText(item.city || '')}<br><a href="${escapeText(item.url || '#')}" target="_blank" rel="noopener noreferrer">Ouvrir la source</a>`).addTo(markers);
  });
  if (markers.getLayers().length) map.fitBounds(markers.getBounds().pad(.15), { maxZoom: 11 });
}
function renderWeather() {
  const weather = data.weather;
  if (!weather || !weather.days?.length) {
    $('#weather-summary').textContent = 'Prévisions indisponibles';
    $('#weather-detail').textContent = 'La météo sera actualisée à la prochaine collecte.';
    return;
  }
  const today = weather.days[0];
  $('#weather-summary').textContent = `${Math.round(today.max)}° / ${Math.round(today.min)}°`;
  $('#weather-detail').textContent = `Narbonne · ${today.precipitation ?? 0}% de pluie aujourd’hui`;
  $('.weather-icon').textContent = today.code >= 95 ? 'ϟ' : today.code >= 51 ? '☂' : today.code >= 1 ? '☁' : '☀';
}
function renderSourceHealth() {
  const failures = data.sources.filter((source) => source.ok === false);
  const alert = $('#source-alert');
  if (!failures.length) { alert.hidden = true; return; }
  alert.hidden = false;
  alert.textContent = `Source${failures.length > 1 ? 's' : ''} indisponible${failures.length > 1 ? 's' : ''} : ${failures.map((item) => item.name).join(', ')}. Les dernières données connues sont conservées.`;
}
function initMap() {
  const element = $('#map');
  if (!window.L) { element.innerHTML = '<p class="empty-state">La carte n’a pas pu être chargée. La liste des informations reste disponible.</p>'; return; }
  map = L.map(element, { scrollWheelZoom: false }).setView([43.1843, 3.0031], 9);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(map);
  markers = L.featureGroup().addTo(map);
}
function initFilters() {
  const categories = [...new Set(data.events.map((event) => event.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
  const sources = [...new Map(data.events.map((event) => [event.sourceId, { id: event.sourceId, name: event.sourceName }])).values()];
  $('#category-filter').insertAdjacentHTML('beforeend', categories.map((category) => `<option value="${escapeText(category)}">${escapeText(category)}</option>`).join(''));
  $('#source-filter').insertAdjacentHTML('beforeend', sources.map((source) => `<option value="${escapeText(source.id)}">${escapeText(source.name)}</option>`).join(''));
}
async function loadData() {
  try {
    const response = await fetch(DATA_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
    const updated = data.updatedAt ? new Date(data.updatedAt) : null;
    $('#updated-at').textContent = updated && !Number.isNaN(updated.getTime()) ? `Mis à jour le ${new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(updated)}` : 'Données de démonstration';
    initFilters();
    renderHighlights();
    renderWeather();
    renderSourceHealth();
    renderEvents();
  } catch (error) {
    $('#updated-at').textContent = 'Données indisponibles';
    $('#highlights').innerHTML = '<p class="empty-state">Impossible de lire les données. Réessayez plus tard.</p>';
    $('#event-list').innerHTML = `<p class="empty-state">Le fichier de veille n’a pas pu être chargé (${escapeText(error.message)}).</p>`;
    renderWeather();
  }
}
function setTheme(theme) {
  document.body.classList.toggle('dark', theme === 'dark');
  $('#theme-toggle').textContent = theme === 'dark' ? '☼' : '☾';
  $('#theme-toggle').setAttribute('aria-label', theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre');
  localStorage.setItem(THEME_KEY, theme);
}
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem(THEME_KEY);
  setTheme(savedTheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  initMap();
  $('#search').addEventListener('input', renderEvents);
  $('#category-filter').addEventListener('change', renderEvents);
  $('#source-filter').addEventListener('change', renderEvents);
  $('#status-filter').addEventListener('change', renderEvents);
  $('#theme-toggle').addEventListener('click', () => setTheme(document.body.classList.contains('dark') ? 'light' : 'dark'));
  $('#event-list').addEventListener('change', (event) => {
    if (!event.target.matches('[data-status-id]')) return;
    const statuses = readStatuses();
    if (event.target.value) statuses[event.target.dataset.statusId] = event.target.value;
    else delete statuses[event.target.dataset.statusId];
    localStorage.setItem(STATUS_KEY, JSON.stringify(statuses));
    if ($('#status-filter').value !== 'all') renderEvents();
  });
  $('#highlights').addEventListener('click', (event) => {
    const link = event.target.closest('[data-event-link]');
    if (!link) return;
    event.preventDefault();
    document.querySelector(`#event-${CSS.escape(link.dataset.eventLink)}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  loadData();
});
