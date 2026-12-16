// Case 05 — The Inside Job (finale: all four control failures, one person)
const R = (k, ...c) => ({ k, c }), L = (k, t) => ({ k, t }), P = (k, t) => ({ k, t });
export default {
  id: 'c5', no: 5, title: 'The Inside Job', thumb: 'c5',
  area: 'Management Override · Privileged Access',
  briefing: [
    "Four cases. A leaver who walked back in. A midnight release that skimmed paise. A vendor approved by its own creator. Backups that forgot the audit trail. Four different control failures — and the same initial whispering through all of them. K.",
    "This morning the Audit Committee chair called me. Kiran Varma has resigned, effective in thirty days, and he wants a 'clean' ITGC report before he goes. The board has authorised a forensic review of his accounts and devices. Quietly.",
    "This is the one that matters. Connect the threads with evidence that would stand up in front of the Audit Committee — not hunches. Then decide what we say, and to whom.",
  ],
  objectives: [
    ['Prove who sent the "— K" message and made the midnight call', ['sim', 'call']],
    ['Prove who is behind KV Holdings and where the money went', ['mca', 'money']],
    ['Show how he moved the money and hid the trail', ['si09', 'laptop']],
    ['Explain why no control stopped him', ['priv', 'pam']],
  ],
  minKeys: 6,
  clues: {
    sim: { key: true, t: 'The "K" number is Kiran\'s company SIM', n: 'Corporate mobile register: +91 90000 41771 is a NovaPay SIM issued to Kiran Varma (CTO) since 2023.' },
    call: { key: true, t: 'Midnight call to Arjun came from it', n: 'Arjun\'s company phone: incoming call from +91 90000 41771 on 17-Nov at 23:31, 6 min 12 s — 13 minutes before CHG-4471 was raised.' },
    mca: { key: true, t: 'Kiran is designated partner of KV Holdings', n: 'MCA master data: KV Holdings LLP — designated partners Kiran Varma and Anitha Varma. Incorporated 22-Jul-2026.' },
    money: { key: true, t: '₹38.6 lakh in, ₹36 lakh out to Kiran', n: 'HDFC statement (…4471): three credits from NovaPay totalling ₹38,62,500; ₹36,00,000 transferred onward to an account held by Kiran Varma.' },
    si09: { key: true, t: 'Kiran created the sweep instruction', n: 'Treasury standing instruction SI-09 (sweep NP-SUSP-0099 → vendor clearing) was created on 16-Nov by kiran.v using SYSADMIN — the day before the skim went live.' },
    laptop: { key: true, t: 'The stolen settlement file is on his laptop', n: 'Forensic image of NP-LT-0007 (Kiran): MERCH_SETTLEMENT_OCT.xlsx received via WhatsApp Desktop 03-Nov 02:35, and skim_model.xlsx estimating ₹2.4 lakh/day from rounding.' },
    priv: { key: true, t: 'Kiran holds keys to everything', n: 'Kiran\'s accounts: Domain Admins, NovaLedger SYSADMIN, Jenkins admin, Vault break-glass with SELF approval. No one reviews his activity.' },
    pam: { key: true, t: 'Nobody reviews privileged sessions', n: 'PAM review log: privileged-session reviews are performed by the CTO\'s office. Last review of CTO sessions: never.' },
    rohitid: { key: false, t: 'Rohit recognises the number', n: 'Rohit confirms +91 90000 41771 is the number that promised to clear his F&F in exchange for the settlement export.' },
    vikram: { key: false, herring: true, t: 'Vikram approved the month-end sweep', n: 'Vikram\'s November sign-off includes the SI-09 sweep — but standing instructions run without per-run approval. A weak review, not the scheme.' },
    resign: { key: false, t: 'Kiran is leaving for a rival', n: 'Kiran\'s resignation names a start date at a competing payments firm on 10-Jan-2027 — after the audit report is due.' },
  },
  docs: [
    { id: 'memo', icon: 'memo', title: 'Audit Committee Mandate', kind: 'memo', sys: 'NovaPay Board · Audit Committee · Strictly Confidential',
      head: { to: 'Meera Iyer, Lantern & Ledger', from: 'Chair, Audit Committee', date: '08-Dec-2026', subj: 'Authorisation — forensic review of privileged accounts' },
      items: [
        P(null, 'The Committee authorises a confidential review of accounts, devices and corporate phones used by the office of the CTO, from 01-Jul-2026.'),
        P(null, 'Evidence is to be preserved with chain of custody. Findings are to be reported to the Committee directly, not to management.'),
        P(null, 'The CEO and CFO have been informed. The CTO has not.'),
      ] },
    { id: 'thr', icon: 'memo', title: 'Your Loose Threads', kind: 'memo', sys: 'Workpaper · Cross-case summary',
      head: { subj: 'What the first four cases left open' },
      items: [
        P(null, 'Case 01: Rohit exported the settlement file for an unsaved WhatsApp number that signed "— K".'),
        P(null, 'Case 02: Arjun pushed the rounding skim after a late call from "KV".'),
        P(null, 'Case 03: Sri Sai\'s bank account HDFC …4471 belongs to KV Holdings LLP, signatory "K. Varma".'),
        P(null, 'Case 04: kiran.v checked out sa_novaledger six minutes before the audit trail was truncated.'),
      ] },
    { id: 'sim', icon: 'table', title: 'Corporate Mobile Register', kind: 'table', sys: 'NovaPay Admin · Corporate SIMs (Airtel CUG) · Dec-2026',
      cols: ['Number', 'Issued to', 'Designation', 'Since'],
      rows: [
        R(null, '+91 90000 41702', 'Vikram Rao', 'Financial Controller', 'Apr-2021'),
        R(null, '+91 90000 41735', 'Sneha Reddy', 'Change Manager', 'Jan-2024'),
        R('sim', '+91 90000 41771', 'Kiran Varma', 'Chief Technology Officer', 'Feb-2023'),
        R(null, '+91 90000 41790', 'Arjun Mehta', 'Senior Developer', 'Jun-2024'),
      ] },
    { id: 'cdr', icon: 'log', title: 'Call Log: Arjun\'s Phone', kind: 'log', sys: 'Airtel CUG · Call detail record · +91 90000 41790 · 17–18 Nov 2026',
      items: [
        L(null, '17-Nov 19:02  OUT  +91 98480 22xxx (Home)        00:03:41'),
        L('call', '17-Nov 23:31  IN   +91 90000 41771               00:06:12'),
        L(null, '17-Nov 23:44  OUT  +91 90000 41771               00:00:00 (missed)'),
        L(null, '18-Nov 09:03  OUT  +91 90000 41735 (Sneha Reddy)  00:02:10'),
      ] },
    { id: 'mca', icon: 'ticket', title: 'MCA: KV Holdings LLP', kind: 'ticket', sys: 'Ministry of Corporate Affairs · LLP master data · fetched 08-Dec-2026',
      items: [
        R(null, 'LLPIN', 'ACQ-4471'),
        R(null, 'Name', 'KV HOLDINGS LLP'),
        R(null, 'Date of incorporation', '22-Jul-2026'),
        R(null, 'Registered office', 'Flat 402, Sri Sai Residency, Kondapur, Hyderabad 500084'),
        R('mca', 'Designated partners', 'KIRAN VARMA (DIN 0981xxxx) · ANITHA VARMA (DIN 0981xxxx)'),
      ] },
    { id: 'bank', icon: 'table', title: 'HDFC Statement …4471', kind: 'table', sys: 'HDFC Bank · Current A/c XXXX4471 · KV Holdings LLP · produced under board authority',
      cols: ['Date', 'Narration', 'Credit (₹)', 'Debit (₹)'],
      rows: [
        R(null, '24-Oct-2026', 'NEFT CR NOVAPAY PAYMENTS PVT LTD PR-1187', '14,40,000', ''),
        R(null, '11-Nov-2026', 'NEFT CR NOVAPAY PAYMENTS PVT LTD PR-1203', '16,81,000', ''),
        R(null, '30-Nov-2026', 'NEFT CR NOVAPAY PAYMENTS PVT LTD PR-1244', '7,41,500', ''),
        R('money', '01-Dec-2026', 'IMPS DR TO KIRAN VARMA A/C XXXX0912 (SBI)', '', '36,00,000'),
        R(null, '01-Dec-2026', 'CHG / GST', '', '590'),
      ] },
    { id: 'si', icon: 'log', title: 'Treasury Standing Instr.', kind: 'log', sys: 'NovaLedger Treasury · CE_STANDING_INSTRUCTIONS · audit',
      items: [
        L(null, 'SI-04  created 2024-04-01  by t.ops     sweep NP-OPS-* → main collection'),
        L('si09', 'SI-09  created 2026-11-16 22:18  by kiran.v (resp=SYSADMIN)  sweep NP-SUSP-0099 → VENDOR_CLEARING  approval=not required (system default)'),
        L('vikram', 'SI-09  executed 2026-11-30 14:02  ₹7,41,382.17  month-end pack signed: v.rao'),
      ] },
    { id: 'lt', icon: 'log', title: 'Forensic Image: NP-LT-0007', kind: 'log', sys: 'Forensic imaging · Kiran Varma\'s laptop · hash verified · chain of custody FC-26-118',
      items: [
        L(null, 'C:\\Users\\kiran.v\\Documents\\Board\\Q3_tech_update.pptx   modified 05-Dec-2026'),
        L('laptop', 'C:\\Users\\kiran.v\\Downloads\\MERCH_SETTLEMENT_OCT.xlsx   created 03-Nov-2026 02:35  source=WhatsApp Desktop'),
        L('laptop', 'C:\\Users\\kiran.v\\OneDrive\\Personal\\skim_model.xlsx   "rounding DOWN → ₹2.4L/day @ current TPS"'),
        L(null, 'Browser history 15-Nov 22:51: "veeam exclude schema from backup job"'),
        L(null, 'Recycle Bin: KVH_partnership_deed.pdf (deleted 06-Dec-2026)'),
      ] },
    { id: 'priv', icon: 'table', title: 'Privileged Access: kiran.v', kind: 'table', sys: 'IAM extract · Accounts and entitlements for Kiran Varma · 08-Dec-2026',
      cols: ['System', 'Entitlement', 'Approved by', 'Last reviewed'],
      rows: [
        R(null, 'Active Directory', 'Domain Admins', 'self (2023)', 'never'),
        R('priv', 'NovaLedger', 'SYSADMIN (all responsibilities)', 'self (2023)', 'never'),
        R(null, 'Jenkins', 'Overall/Administer', 'self (2024)', 'never'),
        R('priv', 'HashiCorp Vault', 'break-glass, self-approval', 'self (2024)', 'never'),
      ] },
    { id: 'pam', icon: 'memo', title: 'PAM Review Procedure', kind: 'memo', sys: 'NovaPay IT · PROC-IS-22 · Owner: Office of the CTO',
      head: { subj: 'Monthly review of privileged sessions' },
      items: [
        P(null, '1. The CTO office exports privileged sessions from Vault and bastion monthly.'),
        P('pam', '2. Reviewer: CTO or delegate. Sessions of the reviewer are out of scope "to avoid circular review".'),
        P(null, '3. Exceptions are reported to the CTO.'),
      ] },
    { id: 'res', icon: 'mail', title: 'Email: resignation', kind: 'email', sys: 'Outlook · 1 message',
      head: { from: 'Kiran Varma <kiran.v@novapay.in>', to: 'CEO; HR', date: 'Fri 05-Dec-2026 18:40', subj: 'Resignation' },
      items: [
        P(null, 'Please accept my resignation as CTO, effective 04-Jan-2027. It has been an honour to build NovaPay\'s technology.'),
        P('resign', 'I will be joining PayOrbit as CTO from 10-Jan-2027. I request that the ITGC audit be closed before my exit so that my successor inherits a clean slate.'),
      ] },
  ],
  talks: [
    { who: 'rohit', intro: 'Former Finance Analyst · cooperating witness', nodes: {
      start: { t: "My lawyer says I should help you. I'll tell you anything if it helps my case.", ch: [
        { t: 'Is +91 90000 41771 the number that messaged you?', req: 'sim', to: 'id', sc: 1 },
        { t: 'Tell me again what the message said.', to: 'msg', sc: 1 },
      ] },
      msg: { t: "Send the October merchant settlement export and your F&F will be cleared by Monday. — K.", ch: [
        { t: 'Is +91 90000 41771 the number that messaged you?', req: 'sim', to: 'id', sc: 1 },
      ] },
      id: { t: "...Yes. 41771. I still have it in my call history — they called once to check I'd sent it. My F&F was cleared two days later. I thought Finance did it.", gain: 'rohitid', end: true },
    } },
    { who: 'meera', intro: 'Engagement Partner · your reviewer', nodes: {
      start: { t: "Before you walk into that room — tell me what you have. Not what you believe.", ch: [
        { t: 'His SIM sent the "K" message and made the midnight call to Arjun.', req: 'call', to: 'a', sc: 1 },
        { t: 'I think it is obviously Kiran.', to: 'feel', sc: -1 },
      ] },
      feel: { t: "'Obviously' is not an audit opinion. Evidence. Try again.", to: 'start' },
      a: { t: "Good. Communication. Now money — a skim nobody benefits from is just a bug.", ch: [
        { t: 'KV Holdings is his LLP, and ₹36 lakh went from it to his own account.', req: 'money', to: 'b', sc: 1 },
      ] },
      b: { t: "Motive and benefit. And the means? How did one man bend four controls?", ch: [
        { t: 'He has self-approved admin everywhere, and his own sessions are excluded from review.', req: 'pam', to: 'c', sc: 1 },
      ] },
      c: { t: "That's management override. Remember who we report this to: the Audit Committee — not the CEO, and certainly not him. Go and hear what he has to say. Don't threaten. Let the evidence speak.", end: true },
    } },
    { who: 'kiran', req: ['sim', 'mca'], intro: 'Chief Technology Officer · final interview', nodes: {
      start: { t: "Back again. I've read your four findings — process gaps, careless staff. I'll make sure they're fixed before I leave. Shall we close the audit?", ch: [
        { t: '+91 90000 41771 is your company SIM. It messaged Rohit and called Arjun at 23:31.', req: 'call', to: 'phone', sc: 2 },
        { t: 'Tell me about KV Holdings LLP.', req: 'mca', to: 'kvh', sc: 1 },
        { t: "You're going to prison, Kiran.", to: 'threat', sc: -2 },
      ] },
      threat: { t: "I'd choose your next words very carefully. I have lawyers who bill more per hour than you earn in a week.", to: 'start' },
      phone: { t: "People borrow phones. My SIM was in a spare handset in the office. Anyone could have used it.", ch: [
        { t: 'Then why is the settlement file on your laptop, received at 02:35?', req: 'laptop', to: 'file', sc: 2 },
        { t: 'Tell me about KV Holdings LLP.', req: 'mca', to: 'kvh', sc: 1 },
      ] },
      kvh: { t: "A family investment vehicle. My wife manages it. I'm a passive partner.", ch: [
        { t: 'It received ₹38.6 lakh from NovaPay, and ₹36 lakh went to your SBI account the next day.', req: 'money', to: 'money', sc: 2 },
      ] },
      file: { t: "...", ch: [
        { t: 'It received ₹38.6 lakh from NovaPay, and ₹36 lakh went to your SBI account.', req: 'money', to: 'money', sc: 2 },
        { t: 'You created SI-09 the night before the skim went live.', req: 'si09', to: 'money', sc: 2 },
      ] },
      money: { t: "You know what this company paid me for building everything they own? A title, and ESOPs that vest after I'm gone. I designed every control you tested. I know exactly where they don't look. Nobody was supposed to miss a few paise.", ch: [
        { t: 'And the audit trail at 01:58 on 3rd December?', to: 'trail', sc: 1 },
        { t: 'This goes to the Audit Committee today.', to: 'end', sc: 1 },
      ] },
      trail: { t: "Audit trails are for people who expect to be audited. I didn't expect you.", to: 'end' },
      end: { t: "Do what you have to do. I'll be speaking to my lawyer.", end: true },
    } },
  ],
  sample: { id: 'WP-PAM', title: 'Sample Test: Privileged Access', instr: 'Test 6 privileged accounts: approved by someone other than the user, individually accountable, and reviewed independently in the last quarter.',
    cols: ['Account', 'Access', 'Approved by', 'Last independent review'],
    rows: [
      { c: ['ravi.t', 'Domain Admins', 'CISO (2025)', 'Oct-2026 by CISO'], ex: false, why: 'Approved and reviewed by someone else.' },
      { c: ['kiran.v', 'Domain Admins, SYSADMIN, Vault break-glass', 'self', 'never'], ex: true, why: 'Self-approved, and his own sessions are excluded from review.' },
      { c: ['dba.suresh', 'Vault checkout sa_novaledger', 'Change ref on each checkout', 'Oct-2026 by CISO'], ex: false, why: 'Checkouts tied to change tickets and reviewed.' },
      { c: ['deploy_admin', 'Jenkins prod deploy', 'n/a (shared)', 'never'], ex: true, why: 'Shared password, no individual accountability, never rotated.' },
      { c: ['lakshmi.n', 'Veeam administrator', 'Head of Infra (2025)', 'Sep-2026 by Head of Infra'], ex: false, why: 'Approved and reviewed — her failure was process, not access.' },
      { c: ['sa_novaledger', 'DB owner (interactive logon)', 'n/a (service)', 'never'], ex: true, why: 'Service account used interactively from the bastion with no review.' },
    ] },
  report: [
    { q: 'Who was behind all four control failures?', kind: 'who', a: 3, opts: [
      { t: 'Arjun Mehta', img: 'arjun' }, { t: 'Farhan Qureshi', img: 'farhan' }, { t: 'Vikram Rao', img: 'vikram' },
      { t: 'Kiran Varma — CTO, using his privileged access and authority', img: 'kiran' }] },
    { q: 'What is the overarching control failure?', a: 1, opts: [
      { t: 'A one-off backup configuration error' },
      { t: 'Management override: unrestricted, self-approved privileged access with no independent monitoring, used to defeat access, change, SoD and backup controls' },
      { t: 'Weak password policy' }, { t: 'Insufficient storage capacity' }] },
    { q: 'What is the root cause?', a: 0, opts: [
      { t: 'Too much power in one role: the CTO approved his own access, owned the review of privileged activity and was excluded from it, so no one independent ever looked at what he did' },
      { t: 'Junior staff did not follow procedures' }, { t: 'The audit was performed too late in the year' }, { t: 'NovaLedger is an outdated system' }] },
    { q: 'What do you recommend — and to whom?', a: 2, opts: [
      { t: 'Ask the CTO to fix the four findings before he leaves' },
      { t: 'Report to the CEO and let management decide' },
      { t: 'Report directly to the Audit Committee: suspend Kiran\'s access now and preserve evidence, commission a forensic investigation and legal action, move privileged-access ownership and review to an independent function with session recording, and remediate all four ITGC findings' },
      { t: 'Issue a clean report — he is leaving anyway' }] },
  ],
  debrief: {
    win: "Four controls, one man, and a trail he thought he had erased. You didn't guess — you proved it, and you reported it to the only people who could act. That is what an auditor is for. Welcome to the partnership table, detective.",
    lose: "Each earlier finding had a person who pulled the lever. Ask who had the power to make all of them pull at once — and who was in a position that no one ever reviewed.",
  },
};
