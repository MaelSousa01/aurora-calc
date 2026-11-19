/** RR save display names and calculator names must have one canonical identity. */
const aliases:Record<string,string>={
 'Punch Glove':'Punching Glove','PunchingGlove':'Punching Glove','Terrain Extend.':'Terrain Extender','Terrain Exten.':'Terrain Extender','Weakness Pol.':'Weakness Policy','HeavyD. Boots':'Heavy-Duty Boots','Hearth. Mask':'Hearthflame Mask','Corner. Mask':'Cornerstone Mask','Well. Mask':'Wellspring Mask','Abomasnite':'Abomasite',
};
const index=new Map(Object.entries(aliases).map(([a,b])=>[a.toLowerCase().replace(/[^a-z0-9]/g,''),b]));
export function canonicalItem(name:string|undefined):string{return name?index.get(name.toLowerCase().replace(/[^a-z0-9]/g,''))??name:'';}
