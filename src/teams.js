export const leaders = {
  imee: { name: "Imee Sanchez", initials: "IS", photo: "/assets/leaders/imee.webp" },
  kryssel: { name: "Kryssel Rimpillo", initials: "KR", photo: "/assets/leaders/kryssel.webp" },
  mark: { name: "Mark Navarro", initials: "MN", photo: "/assets/leaders/mark.webp" },
  rizze: { name: "Rizze Panit", initials: "RP", photo: "/assets/leaders/rizze.webp" },
  reynald: { name: "Reynald Acosta", initials: "RA", photo: "/assets/leaders/reynald.webp" },
  kristine: { name: "Kristine Balcita", initials: "KB", photo: "/assets/leaders/kristine.webp" },
  janine: { name: "Janine Munar", initials: "JM", photo: "/assets/leaders/janine.webp" },
  rjay: { name: "R-Jay Dela Cruz", initials: "RD", photo: "/assets/leaders/rjay.webp" },
  evette: { name: "Evette Radaza", initials: "ER", photo: "/assets/leaders/evette.jpg" },
  jm: { name: "John Mark Galano", initials: "JM", photo: "/assets/leaders/john-mark.webp" },
  darling: { name: "Darling Martinez", initials: "DM", photo: "/assets/leaders/darling.webp" },
};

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

const programRoleDetails = {
  "Program Coordinator": [
    "Write the announcement script and update and finalize the program.",
    "Coordinate the program with PA, Multimedia, Worship, and GR.",
  ],
  Timer: ["Monitor the time of each program segment."],
  "Tithe Box Runner": [
    "Assist in collecting and bringing the tithe box during the offering.",
    "Handle the tithe box properly and safely.",
  ],
  Hosts: ["Welcome and engage the congregation."],
  "Lounge / Pre-Service Facilitator": [
    "Facilitate activities and interactions in the lounge before the service.",
    "Help create a welcoming and engaging atmosphere while people wait.",
  ],
  "Exhorter Liaison": [
    "Coordinate with the exhorter about their assigned part.",
    "Share reminders, instructions, and program updates for smooth transitions.",
  ],
};

const grRoleDetails = {
  Elements: [
    "Lord’s Supper: Prepare the bread and juice and distribute them to the congregation. Collect and wash the cups, then pack and organize all materials used.",
    "Tithes and Offerings (TO) Envelopes: Prepare the envelopes and distribute them by row or designated area.",
    "Handouts: Prepare, print, cut, and fold handouts or other printed materials, then distribute them to the congregation.",
  ],
  Ushering: [
    "Welcome and guide people to their seats or designated areas.",
    "Help keep seating organized.",
    "Help manage the movement of people during services.",
  ],
  "Greeters (Stationary)": [
    "Station yourselves at designated entrances or areas.",
    "Welcome people with a warm and friendly greeting.",
    "Make everyone feel welcomed and valued as they enter the church.",
  ],
  "Information Table": [
    "Welcome and assist guests and VIPs.",
    "Provide information and directions.",
    "Help guests fill out the visitor information form or registration list.",
  ],
  "Parking Attendant / Security": [
    "Guide vehicles to their designated parking spaces.",
    "Keep parking organized and traffic flowing smoothly.",
    "Assist with traffic management within the parking area.",
    "Help ensure the safety and security of people and vehicles.",
  ],
};

// Youth assignments stay distinct from the Sunday ministry roles in saved sign-ups.
const youthGroups = [
  { name: "GR", code: "GR", roles: {
    Ushers: ["Help attendees find seats and maintain order during the program."],
    Greeters: ["Welcome youth and guests warmly."],
    Elements: ["Prepare and distribute communion elements when needed."],
    Registration: ["Record youth attendance and write name tags."],
    "Guest Assistance": ["Assist first-time visitors and guide them throughout the event."],
  } },
  { name: "Program", code: "PR", roles: {
    "Program Coordination": ["Oversee and coordinate the overall flow of Youth Night."],
    "Program Checklist": ["Prepare and monitor the checklist of materials and activities."],
    "Host Script": ["Prepare scripts and program guides for the hosts."],
    "Handout Preparation": ["Create and prepare handouts for preaching and cell group discussions."],
    "Speaker Coordination": ["Coordinate the topic, materials, and other needs with the speaker."],
    Timer: ["Monitor the program schedule and allotted time."],
    "Activity Preparation": ["Prepare games and other interactive activities."],
    "Team Coordination": ["Communicate assignments and requirements with the other teams."],
    "Checklist Overseer": ["Ask John Mark Galano or Darling Martinez to confirm the duties for Checklist Overseer."],
  } },
  { name: "Multimedia", code: "MM", roles: {
    Camera: ["Film worship, hosting, announcements, and the sermon."],
    Soundman: ["Handle sound for worship, service elements, and the sermon."],
    "Stage Crew": ["Set the table, organize cables, and hand out microphones.", "Keep the stage clean and orderly."],
    "ProPresenter Operator": ["Run Friday slides for worship, service elements, and the Word.", "Prepare the slides on Thursday for Youth Night."],
    "Teleprompter Operator": ["Cue worship, hosting, tithes, the Lord’s Supper, and the Word on the teleprompter."],
    Spotlight: ["Operate the spotlight for worship, hosting, tithes, the Lord’s Supper, and the Word."],
    "House Lights": ["Ask John Mark Galano or Darling Martinez to confirm the duties for House Lights."],
    "Video Editor": ["Edit sermon jams, Friendster Night highlights, Speaker’s Spices, and video ads."],
    "ATEM Operator": ["Operate ATEM from First 5 through worship, announcements, service elements, and the sermon."],
    "Documentation Team": ["Shoot videos and take photos for posting."],
    "Social Media Content Creator": ["Create promotional content and engage youth online."],
  } },
  { name: "Food", code: "FD", roles: {
    "Food Server": [], Dishwasher: [], Cook: [],
  } },
  { name: "Facilities", code: "FC", roles: {
    "CR Cleaner": [], "Garbage Collector": [], "Chair Setup": [], "Chair Pack-up": [], "Floor Mopping": [],
  } },
  { name: "Worship", code: "WT", roles: {
    Drummer: [], Singer: [], "Guitarist (Acoustic / Electric)": [], Keyboardist: [], Bassist: [], Dancer: [], "Drama Artist": [],
  } },
];
const youthRoleGroups = youthGroups.map(({ name, code, roles }) => ({
  name, code, roles: Object.keys(roles).map((role) => `${name} - ${role}`),
}));
const youthRoleDetails = Object.fromEntries(youthGroups.flatMap(({ name, roles }) =>
  Object.entries(roles).map(([role, notes]) => [`${name} - ${role}`, notes.length ? notes : [
    `Ask John Mark Galano or Darling Martinez to confirm the duties and schedule for ${role}.`,
  ]]),
));

export const teams = [
  {
    id: "worship", name: "Worship / Music", leaders: ["imee", "kryssel"],
    roles: ["Bass", "Drums", "Keyboard", "Rhythm", "Lead", "Vocals", "Lyricists"],
  },
  {
    id: "facilities", name: "Facilities", leaders: ["mark", "rizze"],
    roles: ["CR Maintainers", "Trash Facilitators", "Chair Packers", "Mop Specialist", "Security Guard", "Custodian"],
  },
  {
    id: "multimedia", name: "Multimedia", leaders: ["rizze"],
    roles: Object.keys(multimediaRoleDetails), roleDetails: multimediaRoleDetails,
  },
  {
    id: "program", name: "Program", leaders: ["reynald"],
    roles: Object.keys(programRoleDetails), roleDetails: programRoleDetails,
  },
  {
    id: "food-beverage", name: "Hospitality", leaders: ["kristine"],
    roles: ["Cook", "Dishwasher", "Food Prep"],
  },
  {
    id: "kids", name: "Kids", leaders: ["janine"],
    roles: ["Teacher", "Assistant Teacher", "Others"],
  },
  {
    id: "gr", name: "GR", leaders: ["rjay", "evette"],
    roles: Object.keys(grRoleDetails), roleDetails: grRoleDetails,
  },
  {
    id: "youth", name: "Youth", leaders: ["jm", "darling"],
    roles: Object.keys(youthRoleDetails), roleDetails: youthRoleDetails, roleGroups: youthRoleGroups,
  },
];
