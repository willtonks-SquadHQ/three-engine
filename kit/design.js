// Runs a design (designs/<id>/scene.js) full screen. A design's default export is build(api) as in kit.js's mount:
// set the scene up in the body, return frame(dt, t) to move it. api also carries the page's palette.
import { mount, cssColour } from './kit.js';

export function runDesign(build, options = {}) {
  const host = document.querySelector('[data-three-scene]');
  const made = mount(host, (api) => {
    api.palette = {};
    ['stage', 'ink', 'accent', 'accent-2', 'paper', 'metal', 'glass'].forEach((n) => { api.palette[n.replace('-2', '2')] = cssColour('--' + n); });
    api.options = options;
    return build(api);
  });
  if (!made) return;
  // Thumbnails wait until the build (and anything it loads) has finished, then a moment more to settle
  // (tools/thumbs.py reads data-ready). A design that loads assets without returning a promise can set
  // api.ready itself to a promise that settles when they are in.
  Promise.resolve(made.api.ready).then(() => {
    setTimeout(() => { document.documentElement.dataset.ready = '1'; }, location.hash === '#thumb' ? 1500 : 0);
  });
}
