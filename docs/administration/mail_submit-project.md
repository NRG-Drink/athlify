
Hallo Zusammen

Das sind viele CRUD-Ansichten.
Projekt geht für mich in Ordnung.

Habt ihr euch überlegt, wie das ganze auf Mobile aussieht? 

Wünsche viel Erfolg. 

Grüsse
Michael
From: Beat Zimmermann <beat.zimmermann@ost.ch>
Sent: 26 August 2026 09:37
To: Michael Gfeller <michael.gfeller@ost.ch>
Cc: Marco Ebneter <marco.ebneter@ost.ch>
Subject: Re: CAS FEE - Projekt 2 Einreichen
 

Hallo Michael

Wir (Marco und Beat) möchten gerne eine App entwickeln (Athlify), die Trainigsdaten hübsch darstellt und man sein Material (Bikes, Gadgets) verwalten kann.

Grobe Anwendungsfälle (Userstories):
- Der User synchronisiert seine Daten (Trainings, Bikes) mit Strava.
- Der User verwaltet seine Daten (Trainings, Körperwerte, Events, Bikes, Gadgets, Wartungsintervalle).
- Der User sieht sich seine Daten Aggregiert (z.B. nach Monaten) in einer Tabelle oder in Diagrammen an (Events werden in Diagrammen gezeigt).
- Der User vergleicht die Daten zweier Zeiträume miteinander (z.B. diese Saison mit letzter Saison).
- Der User wartet sein Material (Bikes, Gadgets) nach den selbst hinterlegten Wartungsintervallen.
- Optional: Der User sieht alle durchgeführten Wartungen für den jeweiligen Wartungsintervall.

Glossar:
Activity: Ein Training oder ein Teil davon (Merge)
Bike: Ein Fahrrad
Gadget: Ein Gegenstand welcher beim Training eingesetzt werden kann (z.B. Fahrradcomputer, Schaltung, Pulsmesser, etc.)
Wartungsintervall: Tätigkeit, die nach Ablauf einer bestimmten Frist (Anzahl Trainings, Distanz, etc.) ausgeführt werden soll.
Ereignis: Ein spezielle Ereignis welches für den User für die Auswertung der Daten im grösseren Kontext später erwähnenswert ist (z.B. Umstellung Trainingsmethode/plan, Unfall, etc.)

Mockups in Figma: https://www.figma.com/site/KFUYo9u4TW7yseGRPzzMvE/Athlify-Mockups?fuid=1653448203854607223

User Management
     Userauth to show correct data
     Manage user-auth (refresh token, etc.) from Strava
     Optional: TFA (Two Factor Authentication)
Security
     Admin, Normal user
     Optional: Guest/Trial user
Acitvity Management (Strava, Manuell)
     Load activities from Strava
     Edit activities
     Add activities manually
     Delete activities
     Merge two activities to one
Bike Management
     Load vehicles from Strava
     Edit vehicles
     Add vehicles manually
     Delete vehicles
 Gadget Management
     Add gadget manually
     Edit gadget
     Delete gadget
     Link a gadget to none, one or many bikes
 Maintenance Management
     Add maintenacne cycle
     Edit maintenacne cycle
     Delete maintenacne cycle
     Link a maintenacne cycle to a gadget or bike
     Optional: inform the user when a maintenance is todo (in app or via matrix server, etc.)
 Event Management
     Add event
     Edit event
     Delete event
     Link an event to a bike/gadget
Dashboard (Charts)
     Show data aggregated as charts (track metrics, fitness metrics, body stats)
     Show data aggregated as table (numbers)
     Compare two timeranges
     Optional: Generate report
     Optional: Export data (Bikes and Activities)
     Optional: Multilanguage (EN, DE, CH)

Technologies
    Frontend: React + Vite
    Backend: C# (ASP.NET) + GraphQL
    Database: Postgres
 Publish
    As Docker Image (for self hosting)
Optional
    As PWA (Progressive Web App)

On 14/07/2026 07:04, Michael Gfeller wrote:

    Hallo Zusammen

    Vielen Dank für den Vorschlag.

    Idee ist gut.
    Der Projektumfang ist an der unteren Grenze und es fehlt die Verbindung zwischen den Modulen. 

        Activity Management: CRUD
        Vehicle Management: CRUD
        Dashboard (Charts): Read


    Vorschlag: Wären die Trainingspläne etwas?
    Dann könnte man die ersten beiden Module verbinden.

    Sonstige Hinweise:

    > (see wireframes/mockups)
    Gingen diese vergessen? Waren nicht im Anhang.

    >    Backend: C# (ASP.NET) or Typescript (Next.js); Database: Postgres
    Habt ihr die Serverless Variante ausgeschlossen?  z.B. Firebase

    Ansonsten:

        ASP.NET: Kann ich auch lokal laufen lassen. Gehostet wäre aber besser
        Next.js: Ist eine Full-Stack Lösung und nicht als API-Backend gedacht.


    Grüsse
    Michael 
    From: Beat Zimmermann <beat.zimmermann@ost.ch>
    Sent: 08 July 2026 21:00
    To: Michael Gfeller <michael.gfeller@ost.ch>
    Cc: Marco Ebneter <marco.ebneter@ost.ch>
    Subject: CAS FEE - Projekt 2 Einreichen
     
    Hallo Michael

    Wir (Marco und Beat) möchten gerne eine App entwickeln (Athlify), die
    Trainigsdaten hübsch darstellt.
    Dabei sollen Trainingsdaten von Strava importiert oder manuell
    eingegeben werden können.

    User Management
         Userauth to show correct data
         Manage user-auth (refresh token, etc.) from Strava
         Optional: TFA
    Security
         Admin, Normal user
         Optional: Guest/Trial user
    Acitvity Management (Strava, Manuell)
         Load activities from Strava
         Edit activities
         Add activities manually
         Delete activities
    Vehicle Management
         Load vehicles from Strava
         Edit vehicles
         Add vehicles manually
         Delete vehicles
         Optional: Manage images
    Dashboard (Charts)
         Show activity data in charts (see wireframes/mockups)
         Optional: Compare two timeranges
         Optional: Generate report
         Optional: Export data (Vehicles and Activities)
         Optional: Multilanguage (EN, DE, CH)

    Technologies
         Frontend: React + Typescript + Vite
         Backend: C# (ASP.NET) or Typescript (Next.js)
         Database: Postgres

