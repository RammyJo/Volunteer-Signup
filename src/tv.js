// TV mode is opt-in; volunteer information stays in the existing form only.
export function setupTV() {
  const byId = (id) => document.getElementById(id);
  const toggle = byId("tv-mode");
  const keyboard = byId("touch-keyboard");
  const inputs = [...byId("details-form").querySelectorAll("input")];
  let enabled = new URLSearchParams(location.search).get("tv") === "1";
  let activeInput;
  let shifted = true;
  let wakeLock;
  let requestingWake = false;

  async function keepAwake() {
    if (!enabled || !navigator.wakeLock || wakeLock || requestingWake || document.visibilityState !== "visible") return;
    requestingWake = true;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      if (!enabled) await wakeLock.release();
      else wakeLock.addEventListener("release", () => { wakeLock = undefined; }, { once: true });
    } catch { /* Device sleep settings remain available when unsupported. */ }
    finally { requestingWake = false; }
  }

  function closeKeyboard() {
    keyboard.hidden = true;
    document.body.classList.remove("keyboard-open");
    activeInput = undefined;
  }

  function applyMode() {
    document.documentElement.classList.toggle("tv-mode", enabled);
    toggle.textContent = enabled ? "Exit TV mode" : "TV mode";
    toggle.setAttribute("aria-pressed", String(enabled));
    byId("tv-controls").hidden = !enabled;
    inputs.forEach((input) => {
      if (enabled) input.setAttribute("inputmode", "none");
      else if (input.name === "age") input.setAttribute("inputmode", "numeric");
      else if (input.name === "phone") input.setAttribute("inputmode", "tel");
      else input.removeAttribute("inputmode");
    });
    if (enabled) keepAwake();
    else {
      closeKeyboard();
      wakeLock?.release();
      wakeLock = undefined;
    }
  }
  toggle.addEventListener("click", () => {
    enabled = !enabled;
    const url = new URL(location.href);
    if (enabled) url.searchParams.set("tv", "1");
    else url.searchParams.delete("tv");
    history.replaceState(null, "", url);
    applyMode();
  });
  byId("fullscreen").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen();
      else throw new Error("Unsupported");
      byId("tv-status").textContent = "";
    } catch {
      byId("tv-status").textContent = "Use your browser’s full-screen option.";
    }
    keepAwake();
  });
  document.addEventListener("fullscreenchange", () => {
    byId("fullscreen").textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
  });
  document.addEventListener("visibilitychange", keepAwake);
  document.addEventListener("pointerdown", keepAwake, { passive: true });

  function renderKeys() {
    const numeric = activeInput?.name === "age" || activeInput?.name === "phone";
    const rows = numeric ? (activeInput.name === "age" ? ["1234567890"] : ["1234567890", "+-()"]) : ["1234567890", "qwertyuiop", "asdfghjkl", "zxcvbnm", ".@/_-:"];
    const contents = rows.map((row) => {
      const div = document.createElement("div");
      div.className = "keyboard-row";
      for (const char of row) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = shifted ? char.toUpperCase() : char;
        button.dataset.key = button.textContent;
        div.append(button);
      }
      return div;
    });
    const actions = document.createElement("div");
    actions.className = "keyboard-row keyboard-actions";
    for (const key of [...(numeric ? [] : ["Shift", "Space"]), "Backspace", "Clear", "Next"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = key;
      button.dataset.key = key;
      if (key === "Shift") button.setAttribute("aria-pressed", String(shifted));
      actions.append(button);
    }
    byId("keyboard-keys").replaceChildren(...contents, actions);
  }
  inputs.forEach((input) => {
    const openKeyboard = () => {
    if (!enabled) return;
    activeInput = input;
    shifted = true;
    byId("keyboard-label").textContent = input.closest("label").childNodes[0].textContent.trim();
    keyboard.hidden = false;
    document.body.classList.add("keyboard-open");
    renderKeys();
    requestAnimationFrame(() => {
      const visibleHeight = innerHeight - keyboard.getBoundingClientRect().height;
      const target = Math.max(12, (visibleHeight - input.offsetHeight) / 2);
      window.scrollBy({ top: input.getBoundingClientRect().top - target, behavior: "auto" });
    });
    };
    input.addEventListener("focus", openKeyboard);
    input.addEventListener("click", () => { if (keyboard.hidden) openKeyboard(); });
  });
  // Keep the insertion point when a visitor taps a key.
  keyboard.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button[data-key]")) event.preventDefault();
  });
  keyboard.addEventListener("click", (event) => {
    const key = event.target.closest("button[data-key]")?.dataset.key;
    if (!key || !activeInput) return;
    if (key === "Shift") { shifted = !shifted; renderKeys(); return; }
    if (key === "Next") {
      const next = inputs[inputs.indexOf(activeInput) + 1];
      if (next) next.focus();
      else { closeKeyboard(); byId("details-form").querySelector('[type="submit"]').focus(); }
      return;
    }
    const input = activeInput;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    let cursor = start;
    if (key === "Clear") { input.value = ""; cursor = 0; }
    else if (key === "Backspace") {
      const from = start === end ? Math.max(0, start - 1) : start;
      input.value = input.value.slice(0, from) + input.value.slice(end);
      cursor = from;
    } else {
      const value = key === "Space" ? " " : key;
      if (input.maxLength > 0 && input.value.length - (end - start) + value.length > input.maxLength) return;
      input.value = input.value.slice(0, start) + value + input.value.slice(end);
      cursor += value.length;
      if (shifted) { shifted = false; renderKeys(); }
    }
    try { input.setSelectionRange(cursor, cursor); } catch { /* Number inputs have no selection API. */ }
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  byId("keyboard-done").addEventListener("click", closeKeyboard);
  // Any navigation clears the keyboard, including the three-second kiosk reset.
  new MutationObserver(() => {
    if (byId("details").hidden) closeKeyboard();
  }).observe(byId("details"), { attributes: true, attributeFilter: ["hidden"] });
  applyMode();
}
