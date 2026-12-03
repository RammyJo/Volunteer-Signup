export function validateDetails(input) {
  const clean = (key) => typeof input[key] === "string" ? input[key].trim() : "";
  const details = {
    fullName: clean("fullName"),
    age: (typeof input.age === "string" || typeof input.age === "number") ? Number(input.age) : 0,
    cellGroupLeader: clean("cellGroupLeader"),
    phone: clean("phone"),
    facebook: clean("facebook"),
  };
  const errors = {};
  if (!details.fullName || details.fullName.length > 120) errors.fullName = "Enter your full name.";
  if (!Number.isInteger(details.age) || details.age < 1 || details.age > 120) errors.age = "Enter a whole age from 1 to 120.";
  if (!details.cellGroupLeader || details.cellGroupLeader.length > 120) errors.cellGroupLeader = "Enter your cell group leader’s name or None.";
  const phoneDigits = details.phone.replace(/\D/g, "");
  if (details.phone.length > 32 || !/^\+?[0-9\s().-]+$/.test(details.phone) || phoneDigits.length < 7 || phoneDigits.length > 15) {
    errors.phone = "Enter a valid mobile number.";
  }
  if (!details.facebook || details.facebook.length > 240) errors.facebook = "Enter a Facebook profile name or link, or None.";
  return { details, errors };
}
