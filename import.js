'use strict';

const {execFileSync} = require('node:child_process');
const rows = require('./data.json');
const projectId = 'beachmood';
const facilityFields = ['bar','restaurant','sunbeds','umbrellas','showers','toilets','lifeguard','sports'];
const normalize = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
const samePlace = (a,b) => normalize(a.name) === normalize(b.name) && normalize(a.locality) === normalize(b.locality);

function validate() {
  if (rows.length !== 100 || new Set(rows.map(r => r.key)).size !== 100)
    throw Error('Sunt necesare exact 100 de chei distincte.');
  for (const r of rows) {
    if (!/^[a-z0-9-]+$/.test(r.key) || !r.name || !r.locality || !r.source?.startsWith('https://') ||
        !Number.isFinite(r.latitude) || !Number.isFinite(r.longitude) ||
        r.latitude < 43.7 || r.latitude > 44.6 || r.longitude < 28.5 || r.longitude > 29)
      throw Error('Date invalide pentru ' + r.key);
  }
}

function unique(docs, label) {
  if (docs.length > 1) throw Error('Potrivire ambiguă pentru ' + label + '. ID-uri: ' + docs.map(d=>d.id).join(', '));
  return docs[0];
}

function changes(doc, fields) {
  const prior = doc?.data() ?? {};
  return Object.fromEntries(Object.entries(fields).filter(([k,v]) => v !== undefined && prior[k] !== v));
}

function plan(beaches, facilities) {
  const used = new Set();
  return rows.map(r => {
    const beach = unique(beaches.filter(d => d.get('importKey') === r.key || samePlace(d.data(), r)), r.name);
    const id = beach?.id ?? r.key;
    if (used.has(id) || (!beach && beaches.some(d=>d.id===id)) ||
        (beach?.get('importKey') && beach.get('importKey') !== r.key))
      throw Error('Conflict de ID pentru ' + r.name);
    used.add(id);
    const fac = unique(facilities.filter(d => d.get('beachId') === id), 'facilities/' + id);
    if (!fac && facilities.some(d=>d.id===id)) throw Error('ID facilities ocupat: ' + id);
    const {key,facilities: supplied,facilitiesSource,facilitiesScope,...fields} = r;
    fields.importKey = key;
    fields.sourceConsultedOn = '2026-12-08';
    if (!beach || key === 'plaja-modern') fields.active = true;
    for (const k of ['beachType','musicLevel','crowdLevel']) {
      if (!beach && fields[k] == null) fields[k] = null;
      else if (fields[k] == null) delete fields[k];
    }
    const amenities = {beachId:id, facilitiesSource, facilitiesScope};
    for (const k of facilityFields) amenities[k] = supplied?.[k] ?? (fac ? undefined : null);
    return {id, facId:fac?.id ?? id, exists:!!beach, facExists:!!fac,
      beachPatch:changes(beach,fields), facPatch:changes(fac,amenities)};
  });
}

async function main() {
  validate();
  const {initializeApp} = require('firebase-admin/app');
  const {getFirestore} = require('firebase-admin/firestore');
  if (process.env.FIRESTORE_EMULATOR_HOST) throw Error('Este configurat un emulator. Deschide o sesiune Cloud Shell pentru importul live.');
  const credential = {async getAccessToken() {
    const token = execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim();
    return {access_token:token,expires_in:300};
  }};
  const db = getFirestore(initializeApp({projectId,credential}));
  const beaches = db.collection('beaches'), facilities = db.collection('facilities');
  const readPlan = async tx => {
    const b = await tx.get(beaches);
    const f = await tx.get(facilities);
    return plan(b.docs,f.docs);
  };
  const changed = patch => Object.keys(patch).length > 0;
  console.log('Import în beachmood / (default). 100 de înregistrări validate.');
  const counts = await db.runTransaction(async tx => {
    const entries = await readPlan(tx);
    const counts = {create:0, actualizate:0, identice:0};
    for (const e of entries) {
      const b = changed(e.beachPatch), f = changed(e.facPatch);
      if (b) tx.set(beaches.doc(e.id),e.beachPatch,{merge:true});
      if (f) tx.set(facilities.doc(e.facId),e.facPatch,{merge:true});
      if (!e.exists) counts.create++;
      else if (b || f) counts.actualizate++;
      else counts.identice++;
    }
    return counts;
  });
  const result = await db.runTransaction(readPlan,{readOnly:true});
  if (result.some(e=>!e.exists || !e.facExists || changed(e.beachPatch) || changed(e.facPatch)))
    throw Error('Importul a fost scris, dar verificarea ulterioară a găsit diferențe.');
  console.log(counts);
  console.log('Verificat: 100/100 înregistrări cu coordonate și facilități asociate.');
}

if (require.main === module) main().catch(err=>{console.error(err.message); process.exitCode=1;});
module.exports = {validate,plan};
