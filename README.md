# BeachMood

BeachMood este un proiect ISI pentru explorarea plajelor din județul Constanța. Aplicația va permite alegerea unei plaje după localitate, atmosferă și facilități, de exemplu muzică, șezlonguri sau dușuri.

**Echipa** · Florea Delia-Cristina și Mircea Bianca-Anastasia, 2026–2027.

[Documentația inițială M0 (PDF)](docs/BeachMood_Documentatie_M0.pdf)

## M2 • Pornire
Cu Node 24, deschide PowerShell în folderul cu package.json și rulează
```
npm ci
npm start
```
Deschide http://localhost:4200. Harta necesită internet. Datele demo sunt fictive, inclusiv facilitățile și pozițiile aproximative. Testează „constanta”, apoi resetează și selectează Bar + Fără muzică. Selectează Modern și verifică poziția pe hartă.

## Firestore
În src/firebase.config.ts completează projectId, apiKey și appId din configurarea web Firebase. Nu introduce chei de service account. Repornește aplicația. Nu se scriu date. Verifică dacă regulile permit vizitatorilor citirea plajelor active și a facilităților publice. Nu deschide accesul la restul bazei.
În src/data.ts se citesc beaches (active boolean true, latitude și longitude numerice, name, locality, description, beachType conform opțiunilor din src/beaches.ts, musicLevel boolean sau Cu muzică / Fără muzică) și facilities (beachId egal cu ID-ul documentului plajei, câmpuri booleene conform M0). Adaptează conversiile la schema reală. Datele demo se dezactivează când există projectId.
Autentificarea, favoritele, recenziile și administrarea rămân de implementat.
