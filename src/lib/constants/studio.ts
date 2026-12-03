export const VIRAL_FRAMEWORKS = [
  {
    id: "fw-curiosity-gap",
    name: "Curiosity Gap",
    summary: "Highlight a surprising tension between what viewers assume and what actually happened.",
    structure: ["Counter-intuitive premise", "Stakes & context", "Progressive clues", "Payoff explanation"]
  },
  {
    id: "fw-unexpected-discovery",
    name: "Unexpected Discovery",
    summary: "Anchor the video around a specific document, archive, artifact, or experiment that changed consensus.",
    structure: ["Discovery moment", "Why it shouldn't exist", "Investigation", "Broader implication"]
  },
  {
    id: "fw-before-after",
    name: "Before and After",
    summary: "Contrast an initial baseline state with a dramatic transformation and unpack the mechanism.",
    structure: ["Baseline struggle", "Turning point", "Step-by-step shift", "Measured outcome"]
  },
  {
    id: "fw-mystery-reveal",
    name: "Mystery Reveal",
    summary: "Open an unanswered question in the first 15 seconds and resolve partial clues every 90 seconds.",
    structure: ["Unexplained event", "Competing theories", "Elimination", "Final reveal"]
  },
  {
    id: "fw-contrarian",
    name: "Contrarian Perspective",
    summary: "Challenge conventional wisdom using verifiable evidence and clear reasoning.",
    structure: ["Common belief", "Where it breaks down", "Evidence walk-through", "Better mental model"]
  },
  {
    id: "fw-transformation",
    name: "Transformation",
    summary: "Follow a chronological arc of adaptation, reinvention, or system overhaul.",
    structure: ["Starting constraint", "Catalyst", "Execution phases", "New equilibrium"]
  },
  {
    id: "fw-countdown",
    name: "Countdown",
    summary: "Rank items by escalating impact so the final entry delivers the strongest narrative payoff.",
    structure: ["Framing criteria", "Escalating entries", "Mid-list pattern interrupt", "Top entry deep dive"]
  },
  {
    id: "fw-documentary",
    name: "Documentary Storytelling",
    summary: "Narrative journalism style balancing human stakes, chronology, and visual immersion.",
    structure: ["Cold open", "Historical/contextual setup", "Rising tension", "Climax & aftermath"]
  },
  {
    id: "fw-educational",
    name: "Educational Storytelling",
    summary: "Teach a complex mechanism through concrete analogies and visual cause-and-effect.",
    structure: ["Relatable question", "Core mechanism", "Real-world example", "Actionable takeaway"]
  },
  {
    id: "fw-problem-solution",
    name: "Problem and Solution",
    summary: "Diagnose an urgent viewer pain point and walk through a repeatable solution.",
    structure: ["Pain point recognition", "Root cause", "Structured solution", "Next step CTA"]
  }
];

export const STORY_STRUCTURES = [
  { id: "three-act", name: "Three-Act Structure", beats: ["Setup & Hook (0-15%)", "Confrontation & Escalation (15-75%)", "Climax & Resolution (75-100%)"] },
  { id: "heros-journey", name: "Hero's Journey", beats: ["Ordinary World", "Call to Adventure", "Trials & Turning Point", "Return with Insight"] },
  { id: "problem-conflict-resolution", name: "Problem → Conflict → Resolution", beats: ["Core Problem", "Complicating Conflict", "Breakthrough & Resolution"] },
  { id: "mystery-investigation-reveal", name: "Mystery → Investigation → Reveal", beats: ["Central Mystery", "Clue-by-Clue Investigation", "Verified Reveal"] },
  { id: "documentary-format", name: "Documentary Format", beats: ["Cold Open", "Context & Stakes", "Chronological Chapters", "Reflection"] },
  { id: "listicle-format", name: "Listicle Format", beats: ["Premise & Criteria", "Numbered Points with Transitions", "Synthesis"] },
  { id: "explainer-format", name: "Explainer Format", beats: ["Why It Matters", "How It Works", "Common Misconceptions", "Summary"] },
  { id: "case-study", name: "Case Study", beats: ["Subject Profile", "Initial Challenge", "Strategy Executed", "Lessons Learned"] },
  { id: "timeline-storytelling", name: "Timeline Storytelling", beats: ["Origin Date", "Key Inflection Milestones", "Present-Day Impact"] }
];

export const EDITING_TEMPLATES = [
  { id: "doc", name: "Documentary", pacing: "8-14s per scene", transitions: "Cross dissolve, L-cut audio bridges", graphics: "Archival lower thirds, subtle map zooms" },
  { id: "explainer", name: "Explainer", pacing: "4-7s per visual beat", transitions: "Whip pan, clean slide", graphics: "Animated callouts, icon diagrams, kinetic text" },
  { id: "listicle", name: "Listicle", pacing: "5-9s per beat", transitions: "Number card wipe, whoosh cut", graphics: "Bold numbered badges, progress bar" },
  { id: "educational", name: "Educational", pacing: "6-10s per concept", transitions: "Match cut, zoom fade", graphics: "Annotated charts, step checklists" },
  { id: "historical", name: "Historical", pacing: "9-15s per beat", transitions: "Film burn / slow dissolve", graphics: "Date stamps, parchment quotes, route maps" },
  { id: "mystery", name: "Mystery", pacing: "5-8s tension cuts", transitions: "Hard J-cut, vignette dip", graphics: "Redacted highlight bars, evidence pins" },
  { id: "shorts", name: "YouTube Shorts", pacing: "1.5-3s rapid beats", transitions: "Hard punch-in, snap cut", graphics: "Centered kinetic captions, high-contrast keywords" }
];
