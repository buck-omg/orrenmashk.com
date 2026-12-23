// Opens the 3D site model when a visitor asks for it. The viewer and model stay unloaded until then.
const box = document.getElementById('model'), go = box.querySelector('button'), tools = document.querySelector('.tools'), say = document.getElementById('model-say');
go.hidden = false;
go.addEventListener('click', async () => {
  go.disabled = true; go.textContent = 'Loading the model';
  try {
    const view = await (await import('./viewer.js')).open(box, box.dataset.src, innerWidth < 700);
    go.remove(); box.classList.add('on'); tools.hidden = false;
    say.textContent = 'Drag to turn. Use the buttons to change the view or zoom.';
    tools.querySelector('button').focus({ preventScroll: true });
    tools.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.z) return view.zoom(+b.dataset.z);
      view.show(b.dataset.v);
      tools.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b));
    });
    box.view = view;
  } catch (e) {
    console.error(e); go.disabled = false; go.textContent = 'Open the 3D model';
    say.textContent = 'The model could not load in this browser. The picture shows the same site.';
  }
});
