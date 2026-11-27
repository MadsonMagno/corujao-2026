import { toast } from "./store.js";
import { openEditor, isEditorOpen } from "./editor.js";

const CAMERA_KEY = "corujao-2026-camera";
const CLEAN_KEY = "corujao-2026-clean";

let scenes = [];
let currentIndex = 0;

function readFlag(key) {
  return localStorage.getItem(key) === "1";
}

function sceneById(id) {
  return scenes.find((scene) => scene.id === id) || null;
}

function chapterOf(scene) {
  return scene ? scene.dataset.chapter : "pre";
}

export function showScene(id, updateHash = true) {
  const target = sceneById(id);
  if (!target) return;
  const index = scenes.indexOf(target);
  currentIndex = index;
  scenes.forEach((scene) => {
    const active = scene === target;
    scene.classList.toggle("active", active);
    scene.classList.toggle("leaving", false);
    if (active) {
      const inner = scene.querySelector(".scene-inner");
      if (inner) inner.scrollTop = 0;
    }
  });
  const label = target.dataset.title || target.id;
  const chapter = chapterOf(target);
  const sceneLabel = document.getElementById("scene-label");
  const chapterLabel = document.getElementById("chapter-label");
  if (sceneLabel) sceneLabel.textContent = label.toUpperCase();
  if (chapterLabel) chapterLabel.textContent = chapter === "post" ? "PÓS-CORUJÃO" : "PRÉ-CORUJÃO";
  document.querySelectorAll(".chapter").forEach((button) => {
    const jump = button.dataset.jump;
    const jumpScene = sceneById(jump);
    button.classList.toggle("active", chapterOf(jumpScene) === chapter);
  });
  document.querySelectorAll("#dots .dot").forEach((dot, dotIndex) => {
    dot.classList.toggle("active", dotIndex === index);
  });
  if (updateHash && window.location.hash !== `#${id}`) {
    history.replaceState(null, "", `#${id}`);
  }
}

export function nextScene() {
  if (currentIndex < scenes.length - 1) showScene(scenes[currentIndex + 1].id);
}

export function previousScene() {
  if (currentIndex > 0) showScene(scenes[currentIndex - 1].id);
}

function buildDots() {
  const container = document.getElementById("dots");
  if (!container) return;
  container.innerHTML = scenes
    .map(
      (scene) =>
        `<button class="dot ${scene.dataset.chapter === "post" ? "post" : ""}" data-jump="${scene.id}" aria-label="${scene.dataset.title || scene.id}" title="${scene.dataset.title || scene.id}"></button>`,
    )
    .join("");
}

export function setCamera(enabled) {
  document.body.classList.toggle("camera-safe", enabled);
  localStorage.setItem(CAMERA_KEY, enabled ? "1" : "0");
  const button = document.getElementById("btn-camera");
  if (button) button.classList.toggle("active", enabled);
}

export function setClean(enabled) {
  document.body.classList.toggle("clean", enabled);
  localStorage.setItem(CLEAN_KEY, enabled ? "1" : "0");
  const button = document.getElementById("btn-clean");
  if (button) button.classList.toggle("active", enabled);
}

function setZoom(enabled) {
  document.body.classList.toggle("zoom-out", enabled);
}

function toggleCamera() {
  const enabled = !document.body.classList.contains("camera-safe");
  setCamera(enabled);
  toast(enabled ? "Área da câmera reservada" : "Área da câmera liberada");
}

function toggleClean() {
  const enabled = !document.body.classList.contains("clean");
  setClean(enabled);
  toast(enabled ? "Modo limpo ativo" : "Modo limpo desligado");
}

function toggleFullscreen() {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
    return;
  }
  document.documentElement.requestFullscreen().catch(() => toast("Tela cheia indisponível"));
}

function toggleHelp(force) {
  const modal = document.getElementById("help");
  if (!modal) return;
  const open = typeof force === "boolean" ? force : modal.classList.contains("hidden");
  modal.classList.toggle("hidden", !open);
}

function handleClick(event) {
  const editorButton = event.target.closest("[data-editor]");
  if (editorButton) {
    event.preventDefault();
    openEditor();
    return;
  }
  const flip = event.target.closest("[data-flip]");
  if (flip) {
    event.preventDefault();
    const flipped = flip.classList.toggle("flipped");
    flip.setAttribute("aria-expanded", flipped ? "true" : "false");
    return;
  }
  if (event.target.closest("#btn-help") || event.target.closest("#btn-help-hud") || event.target.closest("#btn-help-cover")) {
    event.preventDefault();
    toggleHelp(true);
    return;
  }
  if (event.target.closest("#btn-close-help") || event.target.id === "help") {
    event.preventDefault();
    toggleHelp(false);
    return;
  }
  const jump = event.target.closest("[data-jump]");
  if (jump) {
    event.preventDefault();
    showScene(jump.dataset.jump);
    return;
  }
  if (event.target.closest("[data-next]")) {
    event.preventDefault();
    nextScene();
    return;
  }
  if (event.target.closest("[data-prev]")) {
    event.preventDefault();
    previousScene();
  }
}

function handleKey(event) {
  const tag = event.target.tagName;
  if (["INPUT", "SELECT", "TEXTAREA"].includes(tag) || event.target.isContentEditable) return;
  if (isEditorOpen()) return;
  const key = event.key;
  if (key === "?" || key === "/") {
    event.preventDefault();
    toggleHelp();
    return;
  }
  if (key === "Escape") {
    toggleHelp(false);
    return;
  }
  if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(key)) {
    event.preventDefault();
    nextScene();
    return;
  }
  if (["ArrowLeft", "ArrowUp", "PageUp"].includes(key)) {
    event.preventDefault();
    previousScene();
    return;
  }
  if (key === "Home") {
    event.preventDefault();
    showScene(scenes[0].id);
    return;
  }
  if (key === "End") {
    event.preventDefault();
    showScene(scenes[scenes.length - 1].id);
    return;
  }
  const lower = key.toLowerCase();
  if (lower === "c") toggleCamera();
  if (lower === "h") toggleClean();
  if (lower === "e") openEditor();
  if (lower === "f") toggleFullscreen();
  if (lower === "z") {
    const enabled = !document.body.classList.contains("zoom-out");
    setZoom(enabled);
    toast(enabled ? "Zoom reduzido" : "Zoom normal");
  }
}

export function initScenes() {
  scenes = [...document.querySelectorAll(".scene")];
  buildDots();
  document.addEventListener("click", handleClick);
  document.addEventListener("keydown", handleKey);
  window.addEventListener("hashchange", () => showScene(window.location.hash.slice(1), false));
  const cameraButton = document.getElementById("btn-camera");
  const cleanButton = document.getElementById("btn-clean");
  const fullButton = document.getElementById("btn-full");
  const editorButton = document.getElementById("btn-editor");
  if (cameraButton) cameraButton.addEventListener("click", toggleCamera);
  if (cleanButton) cleanButton.addEventListener("click", toggleClean);
  if (fullButton) fullButton.addEventListener("click", toggleFullscreen);
  if (editorButton) editorButton.addEventListener("click", openEditor);
  const helpButtons = document.querySelectorAll("#btn-help, #btn-help-hud, #btn-help-cover");
  helpButtons.forEach((button) => button.addEventListener("click", () => toggleHelp(true)));
  const closeHelp = document.getElementById("btn-close-help");
  if (closeHelp) closeHelp.addEventListener("click", () => toggleHelp(false));
  setCamera(readFlag(CAMERA_KEY));
  setClean(readFlag(CLEAN_KEY));
  const params = new URLSearchParams(window.location.search);
  if (params.get("camera") === "1") setCamera(true);
  if (params.get("clean") === "1") setClean(true);
  const startId = window.location.hash.slice(1);
  if (sceneById(startId)) {
    showScene(startId, false);
  } else {
    showScene(scenes[0].id, false);
  }
  if (params.get("admin") === "1") openEditor();
}
