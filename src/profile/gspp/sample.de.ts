// The sample study, in German.
//
// The study is DATA, not interface, so this is not the overlay in words.ts: nothing is
// looked up while the page renders. The text is chosen once, when the study is created,
// and from then on it is what the records hold - a reader who loads it in German has a
// German study, and switching the browser afterwards does not rewrite their data.
//
// WHAT IS NOT IN HERE, and the apply function refuses to write it:
//
//   · anything published by the BSI. The 1000 catalogue requirements and the 35 measures
//     that carry a `framework` are the publisher's text, already German, and are not
//     touched. Only the 65 invented records are.
//   · anything the taxonomy declares. Type keys, field keys, enum values, scale ratings,
//     dates, references and ids are the engine's contract - `treatment.ts` compares
//     against "Accept", `dimWhen` against "out of scope", `calibration.ts` matches
//     `sector` literally. A German study differs from the English one in its `text` and
//     `textarea` fields and in nothing else, which is what scripts/sample-test.mjs
//     establishes rather than assumes.
//
// Keyed by `<type>/<name>` because that is what identifies a record here: the ids are
// generated per run, and the relations between records are by id, so translating a name
// moves no link.
import type { EntityRecord, Study } from "../../domain/types";
import type { LogInput } from "../../domain/audit";
import { DEFAULT_TAXONOMY } from "./taxonomy";

/** Field values, per record. Only text and textarea fields; see the header.
 *
 *  An entry that reads the same in both languages is written out rather than left out: a
 *  missing key and a deliberate repeat look identical from outside, and the check demands
 *  an entry for every value. What repeats here is a person's name, a date, a document
 *  number, a BSI abbreviation and a MITRE technique - published or proper names. */
export const SAMPLE_DE: Record<string, Record<string, string>> = {
  // ── Step 1 · Rahmen und Planung ────────────────────────────────────────────
  "business_asset/Grid control": {
    name: "Betrieb der Netzleitstelle",
    description: "Die Leitstelle überwacht und steuert das Strom- und das Fernwärmenetz rund um die Uhr. Bei einem Ausfall können Haushalte ohne Strom oder Wärme bleiben.",
    verantwortlich: "Leiter Netzbetrieb",
    protection_rationale: "Fällt die Fernsteuerung aus oder wird ein Schaltbefehl auf dem Übertragungsweg manipuliert, ist die Versorgung gefährdet. Die Geschäftsführung hat den Schutzbedarf deshalb mit „hoch“ bewertet. Damit ist eine Risikobetrachtung nach GC.7.2 erforderlich.",
  },
  "business_asset/Consumption billing": {
    name: "Verbrauchsabrechnung",
    description: "Der Kundenservice erfasst Zählerstände, erstellt Rechnungen und verarbeitet Zahlungen für Privat- und Gewerbekunden.",
    verantwortlich: "Leiter Kundenservice",
    protection_rationale: "Fehlerhafte Abrechnungsläufe lassen sich wiederholen. Verzögerungen verursachen Mehrkosten, gefährden aber den Fortbestand der Stadtwerke nicht.",
  },
  "business_asset/Customer master data": {
    name: "Kundenstammdaten",
    description: "Vertrags-, Bank- und Verbrauchsdaten der angeschlossenen Kunden. Personenbezogene Daten nach DSGVO.",
    verantwortlich: "Datenschutzbeauftragter",
    protection_rationale: "Bei einem Datenabfluss wären alle Kunden betroffen. Für diesen Fall sieht die Studie eine Meldung an die Aufsichtsbehörde vor.",
  },

  // STM.2.1.7: the requirement the institution writes itself. The catalogue's 1000 are the
  // publisher's text and are never touched; this one is this file's own sentence.
  "requirement/Report a disturbance of the grid control systems to the Bundesnetzagentur without delay": {
    name: "Störungen der Netzleittechnik unverzüglich der Bundesnetzagentur melden",
    // Deliberately the same on both sides: an identifier and a date are not translated, and
    // an entry saying so is what tells a reader it was considered rather than forgotten.
    ref_id: "EIGEN.1",
    faellig: "2026-12-31",
    compliance_basis: "§ 11 Abs. 1c EnWG in Verbindung mit dem IT-Sicherheitskatalog für Netzbetreiber - Beispiel, keine Rechtsberatung",
    verantwortlich: "Leiter Netzbetrieb",
    description: "Der Netzbetrieb meldet Störungen der Netzleittechnik unverzüglich an die Bundesnetzagentur. Dabei hält er die Formvorgaben des IT-Sicherheitskatalogs ein.",
    begruendung: "Der Katalog deckt diese Meldepflicht der Stadtwerke als Netzbetreiber nicht ab. Deshalb wurde sie gemäß STM.2.1.7 als eigene Anforderung aufgenommen.",
    residual_risk: "Auch wenn sich die Störung schnell beheben lässt, bleibt das Risiko einer verspäteten Meldung.",
  },

  "partei/Bundesnetzagentur": {
    name: "Bundesnetzagentur",
    bedarf: "Einhaltung des IT-Sicherheitskatalogs für Netzbetreiber und Meldung eines meldepflichtigen Vorfalls innerhalb der gesetzlichen Frist.",
    ableitung: "Das Verfahren zur Vorfallbearbeitung legt fest, wer die Meldung übermittelt und die Frist überwacht. So kann auch die Vertretung die Meldung fristgerecht abgeben.",
    verantwortlich: "Geschäftsführer",
  },
  "partei/Connected customers": {
    name: "Privat- und Gewerbekunden",
    bedarf: "Kunden erwarten eine zuverlässige Versorgung und einen vertraulichen Umgang mit ihren Verbrauchs- und Bankdaten.",
    ableitung: "Die Stadtwerke haben den Schutzbedarf der Kundenstammdaten als „hoch“ eingestuft. Die Risikobetrachtung berücksichtigt eine mögliche Offenlegung dieser Daten.",
    verantwortlich: "Leiter Kundenservice",
  },
  "partei/Works council": {
    name: "Betriebsrat",
    bedarf: "Sitzungsaufzeichnungen dürfen nicht zur Leistungskontrolle dienen. Vor der ersten Aufzeichnung muss eine Vereinbarung mit dem Betriebsrat vorliegen.",
    ableitung: "Das Verfahren zur Auswertung der Wartungssitzungen verweist auf die Betriebsvereinbarung und grenzt die zulässigen Prüfungen ein.",
    verantwortlich: "Leiter Personal",
  },
  "partei/Operations staff": {
    name: "Betriebspersonal",
    bedarf: "Auch im nächtlichen Störungsdienst muss die Leitstelle Schaltbefehle ohne Verzögerung ausführen können.",
    ableitung: "Für die Fernwartung mit einem zweiten Faktor ist ein Notfallzugang vorgesehen. Die Stadtwerke führen diese Änderung als Verbesserung.",
    verantwortlich: "Leiter Netzbetrieb",
  },

  "rolle/Information security officer": {
    name: "Informationssicherheitsbeauftragter",
    traeger: "M. Adler",
    stellvertreter: "S. Brandt",
    aufgaben: "Berät die Leitung zur Informationssicherheit, koordiniert das Sicherheitskonzept und das Anforderungspaket, untersucht Vorfälle und berichtet über den Stand der Sicherheit.",
    befugnisse: "Der ISB kann von allen Bereichen Auskunft verlangen und der Geschäftsführung direkt berichten. Er darf Änderungen stoppen, wenn dadurch eine MUSS-Anforderung unerfüllt bliebe.",
    qualifikation: "Erforderlich sind Kenntnisse in Grundschutz++ und Prozessleittechnik, zwei Jahre Berufserfahrung in der operativen Informationssicherheit und jährliche Fortbildungen.",
    unterstellt: "Der ISB berichtet direkt an die Geschäftsführung und ist vom IT-Betrieb unabhängig.",
    ressourcen: "0,6 VZÄ, ein Fortbildungsbudget von 4.000 EUR im Jahr und das Budget für das externe Audit.",
    interessenkonflikt: "Der ISB prüft den IT-Betrieb. Daher darf er diesen Bereich nicht zugleich leiten.",
  },
  "rolle/Information security committee": {
    name: "Informationssicherheitsgremium",
    traeger: "Geschäftsführer, Leiter Netzbetrieb, Leiter IT, Datenschutzbeauftragter, ISB",
    stellvertreter: "Jedes Mitglied benennt in der Geschäftsordnung eine ständige Vertretung.",
    aufgaben: "Tagt vierteljährlich, entscheidet über das Anforderungspaket, über Ausnahmen ab Schwere 3 und über den Verbesserungsplan.",
    befugnisse: "Genehmigt Ausnahmen und gibt die Mittel für den Umsetzungsplan frei.",
    qualifikation: "Die Mitglieder gehören dem Gremium aufgrund ihrer Funktion an. Eine zusätzliche Qualifikation ist nicht erforderlich.",
  },
  "rolle/Interface to data protection": {
    name: "Schnittstelle zum Datenschutz",
    traeger: "Datenschutzbeauftragter",
    stellvertreter: "Stellvertretender Datenschutzbeauftragter",
    aufgaben: "Der Datenschutzbeauftragte prüft gemeinsam mit dem ISB die Meldepflichten, Aufbewahrungsfristen und Zugriffsrechte für Kundenstammdaten.",
    befugnisse: "Er kann eine Prüfung verlangen, wie sich eine Sicherheitsmaßnahme auf die Rechte der Betroffenen auswirkt.",
    qualifikation: "Nach DSGVO als Datenschutzbeauftragter bestellt.",
    interessenkonflikt: "Datenschutzbeauftragter und ISB arbeiten unabhängig voneinander und berichten getrennt an die Geschäftsführung.",
  },
  "rolle/Deputy for the ISB during long absence": {
    name: "Vertretung des ISB bei längerer Abwesenheit",
    aufgaben: "Die Vertretung ist nur für kurze Ausfälle geregelt. Für längere Abwesenheiten fehlen eine feste Vertretung und ein schriftlicher Übergabeplan.",
  },

  "verfahren/Continuous improvement of the ISMS": {
    name: "Kontinuierliche Verbesserung des ISMS",
    anforderung: "VRB.1.1",
    description: "Der ISB sammelt Feststellungen aus Audits, Vorfällen und der jährlichen Bewertung. Er untersucht die Ursachen und prüft, ob ähnliche Fälle bereits aufgetreten sind. Anschließend legt er die Priorität der Maßnahmen fest und prüft später deren Wirkung.",
    dokument: "ISMS-VA-05 Kontinuierliche Verbesserung, v2.1",
    verantwortlich: "M. Adler",
    freigegeben_am: "2026-02-14",
    letzte_pruefung: "2026-07-30",
  },
  "verfahren/Audit programme and audit reports": {
    name: "Auditprogramm und Auditberichte",
    anforderung: "PERF.3.1, PERF.3.2",
    description: "Die interne Revision plant die Audits jährlich anhand der Risiken und der Änderungen im Betrieb. Die Prüfer sind unabhängig vom geprüften Bereich. Ihre Berichte dokumentieren Mängel, Verbesserungsmöglichkeiten und bewährte Verfahren.",
    dokument: "ISMS-VA-08 Auditprogramm, v1.4",
    verantwortlich: "K. Cordes",
    freigegeben_am: "2026-01-20",
    letzte_pruefung: "2026-06-12",
  },
  "verfahren/Tracking the implementation of measures": {
    name: "Umsetzung der Maßnahmen überprüfen",
    anforderung: "UMS.6.1, UMS.6.2",
    description: "Ein schriftliches Verfahren fehlt noch. Das Team erstellt bereits Statusberichte, vergleicht Plan- und Istwerte und wertet Kennzahlen aus. Offen ist, wer die Berichte in welchen Abständen erhält und wie der Plan bei Abweichungen angepasst wird.",
  },

  // ── Step 2 · Anforderungsanalyse ───────────────────────────────────────────
  "supporting_asset/Control system (SCADA)": {
    name: "Leitsystem (SCADA)",
    description: "Zentrales Leitsystem, das Umspannwerke und Heizwerke fernbedient.",
    begruendung: "Das Leitsystem wird eigenständig betrieben und gehört daher zur Kategorie „IT-Systeme“.",
  },
  "supporting_asset/Telecontrol network": {
    name: "Fernwirknetz",
    description: "Eigenes Weitverkehrsnetz zwischen Leitstelle und Stationen.",
    begruendung: "Das Fernwirknetz überträgt die Schaltbefehle der Leitstelle und gehört zur Kategorie „Netze“.",
  },
  "supporting_asset/Dial-up access at the legacy stations": {
    name: "Modemzugänge an sechs älteren Stationen",
    description: "Sechs Stationen sind noch über Modems erreichbar, die vor dem Aufbau des Fernwirknetzes installiert wurden.",
    begruendung: "Die Modems ermöglichen einen externen Zugriff auf die Fernwirktechnik unter Umgehung des gesicherten Netzübergangs. Sie gehören zur Kategorie „Externe Netzanschlüsse“ und damit auch zur Oberkategorie „Netze“.",
  },
  "supporting_asset/Remote-maintenance provider": {
    name: "Fernwartung durch den Hersteller",
    description: "Der Wartungsvertrag erlaubt dem Hersteller den Fernzugriff auf das Leitsystem.",
    externe_schnittstelle: "Für jeden Auftrag schaltet der Netzbetrieb eine Sitzung aus dem Netz des Herstellers frei. Der Hersteller betreibt den Wartungsdienst und erhält Diagnosedaten aus dem Leitsystem. Bei den Stadtwerken verantwortet der Leiter Netzbetrieb die Schnittstelle (STM.1.2).",
    begruendung: "Die Stadtwerke beziehen die Fernwartung als Dienstleistung. Damit gelten auch die Anforderungen der übergeordneten Kategorie „Einkäufe“.",
  },
  "supporting_asset/Directory service": {
    name: "Verzeichnisdienst",
    description: "Zentrale Benutzer- und Berechtigungsverwaltung für die Verwaltungs-IT.",
    begruendung: "Der Katalog ordnet „Verzeichnisdienste“ der Kategorie „Anwendungen“ zu.",
  },
  "supporting_asset/Billing system": {
    name: "Abrechnungssystem",
    description: "Die ERP-Anwendung für Zählerstände, Rechnungen und Zahlungsläufe.",
    begruendung: "Das Abrechnungssystem läuft auf einer gemeinsam genutzten Plattform. Es gehört daher zur Kategorie „Anwendungen“.",
  },

  "feared_event/Loss of network control": {
    name: "Ausfall der Fernsteuerung",
    description: "Die Leitstelle kann die Anlagen nicht mehr aus der Ferne steuern. Schaltvorgänge sind nur noch vor Ort möglich.",
  },
  "feared_event/Switching commands manipulated": {
    name: "Manipulierte Schaltbefehle",
    description: "Veränderte Befehle führen zu Fehlschaltungen im Verteilnetz.",
  },
  "feared_event/Customer data disclosed": {
    name: "Offenlegung von Kundendaten",
    description: "Unbefugte kopieren Vertrags- und Bankdaten der Kunden. Das Szenario geht von einem meldepflichtigen Datenschutzvorfall aus.",
  },

  // The practices are the catalogue's own top-level grouping and are published in German.
  "praktik/Governance und Compliance": {
    name: "Governance und Compliance", kuerzel: "GC",
    description: "Die Stadtwerke legen Rollen, Pflichten und Nachweise fest.",
  },
  "praktik/Berechtigung": {
    name: "Berechtigung", kuerzel: "BER",
    description: "Zugang nur für berechtigte Personen und Systeme.",
  },
  "praktik/Dienstleistersteuerung": {
    name: "Dienstleistersteuerung", kuerzel: "DLS",
    description: "Die Stadtwerke legen fest, welche Anforderungen Dienstleister erfüllen und wie sie die Einhaltung nachweisen müssen.",
  },

  // ── Step 3 · Risikobetrachtung ─────────────────────────────────────────────
  "risk_origin/Organised cybercrime": {
    name: "Organisierte Cyberkriminalität",
    description: "Eine Gruppe erpresst Betreiber kritischer Versorgungsinfrastruktur.",
    motivation: "Lösegeld",
  },
  "risk_origin/State actor": {
    name: "Staatlicher Akteur",
    description: "Der Akteur will die Versorgung durch gezielte Sabotage unterbrechen.",
    motivation: "Sabotage",
  },

  "strategic_scenario/Entry through the manufacturer's remote maintenance": {
    name: "Einstieg über die Fernwartung des Herstellers",
    description: "Der Angreifer kompromittiert den Fernzugang des Herstellers und erreicht darüber das Fernwirknetz.",
  },
  "strategic_scenario/Sabotage of network control": {
    name: "Sabotage der Netzleittechnik",
    description: "Ein staatlicher Akteur verschafft sich dauerhaft Zugriff auf das Leitsystem und manipuliert später gezielt Schaltbefehle.",
  },

  "operational_scenario/Encryption of the control-room systems": {
    name: "Verschlüsselung der Leitstellensysteme",
    description: "Über den Wartungszugang des Herstellers gelangen Angreifer auf die Server der Leitstelle. Sie verschlüsseln die Server und legen damit die Fernsteuerung lahm.",
  },
  // The techniques are MITRE's identifiers and names, cited as published.
  "kill_chain_step/Takeover of the maintenance access": {
    name: "Übernahme des Wartungszugangs",
    description: "Die Angreifer erbeuten die Zugangsdaten des Wartungsdienstleisters.",
    technique: "T1078 Valid Accounts",
  },
  "kill_chain_step/Persistence on the jump host": {
    name: "Dauerhafter Zugriff auf den Jump Server",
    description: "Die Angreifer sichern sich dauerhaft Zugriff auf den Jump Server für die Fernwartung.",
    technique: "T1053 Scheduled Task/Job",
  },
  "kill_chain_step/Move into the control system": {
    name: "Übergang ins Leitsystem",
    description: "Vom Wartungsnetz aus erreichen die Angreifer das Leitsystem.",
    technique: "T1021 Remote Services",
  },
  "kill_chain_step/Encryption of the control-room servers": {
    name: "Verschlüsselung der Leitstellenserver",
    description: "Die Leitstelle kann die Anlagen nicht mehr aus der Ferne steuern.",
    technique: "T1486 Data Encrypted for Impact",
  },
  "operational_scenario/Mis-operation through altered switching commands": {
    name: "Fehlschaltung durch manipulierte Befehle",
    description: "Über einen alten Modemzugang gelangen Angreifer in die Fernwirktechnik. Sie beobachten zunächst den Betrieb und lösen später gezielt eine Fehlschaltung aus.",
  },
  "kill_chain_step/Entry over the legacy dial-up line": {
    name: "Zugriff über ein altes Modem",
    description: "Der Modemzugang führt am gesicherten Netzübergang vorbei direkt zur Fernwirktechnik.",
    technique: "T1133 External Remote Services",
  },
  "kill_chain_step/Reading the telecontrol protocol": {
    name: "Mitlesen des Fernwirkprotokolls",
    description: "Die Angreifer zeichnen Schaltbefehle auf, um die Betriebsabläufe der Anlage zu verstehen.",
    technique: "T0842 Network Sniffing",
  },
  "kill_chain_step/Injection of altered switching commands": {
    name: "Einspielen veränderter Schaltbefehle",
    description: "Die Angreifer trennen gezielt einzelne Netzabzweige von der Versorgung.",
    technique: "T0831 Manipulation of Control",
  },

  "risk_treatment/Secure the remote-maintenance access": {
    name: "Fernwartungszugang absichern",
    owner: "Leiter IT-Betrieb",
    deadline: "2026-10-31",
    justification: "Ein zweiter Faktor und getrennte Netze schränken den Zugriff ein. Die Auswertung der Sitzungsprotokolle ist beauftragt.",
  },
  "risk_treatment/Bring the telecontrol access back to one controlled crossing": {
    name: "Fernzugriff nur über den gesicherten Netzübergang zulassen",
    owner: "Leiter Netzbetrieb",
    deadline: "2027-06-30",
    justification: "Erst der Rückbau der Modemzugänge schließt diesen Zugangsweg. Bis dahin können die Stadtwerke Angriffe über die Modems lediglich erkennen.",
  },

  // ── Step 4 · Umsetzung ─────────────────────────────────────────────────────
  // Eight measures of the institution's own. The 35 the BSI publishes are not here.
  "security_measure/Multi-factor authentication for remote-maintenance access": {
    name: "Mehrfaktor-Authentisierung für den Fernwartungszugang",
    description: "Der Hersteller muss sich für jede freigegebene Wartungssitzung mit einem zweiten Faktor anmelden.",
    mitigations: "M1032",
    verantwortlich: "IT-Betrieb",
    termin: "2026-10-31",
  },
  "security_measure/Maintenance access released only on request": {
    name: "Fernwartung nur nach Freigabe",
    description: "Der Zugang ist grundsätzlich gesperrt. Der Netzbetrieb gibt ihn für jeden Auftrag zeitlich befristet frei.",
    verantwortlich: "IT-Betrieb",
  },
  "security_measure/Separation of the telecontrol network from the office IT": {
    name: "Trennung des Fernwirknetzes von der Büro-IT",
    description: "Getrennte Übertragungswege und ein kontrollierter Übergang zwischen den Zonen.",
    mitigations: "M1030",
    verantwortlich: "Netzbetrieb",
  },
  "security_measure/Evaluation of the remote-maintenance logs": {
    name: "Auswertung der Fernwartungsprotokolle",
    description: "Sitzungsprotokolle werden zentral gesammelt und auf Auffälligkeiten durchgesehen.",
    verantwortlich: "IT-Sicherheit",
    termin: "2027-03-31",
  },
  "security_measure/Offline backup of the control-system configuration": {
    name: "Offline-Sicherung der Leitsystemkonfiguration",
    description: "Die IT sichert die Konfiguration wöchentlich offline. Einmal pro Quartal prüft sie, ob sich das Leitsystem daraus wiederherstellen lässt.",
    verantwortlich: "IT-Betrieb",
  },
  "security_measure/Announced recording of every maintenance session": {
    name: "Wartungssitzungen mit vorherigem Hinweis aufzeichnen",
    description: "Der Wartungsvertrag regelt die Aufzeichnung aller Sitzungen. Bei der Anmeldung erhält der Hersteller einen entsprechenden Hinweis.",
    verantwortlich: "IT-Sicherheit",
  },
  "security_measure/Removal of the legacy dial-up lines": {
    name: "Alte Modemzugänge stilllegen",
    description: "Der Netzbetrieb trennt die sechs verbliebenen Modemverbindungen und bindet die Stationen an das Fernwirknetz an.",
    verantwortlich: "Netzbetrieb",
    termin: "2027-06-30",
  },
  "security_measure/Anomaly detection on the telecontrol protocol": {
    name: "Auffällige Schaltbefehle erkennen",
    description: "Das System vergleicht Schaltbefehle mit dem üblichen Betriebsablauf und meldet Abweichungen an die Leitstelle.",
    verantwortlich: "Netzbetrieb",
    termin: "2027-09-30",
  },

  // ── Step 5 · Monitoring ────────────────────────────────────────────────────
  "audit/Internal audit of remote maintenance": {
    name: "Internes Audit der Fernwartung",
    ziel: "Das Audit prüft, ob der Fernwartungszugang die Anforderungen erfüllt und die Schutzmaßnahmen wirksam sind.",
    umfang: "Die Prüfung umfasst den Zugang des Herstellers zum Leitsystem, den Jump Server und die Aufzeichnungen aller Wartungssitzungen im laufenden Jahr.",
    kriterien: "Das Auditteam befragt den IT-Betrieb, sichtet den Wartungsvertrag und die Sitzungsaufzeichnungen und prüft die Zugriffsregeln auf dem Jump Server.",
    auditteam: "Die interne Revision arbeitet mit einem externen Netzwerkspezialisten zusammen. Beide sind vom Betrieb des Wartungszugangs unabhängig.",
    geplant_fuer: "2026-09-15",
    durchgefuehrt_am: "2026-09-17",
    bericht: "Der Netzbetrieb gibt jeden Wartungsauftrag einzeln frei und zeichnet die Sitzungen wie vorgesehen auf. Für die Auswertung ist jedoch niemand zuständig. Ein Missbrauch könnte daher lange unentdeckt bleiben. Drei der fünf Konten sind durch einen zweiten Faktor geschützt.",
    kommuniziert_an: "Geschäftsführung und Sicherheitsgremium erhielten den Bericht am 24. September 2026, der IT-Betrieb am Folgetag. Der Dienstleister erhielt am 25. September nur die Feststellungen zu seinem eigenen Zugang.",
  },
  "audit/Surveillance audit of the telecontrol network": {
    name: "Überwachungsaudit des Fernwirknetzes",
    ziel: "Das Audit prüft, ob das Fernwirknetz wie geplant von der Büro-IT getrennt ist.",
    umfang: "Geprüft werden der Netzübergang und die sechs Stationen mit Modemzugang.",
    kriterien: "Das Auditteam prüft die Konfiguration des Netzübergangs und kontrolliert stichprobenartig die Modemzugänge vor Ort.",
    auditteam: "Ein für das laufende Jahr beauftragter externer Auditor führt die Prüfung durch.",
    geplant_fuer: "2027-03-10",
  },

  "managementbericht/Management report on information security, first half of 2026": {
    name: "Informationssicherheit im ersten Halbjahr 2026",
    zeitraum: "Januar bis Juni 2026",
    eignung: "Die Stadtwerke haben das Anforderungspaket zusammengestellt und die Schutzmaßnahmen für die Netzleitstelle umgesetzt oder eingeplant. Zwei Schwachstellen bleiben offen. Niemand wertet die Aufzeichnungen der Fernwartung aus, und sechs Stationen sind weiterhin über Modems erreichbar.",
    folgemassnahmen: "Der bereits beschlossene Rückbau der Modemzugänge verzögert sich. Die vorgesehenen Mittel wurden in das Haushaltsjahr 2027 übertragen.",
    rahmenbedingungen: "Seit der Übernahme des Fernwärmenetzes im März betreut die Leitstelle beide Netze. Der Schutzbedarf stieg auf „hoch“. Bei der Überprüfung des Anforderungspakets kamen neun Anforderungen hinzu. Keine davon ist eine MUSS-Anforderung.",
    erfolge_probleme: "Seit Februar setzt der Netzbetrieb bei der Fernwartung schrittweise einen zweiten Faktor ein. Im April wurden zweimal Schaltbefehle über das Wartungs-Gateway eingeschleust. Ein Mitarbeiter der Leitstelle bemerkte die Vorfälle. Die technische Überwachung löste keinen Alarm aus. Die Versorgung blieb stabil.",
    eignung_massnahmen: "Für die bereits umgestellten Konten bestätigt das Freigabeprotokoll, dass der zweite Faktor bei jeder Anmeldung erforderlich war. Die Aufzeichnungen der Wartungssitzungen helfen dagegen bislang nicht, Missbrauch zu erkennen. Künftig soll eine feste Ansprechperson die Aufzeichnungen regelmäßig prüfen.",
    rueckmeldungen: "Im Mai erkundigte sich die Bundesnetzagentur nach der Dauer des Meldeverfahrens. Die Stadtwerke hielten die Meldefrist als eigene Anforderung fest. Das Betriebspersonal akzeptiert den zusätzlichen Zeitaufwand von etwa einer Minute pro Anmeldung. Von Kunden gingen keine Rückmeldungen zur Informationssicherheit ein.",
    planstatus: "Von acht Maßnahmen sind vier umgesetzt und zwei in Arbeit. Die beiden Maßnahmen an den älteren Stationen stehen noch aus. Der Zugang über die Modems bleibt damit unverändert. Für die Netzleitstelle sank die Eintrittswahrscheinlichkeit von „wahrscheinlich“ auf „möglich“ und das Schadensausmaß von „existenzbedrohend“ auf „schwer“.",
    verbesserungen_bericht: "Seit April gilt das schriftliche Verfahren für Ausnahmen. Für beide bisher genehmigten Ausnahmen sind die zuständige Stelle und das Ablaufdatum dokumentiert. Ob die Befristung in der Praxis greift, zeigt sich beim ersten Fristablauf.",
    entscheidungen: "Die Geschäftsführung bestätigte den Rückbau der Modemzugänge für das erste Halbjahr 2027 und legte fest, wer die Sitzungsaufzeichnungen auswertet.",
    massnahmenvorschlaege: "1. Die zuständige Person prüft die Wartungsprotokolle wöchentlich. Der Aufwand beträgt zwei Stunden pro Woche aus der Rufbereitschaft. Zusätzliche Mittel sind nicht erforderlich.\n\n2. Die IT richtet für die beiden verbleibenden Administratorkonten einen zweiten Faktor ein. Dafür sind vier Personentage und 900 Euro für Token vorgesehen.\n\n3. Der Netzbetrieb legt die sechs Modemzugänge still. Geplant sind 25 Personentage und 40.000 Euro, davon 18.000 Euro für 2027.",
    vorgelegt_am: "2026-07-28",
  },

  "niveau_review/Redundant telecoms connection at the legacy stations": {
    name: "Redundante Anbindung der sechs älteren Stationen",
    begruendung: "Die sechs Stationen wechseln im Laufe des Jahres auf das Fernwirknetz. Eine zusätzliche Leitung für die auslaufenden Modemverbindungen würde Mittel binden, die für die Umstellung benötigt werden.",
    decided_on: "2026-05-20",
  },
  "exception/No separate fire compartment in the substation": {
    name: "Kein eigener Brandabschnitt im Umspannwerk",
    begruendung: "Das ältere Stationsgebäude lässt sich nur unterteilen, wenn der Netzbetrieb den betroffenen Abzweig für mehrere Wochen abschaltet. Als Ersatzmaßnahme wurde eine Brandmeldeanlage mit Alarmierung installiert.",
    authorised_by: "Geschäftsführer, auf Vorschlag des Leiters Netzbetrieb",
    decided_on: "2026-07-02",
    valid_until: "2028-12-31",
  },

  "kennzahl/Share of MUSS requirements implemented": {
    name: "Anteil umgesetzter MUSS-Anforderungen",
    description: "Die Stadtwerke erfassen den Anteil erfüllter MUSS-Anforderungen für die Praktik Governance und Compliance separat. Der Messwert bezieht sich auf den Erhebungszeitpunkt.",
    einheit: "%",
  },
  "kennzahl/Privileged accounts with a second factor": {
    name: "Privilegierte Konten mit zweitem Faktor",
    description: "Die Kennzahl erfasst alle Administratorkonten der Stadtwerke. Das Audit zur Fernwartung betrachtet davon nur die fünf Konten des Herstellers.",
    einheit: "%",
  },

  "leitlinie/Information security policy of Riverbend Municipal Utilities": {
    name: "Leitlinie zur Informationssicherheit der Stadtwerke Falkenried",
    version: "2.0",
    strategie: "Die sichere Versorgung mit Strom und Wärme hat Vorrang. Verzögert eine Schutzmaßnahme wichtige Schaltvorgänge, passen wir sie an. In allen anderen Fällen setzen wir die Anforderungen des Katalogs vollständig um. Fernzugriffe auf das Leitnetz sind nur über das Wartungs-Gateway zulässig. Vor jeder Weitergabe von Informationen legen wir fest, wer dafür verantwortlich ist.",
    verpflichtung: "Der Geschäftsführer trägt die Gesamtverantwortung für die Informationssicherheit. Zweimal im Jahr prüft er, ob die Sicherheitsziele zu den Geschäftszielen passen. Der ISB berichtet ihm direkt. Der Geschäftsführer stellt die im Umsetzungsplan vorgesehenen Mittel bereit.",
    dokument: "ISMS-LL-01 Leitlinie Informationssicherheit, v2.0",
    freigegeben_durch: "Geschäftsführer",
    freigegeben_am: "2026-02-14",
  },

  // ── Step 6 · Verbesserung ──────────────────────────────────────────────────
  "abweichung/Maintenance sessions are recorded but never read": {
    name: "Wartungsprotokolle bleiben ungeprüft",
    description: "Das System zeichnet die Wartungssitzungen des Herstellers auf. Eine regelmäßige Auswertung findet bislang nicht statt.",
    ursache: "Bei der Einrichtung der Aufzeichnung blieb die Auswertung ungeklärt. Im Betriebshandbuch fehlen sowohl die Zuständigkeit als auch das Prüfintervall.",
  },
  "abweichung/The role description is out of date": {
    name: "Die Rollenbeschreibung ist veraltet",
    description: "Die Stelle ist besetzt. Die Rollenbeschreibung verweist noch auf die vorherige Fassung des Regelwerks.",
  },
  "verbesserung/Log review into the operating manual, with a named reviewer": {
    name: "Wöchentliche Prüfung der Wartungsprotokolle festlegen",
    description: "Die IT bindet die Wartungsprotokolle in die zentrale Auswertung ein. Im Betriebshandbuch hält sie fest, wer die Protokolle wöchentlich prüft.",
    vorteile_nachteile: "Die Rufbereitschaft benötigt dafür etwa zwei Stunden pro Woche. So fallen auch unbeobachtete Sitzungen spätestens nach sieben Tagen auf.",
    verantwortlich: "M. Adler",
    faellig: "2026-10-31",
    wirksamkeit_ergebnis: "Am 4. November 2026 fand außerhalb der Dienstzeit eine Testsitzung statt. Sie erschien erst nach drei Tagen in der Wochenauswertung. Um das Ziel von einem Tag zu erreichen, muss die Auswertung häufiger stattfinden.",
  },
  "verbesserung/Second factor for the manufacturer's remote maintenance": {
    name: "Zweiter Faktor für die Fernwartung des Herstellers",
    description: "Der Wartungszugang wird bereits überwacht. Mit einem zweiten Faktor reichen gestohlene Zugangsdaten allein nicht mehr aus, um sich anzumelden.",
    vorteile_nachteile: "Der zusätzliche Schutz setzt voraus, dass der Hersteller einen Token bereithält. Im Notfall kann die Anmeldung dadurch länger dauern.",
    verantwortlich: "S. Brandt",
    faellig: "2027-03-31",
  },

  "paket_review/Annual reading of the requirement package 2026": {
    name: "Jährliche Auswertung des Anforderungspakets 2026",
    durchgefuehrt_am: "2026-03-31",
    faellig: "2026-03-31",
    betrachtet: "Die Prüfung berücksichtigt den Wechsel der Zählerablesung zum neuen Messstellenbetrieb, zwei ferngesteuerte Umspannwerke, die Zusammenlegung von IT und Netzbetrieb sowie das NIS2-Umsetzungsgesetz.",
    ergebnis: "Das Anforderungspaket deckt das Leitsystem und die Verbrauchsabrechnung weiterhin ab. Für den Messstellenbetrieb fehlten dagegen Anforderungen, weil seine Zielobjekte keiner Katalogkategorie zugeordnet waren.",
    anpassungen: "Die Stadtwerke haben den Messstellenbetrieb klassifiziert und seine beiden Zielobjekte den passenden Kategorien zugeordnet. Die erneute Ableitung ergab 41 zusätzliche Anforderungen. Drei davon wurden mit dokumentierter Begründung als nicht zutreffend ausgeschlossen.",
    abgestimmt_mit: "Netzbetrieb, Kundenservice, Datenschutzbeauftragter",
    verantwortlich: "M. Adler",
  },
  "paket_review/Annual reading of the requirement package 2027": {
    name: "Jährliche Auswertung des Anforderungspakets 2027",
    faellig: "2027-03-31",
    verantwortlich: "M. Adler",
  },
  "nachverfolgung/Q3/2026 status round": {
    name: "Umsetzungsstand im 3. Quartal 2026",
    durchgefuehrt_am: "2026-09-30",
    ursache: "Beide offenen Maßnahmen hängen vom Hersteller ab. Der Wartungsvertrag deckt den benötigten Token noch nicht ab. Für die Auswertung der Protokolle fehlt das vereinbarte Exportformat. Eine höhere interne Priorität hätte die Umsetzung daher nicht beschleunigt.",
    planaenderung: "Die Frist für den zweiten Faktor verschiebt sich vom 31. Dezember 2026 auf den 31. März 2027. Zuvor muss der Wartungsvertrag ergänzt werden. Der Termin für die Protokollauswertung bleibt unverändert, da er bereits nach den Vertragsgesprächen liegt.",
    kommuniziert_an: "Geschäftsleitung, IT-Betrieb, Netzbetrieb",
    verantwortlich: "M. Adler",
  },
  "nachverfolgung/Q4/2026 status round": {
    name: "Umsetzungsstand im 4. Quartal 2026",
    verantwortlich: "M. Adler",
  },
};

/** The study's own free text. `sector` is deliberately absent - it is matched literally
 *  against the sectors in calibration.ts, and a translated one silently loses the rate
 *  exception. `organization` is an invented name and is given its German form. */
export const STUDY_DE: { name: string; organization: string; scope: string } = {
  name: "Stadtwerke Falkenried – Sicherheit der Netzleitstelle (Beispiel)",
  organization: "Stadtwerke Falkenried",
  scope: "Die Studie umfasst die Netzleitstelle, die Fernwirktechnik und die dafür benötigten Systeme der Verwaltungs-IT am Hauptstandort.",
};

/** The edits the log carries, keyed by the English comment. `from`/`to` are given only
 *  where the changed field holds text: an enum value ("normal" → "hoch") is data. */
export const LOG_DE: Record<string, { comment: string; from?: string; to?: string }> = {
  "Raised to hoch after the site visit: a mis-operation reaches supply directly. This is what opened the risk consideration.": {
    comment: "Die Begehung ergab, dass eine Fehlschaltung die Versorgung unmittelbar gefährdet. Der Schutzbedarf wurde auf „hoch“ angehoben und die Risikobetrachtung eingeleitet.",
    // protection_need normal → hoch is an enum value and stays as it is.
  },
  "Found during the asset survey - six stations still answer on the old dial-up line.": {
    comment: "Bei der Bestandsaufnahme waren sechs Stationen noch über ihre alten Modems erreichbar.",
    from: "Mit der Einführung des Fernwirknetzes stillgelegt.",
    // ...and the `to` is the description the record ends up with, word for word.
    to: "Sechs Stationen sind noch über Modems erreichbar, die vor dem Aufbau des Fernwirknetzes installiert wurden.",
  },
  "Verified during the maintenance window: the second factor is enforced for every session of the provider.": {
    comment: "Bei der Prüfung im Wartungsfenster verlangten die bereits umgestellten Konten bei jeder Anmeldung einen zweiten Faktor.",
  },
  "The access is disabled by default and opened per assignment; the release log was sampled for the last quarter.": {
    comment: "Der Netzbetrieb gibt den ansonsten gesperrten Zugang für jeden Auftrag einzeln frei. Das Freigabeprotokoll des letzten Quartals wurde stichprobenartig geprüft.",
  },
  "After taking over the district-heating network the process covers both.": {
    comment: "Seit der Übernahme des Fernwärmenetzes betreut die Leitstelle beide Netze.",
    from: "Die Leitstelle überwacht und steuert das Stromnetz rund um die Uhr.",
    to: "Die Leitstelle überwacht und steuert das Strom- und das Fernwärmenetz rund um die Uhr. Bei einem Ausfall können Haushalte ohne Strom oder Wärme bleiben.",
  },
};

const textFields = (() => {
  const m = new Map<string, Set<string>>();
  for (const t of DEFAULT_TAXONOMY.entityTypes) {
    m.set(t.key, new Set(t.fields.filter((f) => f.type === "text" || f.type === "textarea").map((f) => f.key)));
  }
  return m;
})();

/** True for a record this file may rewrite: invented, and not the publisher's.
 *
 *  A requirement is the publisher's - EXCEPT the one the method asks the institution to
 *  write itself (STM.2.1.6/.7), which is this file's own sentence. `herkunft` is what tells
 *  the two apart, and the delivery to the BSI already selects on it. */
export const isOurs = (e: EntityRecord): boolean =>
  !e.values.framework
  && (e.type !== "requirement" || String(e.values.herkunft ?? "").startsWith("Own"));

/** Rewrite the invented records in place. Anything the table names that is not a text
 *  field of that type is skipped rather than written: the promise that only text moves is
 *  kept here, not only in the check. */
export function germanizeEntities(entities: EntityRecord[]): void {
  for (const e of entities) {
    if (!isOurs(e)) continue;
    const words = SAMPLE_DE[`${e.type}/${String(e.values.name ?? "")}`];
    if (!words) continue;
    const allowed = textFields.get(e.type);
    for (const [k, v] of Object.entries(words)) {
      if (allowed?.has(k) && typeof e.values[k] === "string") e.values[k] = v;
    }
  }
}

/** ...and the log's comments, with the before and after of a text change. Called before
 *  the log is sealed: the seal hashes the values, so a rewrite afterwards would break the
 *  chain rather than translate it. */
export function germanizeLog(pending: LogInput[]): void {
  for (const p of pending) {
    const de = p.comment ? LOG_DE[p.comment] : undefined;
    if (!de) continue;
    p.comment = de.comment;
    for (const c of p.changes ?? []) {
      if (de.from !== undefined && typeof c.from === "string") c.from = de.from;
      if (de.to !== undefined && typeof c.to === "string") c.to = de.to;
    }
  }
}

/** The study's own fields. */
export function germanizeStudy(s: Study): void {
  if (STUDY_DE.name) s.name = STUDY_DE.name;
  if (STUDY_DE.organization) s.organization = STUDY_DE.organization;
  if (STUDY_DE.scope) s.scope = STUDY_DE.scope;
}
