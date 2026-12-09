import { leaders, teams } from "./teams.js";
import { validateDetails } from "./validation.js";

const byId = (id) => document.getElementById(id);
const screenIds = ["welcome", "details", "team", "role", "contact", "thanks"];
const steps = [...document.querySelectorAll("[data-step]")];
const detailsForm = byId("details-form");
const teamForm = byId("team-form");
const roleForm = byId("role-form");
const submitButton = byId("submit");
const roleDetails = byId("role-details");
const saveError = byId("save-error");
const restart = byId("restart");
let current = "welcome";
let selectedTeams = [];
const selectedRoles = new Map();
let previousApplication;
let isSaving = false;
let resetTimer;

function showScreen(name) {
  const next = byId(name);
  const forward = current === "thanks" || screenIds.indexOf(name) >= screenIds.indexOf(current);
  next.classList.toggle("enter-back", !forward);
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
  byId("masthead").hidden = name === "welcome";
  current = name;
  next.classList.add("enter");
  next.querySelector("h1").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" });
}

function resetKiosk() {
  clearTimeout(resetTimer);
  if (roleDetails.open) roleDetails.close();
  detailsForm.reset();
  teamForm.reset();
  byId("role-grid").replaceChildren();
  for (const input of detailsForm.querySelectorAll("input")) input.setCustomValidity("");
  byId("contact-summary").replaceChildren();
  saveError.textContent = "";
  saveError.hidden = true;
  previousApplication = undefined;
  selectedTeams = [];
  selectedRoles.clear();
  for (const input of teamForm.querySelectorAll("input")) input.setCustomValidity("");
  showScreen("welcome");
}

function choiceOption(name, value, title, description) {
  const label = document.createElement("label");
  label.className = "team-option";
  label.innerHTML = `<span><strong class="team-name"></strong><span class="team-leads"></span></span>
    <input type="checkbox">`;
  label.querySelector(".team-name").textContent = title;
  const hint = label.querySelector(".team-leads");
  if (description) hint.textContent = description;
  else hint.remove();
  const input = label.querySelector("input");
  input.name = name;
  input.value = value;
  return label;
}

function roleOption(team, role, title = role) {
  const choice = choiceOption(team.id, role, title);
  choice.querySelector("input").checked = selectedRoles.get(team.id)?.includes(role) ?? false;
  const contacts = team.leaders.map((key) => leaders[key].name).join(" or ");
  const notes = team.roleDetails?.[role] ?? [
    role === "To be confirmed"
      ? `Ask ${contacts} about the available roles, duties, and schedule.`
      : `Ask ${contacts} to confirm the duties and schedule for ${role}.`,
  ];

  const card = document.createElement("div");
  card.className = "role-choice";
  const detailsButton = document.createElement("button");
  detailsButton.className = "role-details-button";
  detailsButton.type = "button";
  detailsButton.textContent = "Details";
  detailsButton.setAttribute("aria-label", `Details for ${role}`);
  detailsButton.setAttribute("aria-haspopup", "dialog");
  detailsButton.addEventListener("click", () => {
    byId("role-details-title").textContent = role;
    byId("role-details-list").replaceChildren(...notes.map((note) => {
      const item = document.createElement("li");
      item.textContent = note;
      return item;
    }));
    roleDetails.showModal();
  });
  card.append(choice, detailsButton);
  return card;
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
    const img = new Image(80, 80);
    img.alt = "";
    img.addEventListener("load", () => avatar.replaceChildren(img), { once: true });
    img.src = profile.photo;
  }
  const name = document.createElement("strong");
  name.textContent = profile.name;
  card.append(avatar, name);
  return card;
}

byId("team-grid").append(...teams.map(({ id, name, leaders: keys }) =>
  choiceOption("team", id, name, keys.map((key) => leaders[key].name).join(" & ")),
));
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
  const chosen = new FormData(teamForm).getAll("team");
  const first = teamForm.querySelector("input");
  first.setCustomValidity(chosen.length ? "" : "Choose at least one serve team.");
  if (!teamForm.reportValidity()) return;
  selectedTeams = teams.filter(({ id }) => chosen.includes(id));
  byId("role-grid").replaceChildren(...selectedTeams.map((team) => {
    const section = document.createElement("fieldset");
    section.className = "ministry-roles";
    const legend = document.createElement("legend");
    legend.textContent = team.name;
    const grid = document.createElement("div");
    grid.className = "team-grid";
    const choices = team.roleGroups ? team.roleGroups.flatMap((group) => {
      const heading = document.createElement("h3");
      heading.className = "role-group-heading";
      heading.textContent = group.name;
      return [heading, ...group.roles.map((role) => roleOption(team, role, role.slice(group.name.length + 3)))];
    }) : team.roles.map((role) => roleOption(team, role));
    grid.append(...choices);
    section.append(legend, grid);
    return section;
  }));
  showScreen("role");
});

teamForm.addEventListener("change", () => teamForm.querySelector("input").setCustomValidity(""));
roleForm.addEventListener("change", () => {
  const form = new FormData(roleForm);
  for (const team of selectedTeams) selectedRoles.set(team.id, form.getAll(team.id));
  for (const input of roleForm.querySelectorAll("input")) input.setCustomValidity("");
});

roleForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(roleForm);
  for (const input of roleForm.querySelectorAll("input")) input.setCustomValidity("");
  for (const team of selectedTeams) {
    const roles = form.getAll(team.id);
    if (!roles.length) {
      roleForm.elements.namedItem(team.id)[0]?.setCustomValidity(`Choose at least one role for ${team.name}.`);
      // A single-option team exposes an input instead of a RadioNodeList.
      if (roleForm.elements.namedItem(team.id) instanceof HTMLInputElement) {
        roleForm.elements.namedItem(team.id).setCustomValidity(`Choose at least one role for ${team.name}.`);
      }
      roleForm.reportValidity();
      return;
    }
    selectedRoles.set(team.id, team.roles.filter((role) => roles.includes(role)));
  }
  byId("contact-summary").replaceChildren(...selectedTeams.map((team) => {
    const section = document.createElement("section");
    section.className = "team-summary";
    const title = document.createElement("h2");
    title.textContent = team.name;
    const roles = document.createElement("p");
    roles.textContent = selectedRoles.get(team.id).join(", ");
    const cards = document.createElement("div");
    cards.className = "leader-grid";
    cards.append(...team.leaders.map(leaderCard));
    section.append(title, roles, cards);
    return section;
  }));
  saveError.hidden = true;
  showScreen("contact");
});

submitButton.addEventListener("click", async () => {
  if (isSaving || !selectedTeams.length || selectedTeams.some(({ id }) => !selectedRoles.get(id)?.length)) return;
  const { details } = validateDetails(Object.fromEntries(new FormData(detailsForm)));
  const application = { ...details, selections: selectedTeams.map(({ id }) => ({ team: id, roles: selectedRoles.get(id) })) };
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
    roleForm.reset();
    previousApplication = undefined;
    showScreen("thanks");
    resetTimer = setTimeout(resetKiosk, 3000);
  } catch {
    saveError.textContent = "We couldn’t confirm that your sign-up was saved. Please try again.";
    saveError.hidden = false;
  } finally {
    isSaving = false;
    submitButton.disabled = byId("contact-back").disabled = restart.disabled = false;
    submitButton.textContent = "SIGN UP";
  }
});

window.addEventListener("pageshow", (event) => {
  if (event.persisted) resetKiosk();
});
