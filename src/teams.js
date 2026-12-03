export const leaders = {
  imee: { name: "Imee Sanchez", initials: "IS", photo: "/assets/leaders/imee.webp" },
  kryssel: { name: "Kryssel Rimpillo", initials: "KR", photo: "/assets/leaders/kryssel.webp" },
  mark: { name: "Mark Navarro", initials: "MN", photo: "/assets/leaders/mark.webp" },
  rizze: { name: "Rizze Panit", initials: "RP", photo: "/assets/leaders/rizze.webp" },
  reynald: { name: "Reynald Acosta", initials: "RA", photo: "/assets/leaders/reynald.webp" },
  kristine: { name: "Kristine Balcita", initials: "KB", photo: "/assets/leaders/kristine.webp" },
  rjay: { name: "R-Jay Dela Cruz", initials: "RD", photo: "/assets/leaders/rjay.webp" },
  jm: { name: "John Mark Galano", initials: "JM", photo: "/assets/leaders/john-mark.webp" },
  darling: { name: "Darling Martinez", initials: "DM", photo: "/assets/leaders/darling.webp" },
};

const pendingRole = "To be confirmed";

export const teams = [
  {
    id: "worship", name: "Worship / Music", leaders: ["imee", "kryssel"],
    roles: ["Bass", "Drums", "Keyboard", "Rhythm", "Lead", "Vocals"],
  },
  {
    id: "facilities", name: "Facilities", leaders: ["mark"],
    roles: ["CR Maintainers", "Trash Facilitators", "Chair Packers", "Mop Specialist"],
  },
  {
    id: "multimedia", name: "Multimedia", leaders: ["rizze"],
    roles: [pendingRole],
  },
  {
    id: "program", name: "Program", leaders: ["reynald"],
    roles: ["Program", pendingRole],
  },
  {
    id: "food-beverage", name: "Food and Beverage", leaders: ["kristine"],
    roles: ["Cook", "Dishwasher", "Food Prep"],
  },
  {
    id: "kids", name: "Kids", leaders: ["kristine"],
    roles: ["Teacher", "Assistant Teacher", "Others"],
  },
  {
    id: "gr", name: "GR", leaders: ["rjay"],
    roles: ["Parking", "Ushering", "Greeters", "Handouts", "Elements"],
  },
  {
    id: "youth", name: "Youth", leaders: ["jm", "darling"],
    roles: [pendingRole],
  },
];
