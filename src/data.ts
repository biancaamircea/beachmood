import {initializeApp} from 'firebase/app';
import {collection,getDocs,getFirestore,query,where} from 'firebase/firestore/lite';
import {firebaseConfig} from './firebase.config';
import {options,Beach} from './beaches';

export async function loadBeaches():Promise<Beach[]>{
  const db=getFirestore(initializeApp(firebaseConfig));
  const places=await getDocs(query(collection(db,'beaches'),where('active','==',true)));
  // Regulile Firestore verifică plaja asociată fiecărei facilități.
  const ids=places.docs.map(place=>place.id);
  const requests=[];
  for(let i=0;i<ids.length;i+=8){
    requests.push(getDocs(query(collection(db,'facilities'),where('beachId','in',ids.slice(i,i+8)))));
  }
  const facilities=(await Promise.all(requests)).flatMap(group=>group.docs.map(f=>f.data()));
  const keys=['bar','restaurant','sunbeds','umbrellas','showers','toilets','lifeguard','sports'];
  return places.docs.flatMap(doc=>{
    const {latitude,longitude,name,locality,description,beachType,musicLevel}=doc.data();
    if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180||typeof name!=='string')return [];
    const rows=facilities.filter(f=>f.beachId===doc.id);
    const tags=keys.flatMap((k,i)=>rows.some(r=>r[k]===true)?[options[i+5]]:[]);
    if(musicLevel===true||musicLevel===options[3])tags.unshift(options[3]);
    if(musicLevel===false||musicLevel===options[4])tags.unshift(options[4]);
    return [{name,latitude,longitude,locality:locality||'Localitate necunoscută',description:description||'Descriere indisponibilă',beachType:beachType||'Tip necunoscut',tags}];
  });
}
