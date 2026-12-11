/* Feature switches. Set any of these to false and reload to hide that feature.
   Turning one off never deletes anything: cards keep their images, links and layouts,
   and they come back if you switch the feature on again. */
window.STUDY_FEATURES = {
  symbolBar: true,    // quick symbol bar next to the card title
  images: true,       // paste or attach screenshots in sections (needs supabase-images-setup.sql once)
  duplicate: true,    // "Duplicate card" in the card menus
  templates: true,    // save a card's sections as a template, start new cards from it
  links: true,        // link related cards together
  quickAdd: true,     // Alt+N (Option+N on Mac) makes a new card in the current folder
  fromNotes: true,
  subsections: true,  // dropdowns inside a section, e.g. Drugs inside Pathophysiology
  reviewMode: true,  // a Review mode switch at the top of the sidebar: tap a class, folder or card to study it
  dragCards: true,    // drag cards onto a folder or class in the sidebar to move them    // turn pasted lecture notes into cards with your Claude chat (free)

  /* The symbol bar, in order. "text" is what gets typed into your notes.
     "draw" names a hand-drawn picture for the button (see js/symbols.js);
     symbols without one are shown in the handwriting font instead. */
  symbols: [
    { text: '↑', name: 'increased / up', draw: 'up' },
    { text: '↓', name: 'decreased / down', draw: 'down' },
    { text: '→', name: 'leads to', draw: 'right' },
    { text: '←', name: 'caused by', draw: 'left' },
    { text: '↔', name: 'no change / both ways', draw: 'both' },
    { text: 'Δ', name: 'change', draw: 'delta' },
    { text: '≈', name: 'about', draw: 'approx' },
    { text: '=', name: 'equals', draw: 'eq' },
    { text: '≠', name: 'not equal', draw: 'ne' },
    { text: '≥', name: 'greater than or equal', draw: 'ge' },
    { text: '≤', name: 'less than or equal', draw: 'le' },
    { text: '±', name: 'plus or minus', draw: 'pm' },
    { text: '°', name: 'degrees', draw: 'deg' },
    { text: 'µ', name: 'micro', draw: 'micro' },
    { text: '♀', name: 'female', draw: 'female' },
    { text: '♂', name: 'male', draw: 'male' },
    { text: '✓', name: 'check', draw: 'check' },
    { text: '✗', name: 'no / absent', draw: 'cross' },
    { text: '∴', name: 'therefore', draw: 'therefore' },
    { text: '~', name: 'approximately', draw: 'tilde' },
    { text: '♥', name: 'heart', draw: 'heart' }
  ]
};
