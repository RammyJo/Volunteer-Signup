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

const multimediaRoleDetails = {
  Camera: [
    "Film worship and the sermon.",
    "Cover hosting, announcements, tithes, and the Lord’s Supper.",
  ],
  Soundman: [
    "Mix in-room sound for worship.",
    "Keep microphones and audio levels clear through the service elements and sermon.",
  ],
  "Stage Crew": [
    "Set the stage table, organize cables, and hand out microphones.",
    "Keep the stage clean and orderly during the service.",
  ],
  "ProPresenter Operator": [
    "Run Sunday slides for worship, service elements, and the sermon.",
    "Run slides for Praise and Prayer, Life Class, Youth Night, and Soaking.",
    "Prepare slides on Saturday night for Sunday, Sunday afternoon for Praise and Prayer, and Friday for Youth Night.",
  ],
  "Teleprompter Operator": [
    "Run the teleprompter on Sundays and at Praise and Prayer and Youth Night.",
    "Cue worship, hosting, tithes, the Lord’s Supper, and the sermon.",
  ],
  Spotlight: [
    "Operate the spotlight for worship, hosting, tithes, the Lord’s Supper, and the sermon.",
  ],
  "House Lights": [
    "Ask Rizze Panit to confirm the duties and schedule for House Lights.",
  ],
  "Online Audio Mixing": [
    "Ask Rizze Panit to confirm the duties and schedule for Online Audio Mixing.",
  ],
  "Setup and Pack-up": [
    "On Sundays, set up YouTube, the kiosk, café TV, respite media audio and video, and ambient music.",
    "For Praise and Prayer, set up and pack the audio, LED, cables, and teleprompter.",
    "For Water Baptism, set up and pack the audio and LED equipment.",
    "For Life Class, set up audio and video.",
  ],
  "Video Editor": [
    "Edit sermon jams and video ads.",
    "Create highlights for Water Baptism, Friendster Night, Encounter, Pastor’s Spices, and other events.",
  ],
  "ATEM Operator": [
    "Switch camera feeds from First 5 through worship, announcements, service elements, and the sermon.",
  ],
  "Documentation Team": [
    "Document Sunday services, Water Baptism, and Friendster events.",
  ],
  "PTZ Camera Operator": [
    "Ask Rizze Panit to confirm the duties and schedule for PTZ Camera Operator.",
  ],
  "Social Media Content Creator": [
    "Ask Rizze Panit to confirm the duties and schedule for Social Media Content Creator.",
  ],
};

export const teams = [
  {
    id: "worship", name: "Worship / Music", leaders: ["imee", "kryssel"],
    roles: ["Bass", "Drums", "Keyboard", "Rhythm", "Lead", "Vocals", "Lyricists"],
  },
  {
    id: "facilities", name: "Facilities", leaders: ["mark", "rizze"],
    roles: ["CR Maintainers", "Trash Facilitators", "Chair Packers", "Mop Specialist"],
  },
  {
    id: "multimedia", name: "Multimedia", leaders: ["rizze"],
    roles: Object.keys(multimediaRoleDetails), roleDetails: multimediaRoleDetails,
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
