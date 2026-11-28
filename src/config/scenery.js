/**
 * Deterministic Background Scenery & Weather Particle Pools.
 */
/* ---------------------------------------------------------
         5. DETERMINISTIC BACKGROUND SCENERY & WEATHER ARRAYS
         --------------------------------------------------------- */
      const SKY_STARS = Array.from({ length: 85 }, (_, i) => ({
        x: (i * 197 + 43) % 2400,
        y: (i * 79 + 19) % 420,
        s: i % 5 === 0 ? 2.5 : 1.5,
        ph: i * 0.63,
      }));

      const DATA_CENTER_TOWERS = [];
      (function buildDataCenterSkyline() {
        const types = ['rack', 'disk', 'raid', 'switch'];
        const accents = ['#38bdf8', '#34d399', '#facc15', '#818cf8'];
        let xCursor = -40;
        let idx = 0;
        while (xCursor < 7800) {
          const w = 52 + ((idx * 23) % 46);
          const h = 110 + ((idx * 53) % 165);
          DATA_CENTER_TOWERS.push({
            x: xCursor,
            w,
            h,
            type: types[idx % types.length],
            ledSeed: (idx * 17) % 19,
            accent: accents[idx % accents.length],
          });
          xCursor += w + 16 + ((idx * 13) % 28);
          idx++;
        }
      })();

      const BINARY_PACKETS = Array.from({ length: 34 }, (_, i) => ({
        x: (i * 67) % 2200,
        speed: 0.9 + (i % 4) * 0.35,
        wire: i % 3,
        col: i % 3 === 1 ? '#34d399' : '#38bdf8',
        bit: i % 2 === 0 ? '1' : '0',
      }));

      const STORM_RAIN = Array.from({ length: 90 }, () => ({
        x: Math.random() * 1800,
        y: Math.random() * 900,
        len: 14 + Math.random() * 18,
        spd: 11 + Math.random() * 6,
      }));

export { SKY_STARS, DATA_CENTER_TOWERS, BINARY_PACKETS, STORM_RAIN };
