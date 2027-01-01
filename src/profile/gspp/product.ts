// What this build is called, and how it looks. Changing the name is this one file.
//
// "IT-Grundschutz" and "Grundschutz++" are the BSI's own terms for the method. Naming the
// method a product implements is descriptive use; naming the PRODUCT after it would claim
// the BSI's mark. Hence a name of our own plus a descriptive line.
//
// A tessera was the tablet carrying the watchword, passed from sentry to sentry through
// the night - and the single stone a mosaic is composed of. Both readings are the work:
// the round that keeps watch, and the picture that only exists once the pieces are laid.
import { t as tr } from "../../domain/i18n";
import type { Product } from "../../domain/types";
import { THEME } from "./theme";
import { STYLES, REPORT_STYLES } from "./styles";
import { ownRequirementsOscal } from "./oscalexport";
import { referenceDocumentsHtml } from "./referencedocs";

export const PRODUCT: Product = {
  name: "Aurelian Tessera++",
  tagline: "BSI Grundschutz implemented",
  // The method is published in German and the institutions that apply it work in German.
  // What a reader's browser asks for still wins; this is what answers when it asks for
  // something no table here has.
  language: "de",
  mark: "Aurelian Tessera",
  samplePlace: "grid",
  source: "github.com/aurelian-risk/aurelian-tessera",
  // The read-only view of the model is where a reader goes to see the BSI's own structure -
  // the practices, the class tree, which fields the publication fills. "Explore" says
  // nothing about that; the method's name does.
  exploreLabel: "Grundschutz++",
  // STM.2.1.6 ends with "dem BSI zugestellt": a requirement written because the catalogue
  // reaches an asset with nothing is handed back to the office that publishes the
  // catalogue, in the form the library is published in. The writer is in the profile - the
  // engine offers the entry and takes the finished file.
  exports: [{
    // Not a document to read: the requirements written here because the catalogue reaches
    // an asset with nothing, as a file in the form the library is published in, for the
    // office that publishes it. They stand in the report as records like any other.
    id: "gspp-own-requirements",
    get label() { return tr("ui.gspp.oscal", "Export own requirements for the BSI"); },
    get hint() { return tr("ui.gspp.oscal-hint", "Download OSCAL for separate submission · STM.2.1.6"); },
    run: ownRequirementsOscal,
  }, {
    // The BSI has published no certification scheme for Grundschutz++, so this is the set
    // published for the classic certification, named as that set. Beside the report, not
    // instead of it: the report is the security concept the method itself names, and it
    // carries what those seven documents have no place for - the document control, the
    // change record with its integrity, the matrix, the chains.
    id: "gspp-reference-documents-html",
    get label() { return tr("ui.gspp.documents", "Reference documents A.0-A.6"); },
    get hint() { return tr("ui.study.print", "rendered · print-ready · new tab"); },
    open: true,
    run: referenceDocumentsHtml,
  }],
  // The method is the BSI's work; this is the acknowledgement of that, not a licence
  // notice - those travel with the documents that quote the ruleset, and stand in NOTICE.md.
  credit: {
    // The sidebar is 203px wide and the office's full name took six lines of it. The
    // abbreviation is the one the office uses itself; the full name is the link's title
    // here, and stands unabbreviated in NOTICE.md and in every document this build
    // generates, which is where the licence actually asks for it.
    text: "Method: Grundschutz++ © BSI, CC\u00a0BY\u2011SA\u00a04.0",
    hover: "Bundesamt für Sicherheit in der Informationstechnik",
    url: "https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek",
  },
  // CC BY-SA 4.0 asks for the creator, a link, the licence and an indication of what was
  // changed. The build carries the ruleset, so it carries the notice too - in the
  // application and in every document it generates.
  attribution: [{
    title: "Anwenderkatalog Grundschutz++",
    holder: "Bundesamt für Sicherheit in der Informationstechnik",
    licence: "CC BY-SA 4.0",
    url: "https://github.com/BSI-Bund/Stand-der-Technik-Bibliothek",
    changesDe: "Aus OSCAL in das Datenmodell von Tessera übernommen. Parameter wurden in die Texte eingesetzt. Die Eigenschaft alt-identifier und im Modell nicht definierte Eigenschaften wurden ausgelassen.",
    changes: "read from OSCAL into this application's own structure; parameter placeholders resolved into the prose; the alt-identifier property and properties this taxonomy does not declare are not carried",
  }],
  // A security concept is read beside the BSI's own publication, so the tool is set the
  // way that publication is: light, ruled, and printed rather than assembled.
  scheme: "light",
  theme: THEME,
  styles: STYLES,
  // What the method calls its deliverable: a security concept, handed to an auditor
  // beside the BSI's own publication and set the same way.
  documentTitle: "Security concept to Grundschutz++",
  reportCss: REPORT_STYLES,
};

export type { Product };
