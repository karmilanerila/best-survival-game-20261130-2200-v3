// FROSTFALL tuning: every number that shapes difficulty lives here.
export const WORLD_W = 2400;
export const WORLD_H = 1700;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const DAY_LEN = 120; // seconds of daylight
export const DUSK_LEN = 15;
export const NIGHT_LEN = 75;
export const DAWN_LEN = 15;
export const CYCLE_LEN = DAY_LEN + DUSK_LEN + NIGHT_LEN + DAWN_LEN;

export const PLAYER_SPEED = 215;
export const PLAYER_RADIUS = 16;

export const HEAT_DRAIN_DAY = 0.85;
export const HEAT_DRAIN_NIGHT = 1.7;
export const HEAT_DRAIN_BLIZZARD = 2.8;
export const HEAT_NEAR_FIRE = 11;
export const FIRE_RADIUS = 150;
export const WINDBREAK_RADIUS = 190;
export const HUNGER_DRAIN = 0.55;
export const COLD_HP_DRAIN = 2.2;
export const STARVE_HP_DRAIN = 1.1;

export const FIRE_START_FUEL = 55;
export const FIRE_FUEL_BURN = 0.55; // fuel per second while lit
export const STOKE_WOOD = 1;
export const STOKE_FUEL = 32;

export const TREE_HITS = 3;
export const ROCK_HITS = 3;
export const BUSH_FOOD = 3;
export const BUSH_REGROW = 60;
export const HOLE_FOOD = 3;
export const HOLE_CHANNEL = 2.5;
export const HOLE_COOLDOWN = 30;
export const WOLF_MEAT = 2;

export const WINDBREAK_COST_WOOD = 4;
export const PYRE_COST_WOOD = 8;
export const PYRE_COST_STONE = 4;
export const LIGHT_COST_WOOD = 3;

export const WOLF_HP = 100;
export const HATCHET_DAMAGE = 34;
export const HATCHET_RANGE = 62;
export const HATCHET_ARC = 1.15;
export const WOLF_BITE = 8;
export const WOLF_SPEED = 150;
export const WOLF_STALK_SPEED = 70;

export const FLARE_COST_WOOD = 1;
export const FLARE_RADIUS = 170;
export const FLARE_TIME = 6;

export const INTERACT_RANGE = 70;
export const BUILD_CAMP_RANGE = 320;
export const PYRE_SITE = { x: 2050, y: 300 };
export const CAMP = { x: 1200, y: 1150 };
export const LAKE = { x: 520, y: 480, rx: 330, ry: 210 };
