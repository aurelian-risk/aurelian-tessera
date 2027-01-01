// SPDX-License-Identifier: MPL-2.0 · Copyright (c) Aurelian-Risk
import { Icon } from "./ui";
import { useState } from "react";
import { t as tr } from "../domain/i18n";
import { PRODUCT } from "../profile";

/** How the example's attack gets in, and where it arrives. */
const PLACES = {
  hospital: { way: <><rect x="7" y="12" width="42" height="32" rx="3" /><path d="m8 14 20 16 20-16M8 43l14-17m26 17L34 26" /></>,
    end: <><path d="M4 48h48M13 48V7h30v41M13 22H6v26m37-26h7v26M23 48V36h10v12M28 13v13m-6-6.5h12" /></> },
  grid: { way: <><circle cx="17" cy="28" r="10" /><circle cx="17" cy="28" r="3" /><path d="M27 28h24v8M42 28v6" /></>,
    end: <><rect x="6" y="9" width="44" height="28" rx="2" /><path d="M28 37v9M17 46h22M31 14l-9 11h7l-3 8 9-11h-7z" /></> },
};

/** A short, illustrative reading of the example study. No study is created here. */
export function SamplePath({ onLoad }: { onLoad: () => void }) {
  const place = PRODUCT.samplePlace ?? "hospital";
  const [controls, showControls] = useState(false);
  const steps = [
    {
      icon: PLACES[place].way,
      title: tr("ui.path.email", "Maintenance provider"),
      risk: tr("ui.path.phishing", "A phishing email reaches the IT provider."),
      control: tr("ui.path.gateway", "An email gateway filters malicious attachments.")
    },
    {
      icon: <><rect x="9" y="10" width="38" height="28" rx="2" /><path d="M9 38 4 46h48l-5-8M20 24h16m-6-6 6 6-6 6" /></>,
      title: tr("ui.path.access", "Remote access"),
      risk: tr("ui.path.credentials", "The attackers use stolen credentials to enter the hospital network."),
      control: tr("ui.path.mfa", "MFA requires a second factor even with the right password.")
    },
    {
      icon: PLACES[place].end,
      title: tr("ui.path.hospital", "Clinical systems"),
      risk: tr("ui.path.loss", "Ransomware encrypts the patient database and disrupts emergency care."),
      control: tr("ui.path.recovery", "Offline backups let the hospital restore patient records.")
    },
  ];
  return (
    <figure className="sample-path">
      <figcaption><small>{tr("ui.path.preview", "Sample study · not loaded")}</small>{tr("ui.path.caption", "Riverside General Hospital")}</figcaption>
      <div className="path-modes" role="group" aria-label={tr("ui.path.mode", "Scenario view")}>
        <button type="button" aria-pressed={!controls} onClick={() => showControls(false)}>{tr("ui.path.attack", "Attack path")}</button>
        <button type="button" aria-pressed={controls} onClick={() => showControls(true)}>{tr("ui.path.controls", "Safeguards")}</button>
      </div>
      <ol aria-live="polite">
        {steps.map(({ icon, title, risk, control }, i) => (
          <li key={i}>
            <svg viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
              {icon}
              {controls && <g><circle cx="45" cy="40" r="10" fill="var(--primary)" /><path d="m40 40 4 4 6-8" stroke="var(--primary-fg)" /></g>}
            </svg>
            <div><strong>{title}</strong>{controls ? control : risk}</div>
          </li>
        ))}
      </ol>
      <button className="btn primary" onClick={onLoad}><Icon.spark /> {tr("ui.dashboard.load-sample-study", "Load sample study")}</button>
    </figure>
  );
}
