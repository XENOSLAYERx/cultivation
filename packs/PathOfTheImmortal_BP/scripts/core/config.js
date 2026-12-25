// Tunables. Server owners can edit this file; nothing here is required to be changed.
export const CONFIG = {
  /** Multiplies cultivation gained from every source. */
  cultivationRate: 1,
  /** Multiplies all mastery, sword intent, alchemy and body tempering experience. */
  masteryRate: 1,
  /** Free PvP outside duels. The vanilla pvp gamerule still applies. */
  openPvp: false,
  /** Most wild creatures of this add-on around one player, and in the whole world. */
  spawnCapPerPlayer: 7,
  spawnCapWorld: 40,
  /** Seconds between spawn attempts per player. */
  spawnInterval: 5,
  /** Most technique effect models alive at once. */
  fxCap: 36,
  /** Small wayside structures (shrines, camps, ruins) appear as players explore. */
  waysideStructures: true,
  /** Blocks from the world spawn to the starting village. */
  villageDistance: [56, 150],
  /** Blocks around Clearwater Village that always count as Mortal Territories, so a new player is never born among wolves. */
  cradleRadius: 300,
  /** Print diagnostics to the content log. */
  debug: false,
};
