import { state, escapeHtml } from "./store.js";

let current = 0;
let initialized = false;

function items() {
  return state.midia && Array.isArray(state.midia.itens) ? state.midia.itens : [];
}

function viewer() {
  return document.getElementById("media-viewer");
}

function isOpen() {
  const modal = viewer();
  return Boolean(modal && !modal.classList.contains("hidden"));
}

function renderViewer(index) {
  const list = items();
  if (!list.length) return;
  current = (index + list.length) % list.length;
  const item = list[current];
  const body = document.getElementById("media-viewer-body");
  const kind = document.getElementById("media-viewer-kind");
  const title = document.getElementById("media-viewer-title");
  const caption = document.getElementById("media-viewer-caption");
  if (!body || !kind || !title || !caption) return;
  const isVideo = item.tipo === "video";
  kind.textContent = isVideo ? "VÍDEO" : "FOTO";
  title.textContent = item.titulo;
  caption.textContent = item.legenda || "";
  body.classList.toggle("is-video", isVideo);
  body.innerHTML = isVideo
    ? `<video src="${escapeHtml(item.src)}" poster="${escapeHtml(item.poster || "")}" controls autoplay playsinline preload="metadata"></video>`
    : `<img src="${escapeHtml(item.src)}" alt="${escapeHtml(item.titulo)}">`;
}

function open(index) {
  const modal = viewer();
  if (!modal) return;
  renderViewer(index);
  modal.classList.remove("hidden");
}

function close() {
  const modal = viewer();
  const body = document.getElementById("media-viewer-body");
  if (body) body.innerHTML = "";
  if (modal) modal.classList.add("hidden");
}

function step(delta) {
  if (!isOpen()) return;
  renderViewer(current + delta);
}

function handleClick(event) {
  const card = event.target.closest("[data-media-index]");
  if (card) {
    event.preventDefault();
    open(Number(card.dataset.mediaIndex));
    return;
  }
  if (event.target.closest("#btn-close-media") || event.target.id === "media-viewer") {
    event.preventDefault();
    close();
    return;
  }
  if (event.target.closest("#media-prev")) {
    event.preventDefault();
    step(-1);
    return;
  }
  if (event.target.closest("#media-next")) {
    event.preventDefault();
    step(1);
  }
}

function handleKey(event) {
  if (!isOpen()) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopImmediatePropagation();
    close();
    return;
  }
  if (event.key === "ArrowRight") {
    event.preventDefault();
    event.stopImmediatePropagation();
    step(1);
    return;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    event.stopImmediatePropagation();
    step(-1);
  }
}

export function initGallery() {
  if (initialized) return;
  initialized = true;
  document.addEventListener("click", handleClick);
  document.addEventListener("keydown", handleKey, true);
}

export function closeGallery() {
  close();
}
