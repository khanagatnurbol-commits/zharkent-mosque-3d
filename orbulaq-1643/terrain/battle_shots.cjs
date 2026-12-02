// Battle shots on the real DEM. Camera keys: metres relative to SITE, y = metres above ground.
const SITE = [-2.0, -14.2];
const SHOTS = {
  hook:    {sec: 7.2, scene: 'hook', site: SITE, sky: 'dawn', sun: [-30, 3.5, -18], sunCol: '#ffc996', light: 0.85, fog: '#e6c3a2', density: 0.11, lod: 0.3, cull: 4, shadowC: [-400, -400], shadowR: 900,
            keys: [{pos: [118, 10, 118], look: [-600, 0, -600], fov: 28}, {pos: [130, 11, 130], look: [-560, 0, -560], fov: 25}]},
  volley:  {sec: 10.4, scene: 'volley', site: SITE, sky: 'day', sun: [-20, 14, 12], light: 1.0, fog: '#c4ccd2', density: 0.16, lod: 0.32, cull: 3, shadowC: [-300, -300], shadowR: 700,
            keys: [{pos: [50, 19, 62], look: [-600, 0, -600], fov: 40}, {pos: [28, 13, 38], look: [-450, 0, -450], fov: 40}]},
  smoke:   {sec: 12.4, scene: 'smoke', site: SITE, sky: 'smoke', sun: [-20, 8, 12], sunCol: '#e8d7bf', light: 0.75, fog: '#9c978d', density: 0.35, lod: 0.3, cull: 2.2, wind: [-6, -6], dustC: [.55, .52, .47], shadowC: [-300, -300], shadowR: 700,
            keys: [{pos: [80, 24, 90], look: [-650, 0, -650], fov: 42}, {pos: [50, 16, 55], look: [-600, 0, -600], fov: 38}]},
  victory: {sec: 6.2, scene: 'victory', site: SITE, sky: 'gold', sun: [-40, 7, 22], sunCol: '#ffcf96', light: 1.0, fog: '#e5c39b', density: 0.07, lod: 0.3, cull: 5, shadowC: [-500, -850], shadowR: 900,
            keys: [{pos: [110, 42, -140], look: [-650, 40, -900], fov: 44}, {pos: [70, 52, -200], look: [-620, 40, -940], fov: 42}]},
};
module.exports = {SHOTS};
