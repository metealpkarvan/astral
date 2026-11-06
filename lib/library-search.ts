// Turkish names can also be found with an unaccented phone keyboard.
const normalize=(value:string)=>value.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
export function matchesLibrarySearch(query:string,fields:string[]){
 const text=normalize(fields.join(' '));
 return normalize(query).trim().split(/\s+/).every(word=>text.includes(word));
}
