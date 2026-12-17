// Elite Redux 2.65 save: one copy of 20 sections spread over the first 28 sectors (not two blocks
// of 14). Sections 0-1 hold the player, 2-7 the party and the bag, 8-19 the PC. Pokémon are plain
// bit fields: 52 bytes in the PC, 76 in the party.
const powerTypes='Normal Fighting Flying Poison Ground Rock Bug Ghost Steel Mystery Fire Water Grass Electric Psychic Ice Dragon Dark Fairy'.split(' ');
const SECTOR_SIZE = 0x1000;
/** Bytes of a sector before its footer (ID, checksum, signature, counter) */
export const DATA_SIZE = 0xff4;
const SLOT_SECTORS = 28;
const SECTION_COUNT = 20;
/** Same signature as Radical Red: only the section IDs tell the games apart */
const SIGNATURE = 0x08012025;

const PLAYER = 0;
const TRAINER_ID = 0x0a;
const OPTIONS = 0xc88;
export const PARTY = 2 * DATA_SIZE + 0x234;
const PC = 8 * DATA_SIZE;

export const BOX_MON_SIZE = 52;
export const PARTY_MON_SIZE = 76;
export const BOX_COUNT = 26;
export const SLOTS_PER_BOX = 30;
export const PC_MONS = PC + 4;
const BOX_NAMES = PC_MONS + BOX_COUNT * SLOTS_PER_BOX * BOX_MON_SIZE;
const BOX_NAME_SIZE = 9;

/** The bag: one "owned" bit per item, items have no quantity */
const ITEM_FLAGS = 2 * DATA_SIZE + 0x40a;
const MAX_ITEM_ID = 2047;

/** Event flags, one bit each */
const FLAGS = 3 * DATA_SIZE + 0x984;
// Elite Redux 2.65.5.2b: SaveBlock1 + 0x1c78, VAR_STARTER_MON = 0x4023.
const STARTER_VAR = FLAGS + 0x300 + 2 * 0x23;
const FLAG_GAME_CLEAR = 2885;
/** Badges 1 to 8 follow */
const FLAG_FIRST_BADGE = 2889;
/** Level cap by option (Easy, More, Elite), then by highest badge; the League counts as the 9th */
const LEVEL_CAPS = [
  [20, 28, 44, 55, 65, 80, 90, 100, 100, 100],
  [18, 25, 40, 50, 55, 70, 85, 92, 95, 100],
  [16, 23, 36, 45, 50, 55, 60, 70, 80, 100],
];

function levelCap(data: Uint8Array, option: number): number {
  const flag = (id: number) => ((data[FLAGS + (id >>> 3)] >>> (id & 7)) & 1) === 1;
  let badge = flag(FLAG_GAME_CLEAR) ? 9 : 8;
  while (badge > 0 && badge < 9 && !flag(FLAG_FIRST_BADGE + badge - 1)) badge--;
  // The fourth option turns the cap off
  return LEVEL_CAPS[option]?.[badge] ?? 100;
}

const DIFFICULTY_ELITE = 2;
const DIFFICULTY_HELL = 3;
/** Levels that unlock the three innates; from the start in the easier modes */
const INNATE_LEVELS: Readonly<Record<number, readonly number[]>> = {
  [DIFFICULTY_ELITE]: [1, 17, 24],
  [DIFFICULTY_HELL]: [10, 17, 24],
};

/** Section ID -> offset in the file; null when this is not an Elite Redux save */
export function eliteReduxSections(view: DataView): Map<number, number> | null {
  if (view.byteLength < SLOT_SECTORS * SECTOR_SIZE) return null;
  const sections = new Map<number, { offset: number; counter: number }>();
  for (let i = 0; i < SLOT_SECTORS; i++) {
    const offset = i * SECTOR_SIZE;
    const footer = offset + DATA_SIZE;
    const id = view.getUint16(footer, true);
    if (view.getUint32(footer + 4, true) !== SIGNATURE || id >= SECTION_COUNT) continue;
    const counter = view.getUint32(footer + 8, true);
    const known = sections.get(id);
    if (!known || counter > known.counter) sections.set(id, { offset, counter });
  }
  if (sections.size !== SECTION_COUNT) return null;
  return new Map([...sections].map(([id, s]) => [id, s.offset]));
}

/** The 20 sections in order, without their footers */
export function eliteReduxData(view: DataView, sections: ReadonlyMap<number, number>): Uint8Array {
  const data = new Uint8Array(SECTION_COUNT * DATA_SIZE);
  for (const [id, offset] of sections) {
    data.set(new Uint8Array(view.buffer, view.byteOffset + offset, DATA_SIZE), id * DATA_SIZE);
  }
  return data;
}

export function parseEliteRedux(
  data: Uint8Array,
  decodeText: (bytes: Uint8Array) => string,
) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const otId = view.getUint32(PLAYER + TRAINER_ID, true);

  const difficulty = view.getUint16(OPTIONS, true) >>> 12;
  const flags = view.getUint16(OPTIONS + 2, true);
  const flag = (bit: number) => ((flags >>> bit) & 1) === 1;
  const randomizer = {
    innates: flag(3),
    species: flag(4),
    abilities: flag(5),
    learnsets: flag(6),
    types: flag(7),
    restricted: false,
  };
  const { abilities, innates, types } = randomizer;
  const run = {
    innateLevels: INNATE_LEVELS[difficulty] ?? [1, 1, 1],
    ...(abilities || innates || types ? { unknown: { abilities, innates, types } } : {}),
  };



  const readMon = (offset: number) => {
    const speciesId = view.getUint16(offset + 0x10, true);
    if (speciesId === 0) return null;
    const personality = view.getUint32(offset, true);
    const monOtId = view.getUint32(offset + 0x04, true);
    const first = view.getUint32(offset + 0x08, true); // move 1 (11 bits), experience (21)
    const second = view.getUint32(offset + 0x0c, true); // moves 2-3, friendship (8)
    const third = view.getUint32(offset + 0x10, true); // species (16), move 4
    const misc = view.getUint32(offset + 0x14, true);
    const last = data[offset + 0x32];
    const moves = [first & 0x7ff, second & 0x7ff, (second >>> 11) & 0x7ff, (third >>> 16) & 0x7ff];
    const ability = misc >>> 30;
    const isAlpha = second >>> 31 === 1;
    const iv = 31;
    const ivs = {
      hp: iv,
      atk: iv,
      def: iv,
      spe: (last >>> 5) & 1 ? 0 : iv,
      spa: iv,
      spd: iv,
    };
    return {
      location: 'box',
      slot: 0,
      personality,
      trainerId: monOtId & 0xffff,
      secretId: monOtId >>> 16,
      nickname: decodeText(data.subarray(offset + 0x26, offset + 0x32)),
      otName: decodeText(data.subarray(offset + 0x1f, offset + 0x26)),
      language: (misc >>> 16) & 0x7,
      speciesId,
      hiddenType: (third >>> 27) === 9 ? undefined : powerTypes[third >>> 27],
      heldItem: misc & 0x3ff,
      experience: first >>> 11,
      friendship: (second >>> 22) & 0xff,

      moves: moves.filter((m) => m > 0),
      pp: [],
      ppBonuses: 0,
      evs: {
        hp: data[offset + 0x18],
        atk: data[offset + 0x19],
        def: data[offset + 0x1a],
        spe: data[offset + 0x1b],
        spa: data[offset + 0x1c],
        spd: data[offset + 0x1d],
      },
      ivs,
      nature: (misc >>> 10) & 0x1f,
      isEgg: ((misc >>> 15) & 1) === 1,
      // Third choice: what the app calls the hidden ability
      abilitySlot: ability === 1 ? 1 : 0,
      hiddenAbility: ability === 2,
      isShiny: ((misc >>> 26) & 0x3) !== 0,
      shinyTier: (misc >>> 26) & 0x3,
      isAlpha,

      metLocation: data[offset + 0x1e],
      metLevel: (misc >>> 19) & 0x7f,
      ...run,
    };
  };

  const team = [];
  const count = Math.min(data[PARTY], 6);
  for (let i = 0; i < count; i++) {
    const offset = PARTY + 4 + i * PARTY_MON_SIZE;
    const mon = readMon(offset);
    if (!mon) continue;
    const u16 = (at: number) => view.getUint16(offset + at, true);
    team.push({
      ...mon,
      location: 'party',
      slot: i + 1,
      level: data[offset + 0x3c],
      currentHp: u16(0x3e),
      stats: {
        maxHp: u16(0x40),
        atk: u16(0x42),
        def: u16(0x44),
        spe: u16(0x46),
        spa: u16(0x48),
        spd: u16(0x4a),
      },
    });
  }

  const pc = [];
  for (let k = 0; k < BOX_COUNT * SLOTS_PER_BOX; k++) {
    const mon = readMon(PC_MONS + k * BOX_MON_SIZE);
    if (!mon) continue;
    const box = Math.floor(k / SLOTS_PER_BOX) + 1;
    pc.push({ ...mon, dead:box===25, level:slowLevel(mon.experience), region: 'main', box, slot: (k % SLOTS_PER_BOX) + 1 });
  }

  const boxNames = Array.from({ length: BOX_COUNT }, (_, i) => {
    const offset = BOX_NAMES + i * BOX_NAME_SIZE;
    return decodeText(data.subarray(offset, offset + BOX_NAME_SIZE));
  });

  const starterIndex=view.getUint16(STARTER_VAR,true)
  const starterChoice=['Treecko','Torchic','Mudkip'][starterIndex]??null
  const rivalName=['May','Brendan'][data[PLAYER+8]]??null
  // A randomizer changes the species, not the branch used by rival scripts.
  // Keep the inferred encounter separate, and never decide by party position.
  const candidates=[...team,...pc].filter(m=>m.metLocation===16&&m.metLevel===5&&!m.isEgg&&
    m.trainerId===(otId&0xffff)&&m.secretId===(otId>>>16))
  const probableStarterId=candidates.length===1?candidates[0].speciesId:null
  const owned: number[] = [];
  for (let id = 1; id <= MAX_ITEM_ID; id++) {
    if ((data[ITEM_FLAGS + (id >>> 3)] >>> (id & 7)) & 1) owned.push(id);
  }

  return {
    game: 'elite-redux',starterChoice,rivalName,probableStarterId,difficulty:['easy','ace','elite','hell'][difficulty], badges:Array.from({length:8},(_,i)=>FLAG_FIRST_BADGE+i).filter(id=>data[FLAGS+(id>>>3)]&(1<<(id&7))).length,
    team,
    pc,
    trainerName: decodeText(data.subarray(PLAYER, PLAYER + 8)),
    trainerId: otId & 0xffff,
    secretId: otId >>> 16,
    boxNames,
    // Sorted into pockets with the item data (SaveEditorSession)
    tmCase: owned,
    bagItems: owned,

    levelCap: levelCap(data, flags & 0x7),
    evsDisabled: (view.getUint16(OPTIONS + 4, true) & 0x4) === 0,
    randomizer,
  };
}

export function slowLevel(exp:number){
  let level=1
  while(level<100 && Math.floor(5*(level+1)**3/4)<=exp) level++
  return level
}
export function decodeText(bytes:Uint8Array){
  let result=''
  for(const b of bytes){
    if(b===255)break
    result+=b>=187&&b<=212?String.fromCharCode(b-122):b>=213&&b<=238?String.fromCharCode(b-116):b>=161&&b<=170?String(b-161):
      ({0:' ',171:'!',172:'?',173:'.',174:'-',181:'♂',182:'♀',184:',',186:'/',27:'é'} as Record<number,string>)[b]??'?'
  }
  return result.trim()
}
export function readEliteSave(buffer:ArrayBuffer){
  const view=new DataView(buffer), sections=eliteReduxSections(view)
  if(!sections) throw Error('Sauvegarde Elite Redux incomplète')
  const save=parseEliteRedux(eliteReduxData(view,sections),decodeText)
  if(!save.difficulty) throw Error('Difficulté inconnue')
  return save
}
