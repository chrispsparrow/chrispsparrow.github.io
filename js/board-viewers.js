/* The 3D board viewers (home page and ground station page).
   Loads the self-hosted Google model-viewer (pinned v4.3.1), points its meshopt
   decoder at our own copy (its default decoder URL is a dead CDN path), and gives
   every <model-viewer data-board="..."> its model, poster and lighting:
     data-board="dogtooth"  the avionics board, exactly as before (js/board-look.js)
     data-board="manta"     the Manta ground station board: model, poster, alt
                            text and starting camera from js/manta-data.js,
                            lighting from MANTA_LOOK
       with data-camera="page"   the ground station page's viewer: its own
                            poster, field of view and zoom limits
                            (MANTA.model.page). js/manta.js moves its camera.
   The drag hint, RESET button, progress bar and wheel handling for every viewer
   are in js/main.js (AVIONICS 3D VIEWER). RESET goes back to the camera set
   here, because js/main.js reads it again when the model loads. No third-party
   CDN at runtime. */
import './vendor/model-viewer-4.3.1.min.js';
import { applyLookToModelViewer, MANTA_LOOK } from './board-look.js?v=2';
import { MANTA, siteUrl } from './manta-data.js?v=27';

await customElements.whenDefined('model-viewer');
const MV = customElements.get('model-viewer');
MV.meshoptDecoderLocation = new URL('./vendor/meshopt_decoder.js', import.meta.url).href;

for (const mv of document.querySelectorAll('model-viewer[data-board]')) {
  if (mv.dataset.board === 'manta' && mv.dataset.camera === 'page') {
    const page = MANTA.model.page;
    mv.setAttribute('field-of-view', page.fieldOfView);
    mv.setAttribute('min-camera-orbit', page.minOrbit);
    mv.setAttribute('max-camera-orbit', page.maxOrbit);
    mv.setAttribute('poster', siteUrl(page.poster));
  } else if (mv.dataset.board === 'manta') {
    const cam = MANTA.model.camera;
    mv.setAttribute('camera-orbit', cam.orbit);
    mv.setAttribute('camera-target', cam.target);
    mv.setAttribute('field-of-view', cam.fieldOfView);
    mv.setAttribute('min-camera-orbit', cam.minOrbit);
    mv.setAttribute('max-camera-orbit', cam.maxOrbit);
    mv.setAttribute('poster', siteUrl(MANTA.model.poster));
  }
  if (mv.dataset.board === 'manta') {
    // the ground station page's board can't be dragged on a phone (js/manta.js)
    const still = mv.dataset.camera === 'page' && window.matchMedia('(hover: none) and (pointer: coarse)').matches;
    mv.setAttribute('alt', still ? MANTA.model.page.altPhone : MANTA.model.alt);
    // model-viewer's own pan target is a hidden 8px dot in the middle of the
    // viewer that still catches the pointer, so a drag that starts dead center
    // does nothing. This stand-in looks the same and lets the pointer through.
    if (!mv.querySelector('[slot="pan-target"]')) {
      const dot = document.createElement('div');
      dot.slot = 'pan-target';
      dot.setAttribute('aria-hidden', 'true');
      dot.style.cssText = 'width:6px;height:6px;border-radius:6px;border:1px solid #fff;'
        + 'box-shadow:0 0 2px 1px rgba(0,0,0,0.8);pointer-events:none';
      mv.append(dot);
    }
    // The keyboard focus lands on model-viewer's inner element, which draws
    // the browser's own dark focus ring over ours. Hide that one, so only the
    // ring the site's CSS draws on the viewer (.kb-focus) shows.
    if (mv.shadowRoot && !mv.shadowRoot.querySelector('style[data-site]')) {
      const s = document.createElement('style');
      s.dataset.site = '';
      s.textContent = '.userInput:focus, .userInput:focus-visible { outline: none; }';
      mv.shadowRoot.append(s);
    }
    applyLookToModelViewer(mv, MANTA_LOOK, siteUrl(MANTA.model.src));
  } else {
    applyLookToModelViewer(mv);
  }
}
