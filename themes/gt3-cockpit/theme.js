// Porsche 911 GT3 Cockpit Theme - Icon Pack
// Motorsport-inspired styling with Racing Yellow / Guards Red accents

const offs = [];

// Porsche GT3 badge icon (inspired by Porsche crest)
offs.push(
  LastWave.ui.registerIconPack({
    'play': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    'pause': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',
    'next': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6h5l4-4v12l-4-4H4V6zm12 0h5v4l-4 4v6h5v4h-5v4h-2V6z"/></svg>',
    'prev': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 6H9l4-4v12l4-4h11V6z"/></svg>',
    'shuffle': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 4V1l4 4-4 4V6zm-6.8 9.6c1.4-1.2 2.7-2.5 4-4v4l4-4v2c-2.7 2.7-5 5-1 6.6 1.1-.7 2.1-1.5 3.2-2.3.9-.7 1.5-1 .9-1.7-.6-.7-1.5-.4-2 .1-.8.8-1.7 1.7-2.4 2.5-.7.8-1.2 1.5-1.5 1.8-.3.3-.3.6 0 .9.3.3.8.3 1 .1.4-.2.9-.6 1.4-1 .7-.6 1.3-1.1 1.9-1.6.6-.5 1.1-1 .1-.3-.8-.7-1.5-1.5-2-2-.6-.8-.9-1.3-.4-2z"/></svg>',
    'volumeHigh': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 5l-2-2h-3v14h3l2 2V5zm8 5c0-2.2-1.2-4.1-3-5v2c1.9.9 3 2.9 3 5s-1.1 4.1-3 5v2c1.8-1 3-2.9 3-5z"/></svg>',
    'volumeLow': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11 5l-2-2H6v14h3l2 2V5zm8 5c0-2.2-1.2-4.1-3-5v2c1.9.9 3 2.9 3 5s-1.1 4.1-3 5v2c1.8-1 3-2.9 3-5z"/></svg>',
    'volumeMute': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 5v14h2v-2h4v-2h2v-6h-2V5h-2zM9 9l5-5v10l-5-5z"/></svg>',
    'headphones': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c5.5 0 10 4.5 10 10v2c0 .5.4 1 1 1v2h-2v-2c0-3.9-3.1-7-7-7v2c2.8 0 5 2.2 5 5v2h-2v-2c0-2.2-1.8-4-4-4s-4 1.8-4 4v2H5v2h2v-5c0-4.4 3.6-8 8-8z"/></svg>',
    'heart': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    'eq': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h2V9H3zm14 0v6h2V9h-2zm-6 0v6h2V9h-2zm-8 0v6h2V9H5zm10 0v6h2V9h-2z"/></svg>',
    'lyrics': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-9h2v6h-2zm0 8h2v2h-2z"/></svg>',
    'library': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6h16c1.1 0 2 .9 2 2v2H4V8c0-1.1.9-2 2-2zm0 4h16c1.1 0 2 .9 2 2v2H4v-2c0-1.1.9-2 2-2zM4 14h16c1.1 0 2 .9 2 2v2h-4v-2h8v-2H4v2c0 1.1.9 2 2 2z"/></svg>',
    'search': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.44 16 10.82 16 9 16 6.24 13.76 4 11 4S6 6.24 6 9s2.24 5 6 5c1.82 0 3.46-.59 4.75-1.57l.27.27v.79l4.25 4.25c.41.41 1.14.41 1.55 0l.02-.02c.41-.41.41-1.14 0-1.55L15.5 14zm-6 0C8.01 14 6 11.99 6 9.5S8.01 5 9.5 5 13 7.01 13 9.5 10.99 14 9.5 14z"/></svg>',
    'settings': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.16l-2.39 1.17c-.59-.34-1.26-.55-1.99-.55-.74 0-1.4.21-1.99.55l-2.39-1.17c-.22-.13-.47-.07-.59.16L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.74 15.42c-.12.22-.08.47.12.61l1.92 3.32c.12.22.37.29.59.16l2.39-1.17c.59.34 1.26.55 1.99.55.74 0 1.4-.21 1.99-.55l2.39 1.17c.22.13.47.07.59-.16l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>',
    'queue': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 8h16v2H4V8zm0 3h16v2H4v-2zm0 3h10v2H4v-2z"/></svg>',
    'close': '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'
  }, pluginId);
}

// Register sidebar items for theme customization
const gt3NavItems = [
  { id: 'gt3-cockpit', label: 'GT3 Cockpit', route: '/app/gt3-cockpit', icon: 'headphones' }
];

for (const item of gt3NavItems) {
  offs.push(LastWave.ui.registerSidebarItem(item, pluginId));
}

// Custom settings panel for variant selection
offs.push(LastWave.ui.registerCustomApp({
  id: 'gt3-cockpit',
  route: '/app/gt3-cockpit',
  title: 'GT3 Cockpit Settings',
  mount(container) {
    container.style.cssText = 'padding: 24px; color: var(--lw-text-primary); font-family: system-ui, sans-serif;';
    container.innerHTML = `
      <h2 style="margin: 0 0 16px 0; color: var(--lw-accent);">Porsche 911 GT3 Cockpit</h2>
      <p style="color: var(--lw-text-secondary); margin: 0 0 24px 0; line-height: 1.6;">
        A motorsport-inspired theme featuring Racing Yellow and Guards Red accents,
        machined aluminum UI elements, and tachometer-style progress indicators.
      </p>
      <div style="display: flex; gap: 16px; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 200px; padding: 16px; background: var(--lw-surface-raised); border-radius: 12px; border: 1px solid var(--lw-outline);">
          <h3 style="margin: 0 0 8px 0; font-size: 14px; color: var(--lw-text-secondary);">GT3 Night</h3>
          <p style="margin: 0; color: var(--lw-text-tertiary); font-size: 13px;">Carbon fiber black base with Racing Yellow accents</p>
        </div>
        <div style="flex: 1; min-width: 200px; padding: 16px; background: var(--lw-surface-raised); border-radius: 12px; border: 1px solid var(--lw-outline);">
          <h3 style="margin: 0 0 8px 0; font-size: 14px; color: var(--lw-text-secondary);">GT3 Touring Chalk</h3>
          <p style="margin: 0; color: var(--lw-text-tertiary); font-size: 13px;">Porsche Chalk base with Guards Red accents</p>
        </div>
      </div>
    `;
    return () => { container.innerHTML = ''; };
  }
}, pluginId);

// Cleanup function
return () => {
  offs.forEach(off => {
    try { off(); } catch (e) { /* ignore */ }
  });
};