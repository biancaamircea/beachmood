# BeachMood • M2
Angular 21, ArcGIS 4.32, Firebase Auth și Cloud Firestore. [Documentația M0](docs/BeachMood_Documentatie_M0.pdf).

## Local
Node 24. Rulează npm ci, apoi npm start -- --ssl și deschide https://localhost:4200. Pentru verificarea compilării rulează npm run build. Harta necesită internet. FeatureLayer se construiește în browser, fără publicare de Feature Service.

Când projectId este gol, „Testează un rol” deschide un demo cu date aproximative. Ambele roluri împart datele locale ale browserului. Nu folosi informații personale. Ieșirea nu șterge datele. Administrator → Refă demo restabilește exemplele.
Testează Bar + Fără muzică (Modern), apoi filtre fără rezultate, resetarea, click pe marker, favorite, recenzie, schimbarea rolului, moderarea, adăugarea, editarea și dezactivarea. Dezactivarea retrage plaja din lista publică. În Firestore se păstrează documentul.

## Integrare cu echipa
Verificați întâi schema pe o copie de test. Folosiți un singur proiect Firebase. În Authentication activați Email/Password. Completați src/firebase.config.ts cu projectId, apiKey și appId din aplicația web. Nu includeți chei private sau fișiere de service account. Nu publicați automat firestore.rules peste regulile existente. Comparați accesul colecțiilor, adaptați schema și testați înainte de publicare. Firebase Hosting nu e configurat de această actualizare.

- beaches/{id} are active boolean, name, locality, description, latitude și longitude numerice, beachType conform opțiunilor din src/beaches.ts, musicLevel boolean sau Cu muzică / Fără muzică / null. Se citesc doar plajele active cu coordonate valide.
- facilities are un document public per plajă cu beachId egal cu id-ul string și câmpuri boolean bar, restaurant, sunbeds, umbrellas, showers, toilets, lifeguard, sports. Editarea este blocată dacă există mai multe documente pentru aceeași plajă.
- users/{uid} este privat. La prima conectare se creează cu role user. Numai un responsabil autorizat schimbă role în admin în consola Firestore, apoi utilizatorul se reconectează.
- favorites/{uid}_{beachId} cu userId, beachId, createdAt. Dacă există ID-uri generate altfel, adaptați funcția favorite înainte de scriere.
- reviews publice cu beachId, userId, rating numeric 1–5, text, createdAt și status published sau hidden. Nu puneți email sau informații private în documentele publice. Exemplul publică imediat și permite ascunderea de către administrator.
- Datele sunt recitite după modificări sau reîncărcarea paginii. Verificați sursa și actualitatea informațiilor înainte de prezentare.

## Test izolat fără proiect real
Cu Java 21 și Firebase CLI, din rădăcina proiectului după npm ci:
```
firebase emulators:exec --project demo-beachmood --only auth,firestore "node test-emulator.mjs"
```
Scriptul folosește exclusiv emulatoarele locale. Verifică autentificarea, rolurile, favoritele, recenziile și restricțiile de acces. Pentru test manual porniți firebase emulators:start --project demo-beachmood --only auth,firestore și temporar setați projectId la demo-beachmood, apiKey și appId la demo. Folosiți npm start prin HTTP localhost. Reveniți apoi la configurația inițială.
