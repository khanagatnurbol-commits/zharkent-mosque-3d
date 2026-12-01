// Camera keyframes in km (x east, y up, z south). Real DEM of Belzhailau.
export const SHOTS = {
  dawn:    {sec: 7.2, sun: [40, 5, -12], light: 0.85, fog: '#e8c9a8', density: 0.03, sky: 'dawn',
            keys: [{pos: [-16, 4.6, -15], look: [8, 2.4, -2]}, {pos: [-9, 4.2, -11], look: [10, 2.4, -1]}]},
  descend: {sec: 8.6, sun: [-25, 14, 18], light: 1.0, fog: '#bccbd8', density: 0.022, sky: 'day',
            keys: [{pos: [-4.5, 30, 3.5], look: [-4.5, 0, 1.4], fov: 45}, {pos: [-4.5, 6.5, 10], look: [-4.0, 1.4, -3]}, {pos: [-3.8, 2.9, 6.5], look: [-2.5, 1.7, -6]}]},
  gorge:   {sec: 9.6, sun: [-25, 12, 18], light: 0.95, fog: '#bccbd8', density: 0.03, sky: 'day', trench: true,
            keys: [{pos: [-8.5, 3.6, 4.5], look: [-3.5, 1.4, -2.5]}, {pos: [-0.5, 3.4, 4.0], look: [-3.5, 1.4, -2.5]}]},
  gorge2:  {sec: 10.4, sun: [-25, 12, 18], light: 0.95, fog: '#bccbd8', density: 0.03, sky: 'day', trench: true,
            keys: [{pos: [-3.5, 3.0, 3.5], look: [-3.5, 1.3, -3]}, {pos: [-3.6, 2.6, 0.8], look: [-3.4, 1.4, -5]}]},
  tactic:  {sec: 8.0, sun: [-25, 14, 18], light: 0.9, fog: '#bccbd8', density: 0.02, sky: 'day', trench: true, arrows: 'battle',
            keys: [{pos: [-4.5, 11, 9], look: [-3.5, 1.2, -2.5], fov: 45}, {pos: [-2.5, 9.5, 7], look: [-3.5, 1.2, -3], fov: 45}]},
  fog:     {sec: 12.4, sun: [-25, 10, 18], light: 0.7, fog: '#c8c6be', density: 0.12, sky: 'fog',
            keys: [{pos: [-6, 2.4, 3.5], look: [-3, 1.6, -6]}, {pos: [-4.6, 2.3, 0.8], look: [-2.5, 1.7, -8]}]},
  victory: {sec: 6.2, sun: [-40, 4, 6], light: 1.0, fog: '#e9c79c', density: 0.028, sky: 'gold', arrows: 'victory',
            keys: [{pos: [-20, 5.5, 12], look: [-2, 1.6, -3]}, {pos: [-13, 5.0, 15], look: [-1, 1.6, -4]}]},
  meadow:  {sec: 9.2, sun: [-25, 16, 18], light: 1.05, fog: '#c4d3de', density: 0.02, sky: 'day',
            keys: [{pos: [-12, 3.6, -19], look: [-4, 2.0, -21]}, {pos: [-9, 3.4, -16.5], look: [-2, 2.0, -20]}]},
  finale:  {sec: 16.5, sun: [-40, 3.5, 2], light: 0.95, fog: '#e7b88d', density: 0.03, sky: 'sunset',
            keys: [{pos: [-22, 6, -1], look: [10, 2.4, -5]}, {pos: [-15, 5.4, -1.5], look: [10, 2.4, -5]}]},
};
export const PATHS = {
  trench: [[-5.6, -2.2], [-4.6, -2.35], [-3.6, -2.5], [-2.6, -2.55], [-1.7, -2.7]],
  battle: [
    {color: '#d9443a', pts: [[-3.2, -12], [-3.4, -8], [-3.5, -5], [-3.5, -3.0]], t: [0.05, 0.55]},
    {color: '#4aa3ff', pts: [[1.5, -1.0], [0, -2.0], [-1.6, -3.2], [-3.0, -3.6]], t: [0.45, 0.85]},
  ],
  victory: [
    {color: '#f2c14e', pts: [[-21, 6], [-15, 4], [-10, 1.5], [-6, -1.5]], t: [0.0, 0.6]},
    {color: '#d9443a', pts: [[-3.5, -3.5], [-3.2, -8], [-2.5, -14], [-1, -20]], t: [0.35, 1.0]},
  ],
};
