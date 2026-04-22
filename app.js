const tileGrid = document.getElementById("tileGrid");
const pageTitle = document.getElementById("pageTitle");
const pageSubtitle = document.getElementById("pageSubtitle");
const backBtn = document.getElementById("backBtn");
const reloadBtn = document.getElementById("reloadBtn");
const searchInput = document.getElementById("searchInput");
const themeToggle = document.getElementById("themeToggle");
const tileTemplate = document.getElementById("tileTemplate");

// Window controls
const minimizeBtn = document.getElementById("minimizeBtn");
const maximizeBtn = document.getElementById("maximizeBtn");
if (minimizeBtn) minimizeBtn.addEventListener("click", () => window.electronAPI?.minimizeWindow());
if (maximizeBtn) maximizeBtn.addEventListener("click", () => window.electronAPI?.maximizeWindow());
// Browser picker — persist preference, default firefox
const browserRadios = document.querySelectorAll('input[name="browser"]');
const savedBrowser = localStorage.getItem("preferredBrowser") || "chrome";
browserRadios.forEach(r => {
  if (r.value === savedBrowser) r.checked = true;
  r.addEventListener("change", () => localStorage.setItem("preferredBrowser", r.value));
});
function getSelectedBrowser() {
  return (document.querySelector('input[name="browser"]:checked') || {value: "firefox"}).value;
}

// Theme
const savedTheme = localStorage.getItem("theme") || "light";
applyTheme(savedTheme);

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const iconName = theme === "dark" ? "sun" : "moon";
  themeToggle.innerHTML = `<i data-lucide="${iconName}"></i>`;
  lucide.createIcons({ nodes: [themeToggle] });
  localStorage.setItem("theme", theme);
}

themeToggle.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme");
  applyTheme(current === "dark" ? "light" : "dark");
});

let rootData = null;
const navStack = [];

function isCategory(node) {
  return Array.isArray(node.items);
}

// Recursively collect all link tiles from every nested level
function collectLeafItems(node) {
  const results = [];
  if (!Array.isArray(node.items)) return results;
  for (const item of node.items) {
    if (isCategory(item)) {
      results.push(...collectLeafItems(item));
    } else {
      results.push(item);
    }
  }
  return results;
}

function makeTile(item) {
  const tile = tileTemplate.content.firstElementChild.cloneNode(true);
  tile.querySelector(".tile-title").textContent = item.title || "Untitled";
  tile.querySelector(".tile-desc").textContent = item.description || "";

  if (isCategory(item)) {
    tile.querySelector(".tile-meta").textContent = `${item.items.length} item(s)`;
    tile.addEventListener("click", () => {
      navStack.push(item);
      searchInput.value = "";
      renderCurrentLevel();
    });
  } else {
    tile.querySelector(".tile-meta").textContent = item.url || "No URL";
    tile.addEventListener("click", () => {
      if (!item.url) {
        return;
      }
      if (window.electronAPI) {
        window.electronAPI.openInBrowser(item.url, getSelectedBrowser());
      } else {
        window.open(item.url, "_blank", "noopener");
      }
    });
  }

  return tile;
}

function getCurrentNode() {
  if (!rootData) {
    return null;
  }
  return navStack.length ? navStack[navStack.length - 1] : rootData;
}

function renderCurrentLevel(query = "") {
  const current = getCurrentNode();
  if (!current) {
    return;
  }

  pageTitle.textContent = current.title || "Home";
  pageSubtitle.textContent = current.description || "Pick a tile";
  backBtn.hidden = navStack.length === 0;

  tileGrid.innerHTML = "";

  if (!Array.isArray(current.items) || current.items.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No tiles yet. Add some in links.json";
    tileGrid.appendChild(empty);
    return;
  }

  const q = query.trim().toLowerCase();
  let filtered;

  if (q) {
    // Global search: scan all nested link tiles by title, description, or URL
    const allLinks = rootData ? collectLeafItems(rootData) : [];
    filtered = allLinks.filter((item) =>
      (item.title || "").toLowerCase().includes(q) ||
      (item.description || "").toLowerCase().includes(q) ||
      (item.url || "").toLowerCase().includes(q)
    );
  } else {
    filtered = current.items;
  }

  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = `No tiles match "${query}"`;
    tileGrid.appendChild(empty);
    return;
  }

  filtered.forEach((item) => {
    tileGrid.appendChild(makeTile(item));
  });
}

async function loadData() {
  let json;

  if (window.electronAPI) {
    // Running as Electron desktop app - use secure preload bridge
    json = window.electronAPI.readLinksJson();
  } else {
    // Running in browser for testing - use fetch
    const res = await fetch(`links.json?ts=${Date.now()}`);
    if (!res.ok) {
      throw new Error(`Could not load links.json (${res.status})`);
    }
    json = await res.json();
  }

  if (!json || !Array.isArray(json.items)) {
    throw new Error("Invalid JSON shape. Root must have an items array.");
  }

  rootData = json;
  navStack.length = 0;
  renderCurrentLevel();
}

backBtn.addEventListener("click", () => {
  navStack.pop();
  searchInput.value = "";
  renderCurrentLevel();
});

searchInput.addEventListener("input", () => {
  renderCurrentLevel(searchInput.value);
});

reloadBtn.addEventListener("click", async () => {
  try {
    await loadData();
  } catch (err) {
    alert(err.message);
  }
});

window.addEventListener("DOMContentLoaded", async () => {
  lucide.createIcons();
  try {
    await loadData();
  } catch (err) {
    pageTitle.textContent = "Error";
    pageSubtitle.textContent = "Check links.json";
    tileGrid.innerHTML = `<p>${err.message}</p>`;
  }
});
