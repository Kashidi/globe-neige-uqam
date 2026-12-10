// ===== Shared sizes and settings =====
// Every file imports what it needs from here, so you change a value in one place.

// Globe
export const GLOBE_RADIUS = 18.5;
export const SNOW_RADIUS = 32.5 / 2;          // 16.25, matches the glass at ground height
export const GROUND_Y = -8.8;                 // top of the snow / where the glass meets the base

// Campus cut
export const CUT_RADIUS = SNOW_RADIUS - 0.1;  // tiny margin so nothing touches the glass
export const CUT_TOP_Y = -9.0 + 0.5;          // only cut below this height

// Metro
export const TRACK_RADIUS = 13.5;
export const TRACK_Y = -17.5;
export const WINDOW_Y = -16;                  // middle height of the window band
export const WALL_HEIGHT = 3.5;
export const WALL_Y = -15.75;
export const WALL_PIECES = [                  // degrees (from, to) of the wall pieces; gaps = windows
  [30, 90],
  [96, 174],
  [180, 264],
  [270, 340],
];

// Metro timing
export const GREEN_SECONDS = 4;    // time stopped with the green light
export const RED_SECONDS = 3;      // red light + jingle, then it leaves
export const NORMAL_SPEED = 0.3;   // radians per second (about 21 s per loop)
export const BRAKE_ZONE = 1.2;     // how far before the station it starts braking (radians)
export const MIN_SPEED = 0.03;     // slowest crawl speed while braking
export const ACCEL = 1.5;          // how quickly it gets back up to speed
export const JINGLE_URL = '/sounds/metroChime.mp3';
export const DING_URL = '/sounds/metroDing.mp3';
