# Page Design – SPFx Application Customizer (SPFx 1.21.1, Gulp)

Zeigt auf modernen Seiten (SitePages) für Bearbeiter die Schaltfläche **Seitendesign**.
Ein Pane mit den Tabs *CSS Konfiguration* und *JavaScript* erlaubt:

* **Vorschau** – injiziert den Inhalt des aktuellen Tabs in die Seite
* **Speichern** – schreibt `pagedesign.css` und `pagefeature.js` nach `<Standard-Dokumentbibliothek>/SiteDesign`
  (Ordner wird bei Bedarf angelegt)

Beim Laden einer Seite werden die gespeicherten Dateien automatisch angewendet
(abschaltbar über die Property `applyOnLoad: false`).

## Build & Deployment
```
npm install
gulp trust-dev-cert        # einmalig
gulp serve                 # Debug (config/serve.json: pageUrl anpassen)
gulp bundle --ship
gulp package-solution --ship   # -> sharepoint/solution/page-design-extension.sppkg
```
Die .sppkg in den App Catalog hochladen und die App auf der Site hinzufügen
(`elements.xml` registriert den Customizer).
