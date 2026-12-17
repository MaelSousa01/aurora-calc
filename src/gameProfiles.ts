import {readEliteSave} from './eliteSave'
const files = ['species','abilities','moves','items','trainers','learnsets','type-chart','game-rules'] as const
export const profiles = {
  radicalRed: {
    name: 'Radical Red 4.1', storageKey: 'radical-link-v1', ai: true,
    async load() {
      const [engine, dex, parser] = await Promise.all([import('./engine'),import('./data/types.json'),import('./parser')])
      return {data: engine, chart: dex.default.matchup, damage: engine.damage, readSave: parser.readSave}
    }
  },
  eliteRedux: {
    name: 'Elite Redux 2.65.5', storageKey: 'elite-redux-2655-v1', ai: false,
    credits: 'ER-nextdex (GPL-3.0), er-config, uepoch/eliteredux-source',
    async load() {
      const {createEngine} = await import('./elite.mjs')
      const data = Object.fromEntries(await Promise.all(files.map(async name => {
        const response = await fetch('elite2655/'+name+'.json', {cache:'no-cache'})
        if (!response.ok) throw Error('Données Elite Redux indisponibles pour '+name)
        return [name,await response.json()]
      })))
      return {data, chart:data['type-chart'], ...createEngine(data), readSave:readEliteSave}
    }
  }
} as const
