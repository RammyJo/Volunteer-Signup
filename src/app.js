import { leaders, teams } from "./teams.js";
import { validateDetails } from "./validation.js";

const icons = {
  music: '<path d="M9 18V5l12-2v13M9 18c0 1.7-1.8 3-4 3s-4-1.3-4-3 1.8-3 4-3 4 1.3 4 3Zm12-2c0 1.7-1.8 3-4 3s-4-1.3-4-3 1.8-3 4-3 4 1.3 4 3Z"/>',
  home: '<path d="m3 10 9-7 9 7v10H3Zm6 10v-6h6v6"/>',
  video: '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="m15 10 6-3v10l-6-3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  cup: '<path d="M5 9h12v4a6 6 0 0 1-12 0Zm12 1h2a2 2 0 0 1 0 4h-2M4 21h15M9 3v3m4-3v3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  hands: '<path d="M12 20s-8-4.7-8-10a4.3 4.3 0 0 1 8-2.2 4.3 4.3 0 0 1 8 2.2c0 5.3-8 10-8 10Z"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7z"/>',
};

const byId = (id) => document.getElementById(id);
const screenIds = ["welcome", "details", "team", "contact", "thanks"];
const steps = [...document.querySelectorAll("[data-step]")];
const detailsForm = byId("details-form");
const teamForm = byId("team-form");
const submitButton = byId("submit");
const saveError = byId("save-error");
const restart = byId("restart");
let current = "welcome";
let selectedTeam;
let previousApplication;
let isSaving = false;
let resetTimer;

function showScreen(name) {
  const next = byId(name);
  byId(current).classList.remove("enter");
  for (const screenId of screenIds) byId(screenId).hidden = screenId !== name;

  const activeStep = steps.findIndex((step) => step.dataset.step === name);
  byId("progress").hidden = activeStep === -1;
  steps.forEach((step, index) => {
    step.toggleAttribute("data-complete", index < activeStep);
    if (index === activeStep) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  });
  restart.hidden = activeStep === -1;
  current = name;
  next.classList.add("enter");
  next.querySelector("h1").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" });
}

function resetKiosk() {
  clearTimeout(resetTimer);
  detailsForm.reset();
  teamForm.reset();
  for (const input of detailsForm.querySelectorAll("input")) input.setCustomValidity("");
  byId("leader-grid").replaceChildren();
  byId("chosen-team").textContent = "";
  saveError.textContent = "";
  saveError.hidden = true;
  previousApplication = undefined;
  selectedTeam = undefined;
  showScreen("welcome");
}

function teamOption(team) {
  const label = document.createElement("label");
  label.className = "team-option";
  label.innerHTML = `<span class="team-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${icons[team.icon]}</svg></span>
    <span><strong class="team-name"></strong><span class="team-leads"></span></span>
    <input type="radio" name="team" required>`;
  label.querySelector(".team-name").textContent = team.name;
  label.querySelector(".team-leads").textContent = team.leaders.map((key) => leaders[key].name).join(" & ");
  label.querySelector("input").value = team.id;
  return label;
}

function leaderCard(key) {
  const profile = leaders[key];
  const card = document.createElement("div");
  card.className = "leader";
  const avatar = document.createElement("span");
  avatar.className = "leader-avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = profile.initials;
  if (profile.photo) {
    const img = new Image(72, 72);
    img.alt = "";
    img.addEventListener("load", () => avatar.replaceChildren(img), { once: true });
    img.src = profile.photo;
  }
  const name = document.createElement("strong");
  name.textContent = profile.name;
  card.append(avatar, name);
  return card;
}

byId("team-grid").append(...teams.map(teamOption));
byId("preview-banner").hidden = !["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
byId("start").addEventListener("click", () => showScreen("details"));
restart.addEventListener("click", () => {
  if (!isSaving && window.confirm("Start over and clear this sign-up?")) resetKiosk();
});
document.querySelectorAll("[data-back]").forEach((button) => {
  button.addEventListener("click", () => {
    if (isSaving) return;
    if (button.dataset.back === "welcome") resetKiosk();
    else showScreen(button.dataset.back);
  });
});

detailsForm.addEventListener("input", (event) => event.target.setCustomValidity(""));
detailsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const { errors } = validateDetails(Object.fromEntries(new FormData(detailsForm)));
  for (const [field, message] of Object.entries(errors)) detailsForm.elements[field].setCustomValidity(message);
  if (detailsForm.reportValidity()) showScreen("team");
});

teamForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const teamId = new FormData(teamForm).get("team");
  selectedTeam = teams.find(({ id }) => id === teamId);
  if (!selectedTeam) return;
  byId("chosen-team").textContent = selectedTeam.name;
  byId("leader-title").textContent = selectedTeam.leaders.length === 1 ? "lead" : "leads";
  byId("leader-grid").replaceChildren(...selectedTeam.leaders.map(leaderCard));
  saveError.hidden = true;
  showScreen("contact");
});

submitButton.addEventListener("click", async () => {
  if (isSaving || !selectedTeam) return;
  const { details } = validateDetails(Object.fromEntries(new FormData(detailsForm)));
  const application = { ...details, team: selectedTeam.id };
  const fingerprint = JSON.stringify(application);
  if (previousApplication?.fingerprint !== fingerprint) {
    previousApplication = { fingerprint, id: crypto.randomUUID() };
  }
  isSaving = true;
  submitButton.disabled = byId("contact-back").disabled = restart.disabled = true;
  submitButton.textContent = "Saving…";
  saveError.hidden = true;

  try {
    const response = await fetch("/api/signups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...application, id: previousApplication.id }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) throw new Error("Save failed");
    const result = await response.json();
    if (result.saved !== true) throw new Error("Save not confirmed");
    detailsForm.reset();
    teamForm.reset();
    previousApplication = undefined;
    showScreen("thanks");
    resetTimer = setTimeout(resetKiosk, 3000);
  } catch {
    saveError.textContent = "We couldn’t confirm that your sign-up was saved. Please try again.";
    saveError.hidden = false;
  } finally {
    isSaving = false;
    submitButton.disabled = byId("contact-back").disabled = restart.disabled = false;
    submitButton.textContent = "Submit my sign-up";
  }
});

window.addEventListener("pageshow", (event) => {
  if (event.persisted) resetKiosk();
});
