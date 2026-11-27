import { loadData, state, toast } from "./store.js";
import { renderAll, rerollDraft } from "./render.js";
import { generateDraft } from "./draft.js";
import { initEditor } from "./editor.js";
import { initScenes } from "./scenes.js";
import { initGallery } from "./gallery.js";

function showError() {
  const stage = document.getElementById("stage");
  if (!stage) return;
  stage.innerHTML = `<section class="scene active"><div class="scene-inner"><div class="empty-state">
    <svg class="owl"><use href="#owl-mark"/></svg>
    <h3>Não foi possível carregar os dados.</h3>
    <p>Inicie o servidor local com start.bat e abra http://localhost:8080 no navegador.</p>
  </div></div></section>`;
}

async function boot() {
  try {
    await loadData();
    state.teams = generateDraft(state.players);
    renderAll();
    initEditor();
    initScenes();
    initGallery();
    const draftButton = document.getElementById("btn-draft");
    if (draftButton) {
      draftButton.addEventListener("click", () => {
        rerollDraft();
        toast("Times sorteados");
      });
    }
  } catch (error) {
    showError();
  }
}

boot();
