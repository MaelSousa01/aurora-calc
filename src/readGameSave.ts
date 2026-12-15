import {eliteReduxSections, readEliteSave} from './eliteSave'

// Both games share a signature. Only the full 20-section layout identifies Elite Redux.
export async function readGameSave(buffer:ArrayBuffer, name:string) {
  if (eliteReduxSections(new DataView(buffer))) {
    return {game:'elite-redux', save:readEliteSave(buffer)} as const
  }
  const {readSave}=await import('./parser')
  return {game:'radical-red', save:readSave(buffer,name)} as const
}
