/* Who counts as a person. People and animals are never points and never go flying:
   a near miss on them scores nothing, and a boosted or helmeted hit on them is a fall for the rider, not a smash.
   Vehicles and street objects keep the "boost breakthrough" (owner's call, 2026-12-17). Pure: no three.js, tested in Node. */
export const PERSON = new Set(['ped', 'walker', 'waiting', 'pwalk', 'bike', 'gorani', 'dog', 'cyclist']);
export const isPerson = t => PERSON.has(t);
export const launchable = t => !PERSON.has(t);
export const nearMissCounts = t => !PERSON.has(t) && t !== 'oncoming';   // a car on the other side of the centre line comes by whatever the rider does
