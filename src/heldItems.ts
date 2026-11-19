import {canonicalItem} from './itemNames';
export interface ItemInfo {label:string;effect:string;constraint?:string;}
const items:Record<string,ItemInfo>={
 airballoon:{label:'Ballon',effect:'Immunité au Sol tant que le ballon reste intact.'},
 heavydutyboots:{label:'Grosses Bottes',effect:'Évite les effets des pièges à l’entrée.'},
 punchingglove:{label:'Gant de Boxe',effect:'Renforce les attaques de poing et supprime leur contact.'},
 choiceband:{label:'Bandeau Choix',effect:'Renforce l’Attaque.',constraint:'Verrouille la première attaque jusqu’au prochain switch.'},
 choicespecs:{label:'Lunettes Choix',effect:'Renforce l’Attaque Spéciale.',constraint:'Verrouille la première attaque jusqu’au prochain switch.'},
 choicescarf:{label:'Mouchoir Choix',effect:'Renforce la Vitesse.',constraint:'Verrouille la première attaque jusqu’au prochain switch.'},
 muscleband:{label:'Bandeau Muscle',effect:'Renforce les attaques physiques sans verrouillage.'},
 wiseglasses:{label:'Lunettes Sages',effect:'Renforce les attaques spéciales sans verrouillage.'},
 blackglasses:{label:'Lunettes Noires',effect:'Renforce les attaques Ténèbres.'},
 lifeorb:{label:'Orbe Vie',effect:'Renforce les dégâts.',constraint:'Coûte des PV à chaque attaque infligeant des dégâts.'},
 leftovers:{label:'Restes',effect:'Rend des PV en fin de tour.'},
 eviolite:{label:'Évoluroc',effect:'Renforce les défenses des Pokémon qui peuvent encore évoluer.'},
 assaultvest:{label:'Veste de Combat',effect:'Renforce la Défense Spéciale.',constraint:'Interdit les attaques de statut, y compris les soins et protections.'},
 focussash:{label:'Ceinture Force',effect:'Permet de survivre à un coup depuis les PV pleins.',constraint:'Consommée après activation ; ne protège pas d’une double attaque.'},
 focusband:{label:'Bandeau',effect:'Survie aléatoire à un coup fatal.',constraint:'La survie aléatoire n’est jamais considérée comme garantie.'},
 sitrusberry:{label:'Baie Sitrus',effect:'Soin automatique lorsque les PV passent à mi-vie ou moins.'},
 oranberry:{label:'Baie Oran',effect:'Soin automatique de 10 PV à mi-vie ou moins.'},
 lumberry:{label:'Baie Prine',effect:'Soigne un statut ou la confusion, puis se consomme.'},
 chestoberry:{label:'Baie Maron',effect:'Réveille le porteur, puis se consomme.'}
};
export const itemKey=(name:string)=>canonicalItem(name).toLowerCase().replace(/[^a-z0-9]/g,'');
export function heldItemInfo(name:string):ItemInfo{return items[itemKey(name)]??{label:name||'Aucun objet',effect:'Effet calculé par le moteur Radical Red lorsqu’il est pris en charge.'};}
export const choiceItem=(name:string)=>['choiceband','choicespecs','choicescarf'].includes(itemKey(name));
