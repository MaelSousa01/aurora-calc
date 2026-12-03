/** Minimum cap unlocked by confirmed campaign milestones. */
const unlockedCaps:readonly [string,number][]=[
 ['progress-5',22],  // Brock
 ['progress-7',27],  // Mt. Moon Archer
 ['progress-16',34], // Misty
 ['progress-22',44], // Lt. Surge
 ['progress-25',47], // Erika
 ['progress-29',56], // Game Corner Giovanni
 ['progress-35',57], // Silph Co. Archer & Ariana
 ['progress-36',59], // Silph Co. Giovanni
 ['progress-38',68], // Sabrina
 ['progress-66',73], // Koga
 ['progress-69',76], // May
 ['progress-74',79], // Blaine
 ['progress-77',81], // Cerulean Cave Giovanni
 ['progress-79',82], // Clair
 ['progress-83',85], // Final rival
];
export function currentPartnerCap(highest:number,completed:readonly string[]){
 const done=new Set(completed);
 return Math.min(100,Math.max(highest,...unlockedCaps.filter(([id])=>done.has(id)).map(([,cap])=>cap)));
}
