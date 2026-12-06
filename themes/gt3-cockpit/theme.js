// Porsche 911 GT3 Cockpit Theme - Icon Pack
// Motorsport-inspired styling with Racing Yellow / Guards Red accents

const offs = [];

// Icon pack: only overrides the icons named here; everything else keeps the app defaults.
offs.push(
  LastWave.ui.registerIconPack({
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/></svg>',
    shuffle: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/></svg>',
    volumeHigh: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>',
    volumeLow: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z"/></svg>',
    volumeMute: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>',
    headphones: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c-4.97 0-9 4.03-9 9v7c0 1.1.9 2 2 2h4v-8H5v-1c0-3.87 3.13-7 7-7s7 3.13 7 7v1h-4v8h4c1.1 0 2-.9 2-2v-7c0-4.97-4.03-9-9-9z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    eq: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 20h4V4h-4v16zm-6 0h4v-8H4v8zM16 9v11h4V9h-4z"/></svg>',
    lyrics: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z"/></svg>',
    library: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-1 9H9V9h10v2zm-4 4H9v-2h6v2zm4-8H9V5h10v2z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27C15.41 12.44 16 10.82 16 9 16 6.24 13.76 4 11 4S6 6.24 6 9s2.24 5 6 5c1.82 0 3.46-.59 4.75-1.57l.27.27v.79l4.25 4.25c.41.41 1.14.41 1.55 0l.02-.02c.41-.41.41-1.14 0-1.55L15.5 14zm-6 0C8.01 14 6 11.99 6 9.5S8.01 5 9.5 5 13 7.01 13 9.5 10.99 14 9.5 14z"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.16l-2.39 1.17c-.59-.34-1.26-.55-1.99-.55-.74 0-1.4.21-1.99.55l-2.39-1.17c-.22-.13-.47-.07-.59.16L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.74 15.42c-.12.22-.08.47.12.61l1.92 3.32c.12.22.37.29.59.16l2.39-1.17c.59.34 1.26.55 1.99.55.74 0 1.4-.21 1.99-.55l2.39 1.17c.22.13.47.07.59-.16l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>',
    queue: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 8h16v2H4V8zm0 3h16v2H4v-2zm0 3h10v2H4v-2z"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'
  }, pluginId)
);

// Sidebar entry that opens the theme's info page
offs.push(
  LastWave.ui.registerSidebarItem(
    { id: 'gt3-nav', label: 'GT3 Cockpit', route: '/app/gt3-page', icon: 'headphones' },
    pluginId
  )
);

// Info page describing the two variants
offs.push(
  LastWave.ui.registerCustomApp({
    id: 'gt3-page',
    route: '/app/gt3-page',
    title: 'GT3 Cockpit',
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
  }, pluginId)
);

// Cleanup function
return () => {
  offs.forEach(off => {
    try { off(); } catch (e) { /* ignore */ }
  });
};
