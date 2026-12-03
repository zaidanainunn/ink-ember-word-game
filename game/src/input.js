// INK & EMBER — keyboard + mouse input. Keys type letters, Enter casts,
// Backspace undoes, R redraws the rack, H toggles the hint, 1-3 pick a rune
// on the draft screen. Clicks are resolved against the zones the renderer
// records on the world each frame.
export function attachInput(canvas, dispatch) {
  canvas.setAttribute('tabindex', '0');
  canvas.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    // Tab and function keys must keep their browser meaning (focus, devtools).
    if (e.key === 'Tab' || (e.key.length > 1 && e.key.startsWith('F'))) return;
    dispatch({ type: 'key', key: e.key });
    e.preventDefault();
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    dispatch({ type: 'click', x, y });
  });
  canvas.focus();
}
