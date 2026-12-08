# BeachMood

BeachMood este un proiect ISI pentru explorarea plajelor din județul Constanța. Aplicația va permite alegerea unei plaje după localitate, atmosferă și facilități, de exemplu muzică, șezlonguri sau dușuri.

**Echipa** · Florea Delia-Cristina și Mircea Bianca-Anastasia, 2026–2027.

[Documentația inițială M0 (PDF)](docs/BeachMood_Documentatie_M0.pdf)

## Pornire locală

Instalează Node.js 24 LTS și deschide un terminal în folderul care conține `package.json`.

```sh
npm ci
npm start
```

Deschide <http://localhost:4200>. Pentru a verifica dacă aplicația se compilează pentru distribuție, rulează `npm run build`.

## Structura proiectului

- `src/` conține pagina de start Angular, cu o hartă interactivă ArcGIS centrată pe litoral. Harta de bază folosește serviciul Esri World Imagery, iar SDK-ul se încarcă de pe js.arcgis.com și necesită internet.
- `docs/` păstrează exportul documentației M0. Echipa actualizează documentația în Docmost.
- `angular.json`, `tsconfig.app.json` și fișierele npm configurează compilarea și pornirea aplicației.

## Următorii pași pentru M1

- [ ] Creăm proiectul Firebase și configurăm Cloud Firestore. Verificăm citirea unui document de test din colecția `beaches`.
- [ ] Alegem o sursă GIS pentru localizarea plajelor. Notăm sursa, condițiile de utilizare și metoda de verificare a coordonatelor.
- [x] Adăugăm harta de bază cu ArcGIS Maps SDK for JavaScript și configurăm zona Năvodari–Vama Veche.

Planul pentru etapele următoare include filtrarea după preferințe, detalii pentru fiecare plajă, autentificare cu Firebase Authentication, favorite și recenzii.
