// Case 03 — Self-Approved (segregation of duties)
const R = (k, ...c) => ({ k, c }), L = (k, t) => ({ k, t }), P = (k, t) => ({ k, t });
export default {
  id: 'c3', no: 3, title: 'Self-Approved', thumb: 'c3',
  area: 'Segregation of Duties · Accounts Payable',
  briefing: [
    "Remember that suspense account? Treasury swept ₹7.4 lakh out of it on 30th November — into vendor clearing. And from vendor clearing, three payments went to a vendor nobody in Procurement has heard of: Sri Sai Infra Solutions.",
    "Thirty-eight lakh rupees in six weeks. Every payment has a maker and an approver in NovaLedger, so on paper this is a two-person process.",
    "On paper. Pull the role listings, the vendor master log and the payment register. Tell me whether two people really touched these payments.",
  ],
  objectives: [
    ['Find who created the vendor and changed its bank details', ['vendor', 'bank']],
    ['Find who entered and who approved the payments', ['selfapp']],
    ['Work out how one user got both roles', ['dual', 'temp']],
    ['Check what the access review said', ['uar', 'rule']],
  ],
  minKeys: 5,
  clues: {
    vendor: { key: true, t: 'Farhan created the vendor', n: 'Vendor V-30418 Sri Sai Infra Solutions was created by f.qureshi on 14-Sep-2026 with no Procurement request number.' },
    bank: { key: true, t: 'Bank account swapped by the same user', n: 'On 02-Oct f.qureshi changed V-30418\'s bank account from ICICI …2210 to HDFC …4471. No callback verification recorded.' },
    selfapp: { key: true, t: 'Maker and approver are the same', n: 'Payment runs PR-1187, PR-1203 and PR-1244 (₹38,62,500 total) were entered AND approved by f.qureshi.' },
    dual: { key: true, t: 'f.qureshi holds AP_EXEC + AP_APPROVER', n: 'NovaLedger role listing: f.qureshi has AP_EXEC and AP_APPROVER. AP_APPROVER granted 05-Aug-2026, no end date.' },
    temp: { key: true, t: '"Temporary" cover never removed', n: 'REQ-5521 granted AP_APPROVER as leave cover for 05–20 Aug, requested by v.rao. The end date field was left blank.' },
    rule: { key: true, t: 'SoD matrix forbids the combo', n: 'SoD ruleset: AP_EXEC + AP_APPROVER is a HIGH conflict (create/post and approve payments). Requires CFO exception with compensating control.' },
    uar: { key: true, t: 'Access review signed "all appropriate"', n: 'Q2 user access review for NovaLedger AP was signed off by Vikram Rao on 30-Sep: "all access appropriate, no changes".' },
    gst: { key: false, t: 'Vendor GSTIN is cancelled', n: 'GST portal: GSTIN 36AAKCS4471Q1ZV status Cancelled (suo moto) since 01-Jul-2026. The vendor could not legally invoice.' },
    sweep: { key: false, t: 'Suspense money fed the payments', n: 'Treasury swept ₹7,41,382 from NP-SUSP-0099 to vendor clearing on 30-Nov; PR-1244 paid out the same afternoon.' },
    pressure: { key: false, t: 'Vikram pushed for fast release', n: 'Vikram\'s email: "release Sri Sai today, approvals as discussed". He says he approves the run totals, not individual vendors.' },
    ramesh: { key: false, herring: true, t: 'Ramesh\'s leave was genuine', n: 'Ramesh Iyengar (AP Approver) was on approved medical leave 05–20 Aug. A real reason for cover — not the problem.' },
    thread: { key: false, thread: true, t: 'Loose thread: the account behind HDFC …4471', n: 'HDFC KYC for account …4471: account holder "KV Holdings LLP", authorised signatory "K. Varma".' },
  },
  docs: [
    { id: 'memo', icon: 'memo', title: 'Engagement Memo', kind: 'memo', sys: 'Lantern & Ledger Assurance · Internal · Ref NP-ITGC-27-033',
      head: { to: 'Audit Associate', from: 'Meera Iyer, Engagement Partner', date: '02-Dec-2026', subj: 'NovaPay — Segregation of Duties in AP (ITGC LA-07 / ITAC AP-04)' },
      items: [
        P(null, 'Control LA-07: Users cannot hold conflicting roles in NovaLedger without a documented, approved exception and a compensating control.'),
        P(null, 'Application control AP-04: NovaLedger enforces that the approver of a payment run is different from the user who entered it.'),
        P(null, 'Procedure: inspect role assignments against the SoD ruleset, trace V-30418 from creation to payment, and test whether AP-04 actually blocks self-approval.'),
        P(null, 'If one person can create a vendor, change its bank account and approve its payment, you do not have a process. You have a person.'),
      ] },
    { id: 'roles', icon: 'table', title: 'NovaLedger AP Roles', kind: 'table', sys: 'NovaLedger · FND_USER_RESP_GROUPS · Responsibility AP_* · Run 01-Dec-2026',
      cols: ['User', 'Name', 'Role', 'Granted', 'End date', 'Requested by'],
      rows: [
        R(null, 'r.iyengar', 'Ramesh Iyengar', 'AP_APPROVER', '12-Jan-2023', '—', 'v.rao'),
        R(null, 'a.smith', 'Anita Smith', 'AP_CLERK', '03-Mar-2024', '—', 'v.rao'),
        R(null, 'f.qureshi', 'Farhan Qureshi', 'AP_EXEC', '01-Jun-2022', '—', 'v.rao'),
        R('dual', 'f.qureshi', 'Farhan Qureshi', 'AP_APPROVER', '05-Aug-2026', '(none)', 'v.rao'),
        R(null, 'v.rao', 'Vikram Rao', 'FIN_CONTROLLER (view + run sign-off)', '01-Apr-2021', '—', 'cfo'),
      ] },
    { id: 'sod', icon: 'table', title: 'SoD Ruleset (AP)', kind: 'table', sys: 'NovaPay GRC · SoD Ruleset v2.1 · Approved by CFO 15-Jan-2026',
      cols: ['Rule', 'Function A', 'Function B', 'Risk', 'Treatment'],
      rows: [
        R(null, 'AP-01', 'Vendor master maintenance', 'Vendor bank verification', 'High', 'Prohibited'),
        R('rule', 'AP-02', 'AP_EXEC (create/post invoice)', 'AP_APPROVER (approve payment)', 'High', 'Prohibited without CFO exception'),
        R(null, 'AP-03', 'AP_CLERK', 'GL_SUPERVISOR', 'Medium', 'Monitor monthly'),
        R(null, 'AP-04', 'Payment run entry', 'Payment run approval (same run)', 'High', 'System-enforced (NovaLedger profile AP_SELF_APPROVE=No)'),
      ] },
    { id: 'req', icon: 'ticket', title: 'Access Request REQ-5521', kind: 'ticket', sys: 'ServiceNow · Access Request · State: Fulfilled',
      items: [
        R(null, 'Requested for', 'Farhan Qureshi (f.qureshi) · Accounts Payable'),
        R('temp', 'Access', 'NovaLedger AP_APPROVER — "leave cover for Ramesh, 05-Aug to 20-Aug"'),
        R(null, 'Requested / approved by', 'Vikram Rao (v.rao) · 04-Aug-2026'),
        R('temp', 'End date', '(blank) — auto-expiry not configured'),
        R(null, 'SoD check', 'Not performed — "temporary"'),
        R(null, 'Fulfilled by', 'ravi.t · 05-Aug-2026 10:14'),
      ] },
    { id: 'vlog', icon: 'log', title: 'Vendor Master Change Log', kind: 'log', sys: 'NovaLedger · AP_SUPPLIERS audit · Vendor V-30418',
      items: [
        L('vendor', '14-Sep-2026 18:52  f.qureshi  CREATE  V-30418 "Sri Sai Infra Solutions"  GSTIN 36AAKCS4471Q1ZV  PR#: (blank)'),
        L(null, '14-Sep-2026 18:55  f.qureshi  UPDATE  payment_terms NET45 → IMMEDIATE'),
        L('bank', '02-Oct-2026 21:07  f.qureshi  UPDATE  bank_account ICICI XXXX2210 → HDFC XXXX4471   callback_verified=N'),
        L(null, '02-Oct-2026 21:09  f.qureshi  UPDATE  remit_email accounts@srisaiinfra.co.in → srisai.payout@gmail.com'),
      ] },
    { id: 'pay', icon: 'table', title: 'Payment Run Register', kind: 'table', sys: 'NovaLedger · AP_PAYMENT_RUNS · Vendor V-30418 · FY 2026-27',
      cols: ['Run', 'Date', 'Amount (₹)', 'Entered by', 'Approved by', 'Invoice'],
      rows: [
        R(null, 'PR-1179', '20-Oct-2026', '4,12,000', 'a.smith', 'r.iyengar', 'Different vendor (V-10022)'),
        R('selfapp', 'PR-1187', '24-Oct-2026', '14,40,000', 'f.qureshi', 'f.qureshi', 'SSI/2026/118'),
        R('selfapp', 'PR-1203', '11-Nov-2026', '16,81,000', 'f.qureshi', 'f.qureshi', 'SSI/2026/131'),
        R('selfapp', 'PR-1244', '30-Nov-2026', '7,41,500', 'f.qureshi', 'f.qureshi', 'SSI/2026/140'),
      ] },
    { id: 'uar', icon: 'memo', title: 'Q2 Access Review Sign-off', kind: 'memo', sys: 'NovaPay GRC · UAR-Q2-FY27 · NovaLedger AP',
      head: { from: 'Vikram Rao (reviewer)', date: '30-Sep-2026', subj: 'User Access Review — NovaLedger Accounts Payable' },
      items: [
        P(null, 'Population reviewed: 14 users, 22 role assignments (listing generated 29-Sep-2026).'),
        P('uar', 'Reviewer conclusion: "All access appropriate. No changes required." — signed V. Rao, 30-Sep-2026 17:41 (review time recorded: 3 minutes).'),
        P(null, 'Note: the listing provided to the reviewer did not highlight SoD conflicts.'),
      ] },
    { id: 'prof', icon: 'log', title: 'NovaLedger Profile Options', kind: 'log', sys: 'NovaLedger · FND_PROFILE_OPTION_VALUES · AP',
      items: [
        L(null, 'AP_INVOICE_MATCH_TOLERANCE     Site   = 2%'),
        L('selfapp', 'AP_SELF_APPROVE                Site   = No      User(f.qureshi) = Yes   (changed 05-Aug-2026 10:16 by ravi.t, ref REQ-5521)'),
        L(null, 'AP_PAYMENT_LIMIT_APPROVER      Site   = ₹25,00,000'),
      ] },
    { id: 'gst', icon: 'log', title: 'GST Portal Lookup', kind: 'log', sys: 'services.gst.gov.in · Search Taxpayer · 01-Dec-2026',
      items: [
        L('gst', 'GSTIN 36AAKCS4471Q1ZV  Legal name: SRI SAI INFRA SOLUTIONS  Status: CANCELLED (suo moto)  Effective: 01-Jul-2026'),
        L(null, 'Principal place of business: Flat 402, Sri Sai Residency, Kondapur, Hyderabad 500084'),
      ] },
    { id: 'kyc', icon: 'ticket', title: 'HDFC Beneficiary KYC', kind: 'ticket', sys: 'HDFC Bank · Beneficiary confirmation · requested by Lantern & Ledger via NovaPay Treasury · 02-Dec-2026',
      items: [
        R(null, 'Account', 'XXXX4471 · Current · Kondapur branch'),
        R('thread', 'Account holder', 'KV HOLDINGS LLP (not Sri Sai Infra Solutions)'),
        R('thread', 'Authorised signatory', 'K. VARMA'),
        R(null, 'Opened', '28-Jul-2026'),
      ] },
    { id: 'mail', icon: 'mail', title: 'Email: Sri Sai release', kind: 'email', sys: 'Outlook · Thread (3 messages)',
      head: { from: 'Vikram Rao <vikram.rao@novapay.in>', to: 'Farhan Qureshi', date: 'Fri 24-Oct-2026 16:05', subj: 'RE: Sri Sai Infra — invoice 118' },
      items: [
        P('pressure', 'Farhan, release Sri Sai today, approvals as discussed. Infra team is chasing.'),
        P(null, '— Farhan, 16:20: "Done sir. Approved from my side since Ramesh is busy with month end."'),
        P('ramesh', '— HR auto-reply (Ramesh Iyengar), 05-Aug: "I am on medical leave until 20-Aug. For approvals contact Farhan Qureshi."'),
        P('sweep', '— Treasury, 30-Nov 14:02: "Swept NP-SUSP-0099 ₹7,41,382 to vendor clearing per standing instruction SI-09."'),
      ] },
  ],
  talks: [
    { who: 'farhan', intro: 'Accounts Payable Executive', nodes: {
      start: { t: "Sir, everything was approved properly. You can see the approver name in the system.", ch: [
        { t: 'The approver name is yours. You entered and approved all three runs.', req: 'selfapp', to: 'self', sc: 2 },
        { t: 'Tell me about Sri Sai Infra.', to: 'vendor', sc: 1 },
        { t: 'Is this how you afford that new car?', to: 'insult', sc: -1 },
      ] },
      insult: { t: "Sir, please. I have a family. I came to this meeting voluntarily.", to: 'start' },
      vendor: { t: "Infra vendor for the new data centre fit-out. Vikram sir's instruction. I just process.", ch: [
        { t: 'You created the vendor yourself — no Procurement request.', req: 'vendor', to: 'self', sc: 1 },
        { t: 'You changed its bank account at 9 PM, with no callback.', req: 'bank', to: 'bank', sc: 2 },
      ] },
      self: { t: "I had approver rights since August. For Ramesh's leave. Nobody removed them, so... the system allowed it. If the system allows it, it's allowed, no?", ch: [
        { t: 'You changed its bank account at 9 PM, with no callback.', req: 'bank', to: 'bank', sc: 2 },
      ] },
      bank: { t: "I got an email from the vendor with a new cancelled cheque. HDFC. I updated it. I... didn't call them.", ch: [
        { t: 'Who sent you that email?', to: 'who', sc: 1 },
      ] },
      who: { t: "It came from a Gmail ID. Then someone from the CTO's office called and said Sri Sai is a strategic vendor, pay them fast and don't trouble Procurement. They promised me the AP lead role. I swear I didn't take a rupee.", end: true },
    } },
    { who: 'vikram', intro: 'Financial Controller · requested the access', nodes: {
      start: { t: "My team followed the process. If there's an issue, it's an IT system issue.", ch: [
        { t: 'You requested AP_APPROVER for Farhan with no end date.', req: 'temp', to: 'temp', sc: 2 },
        { t: 'Who approves Sri Sai payments?', to: 'who', sc: 1 },
      ] },
      who: { t: "Ramesh approves. I sign off the run totals — I don't look at individual vendors. I have forty runs a month.", ch: [
        { t: 'You requested AP_APPROVER for Farhan with no end date.', req: 'temp', to: 'temp', sc: 2 },
        { t: "You emailed 'release Sri Sai today, approvals as discussed'.", req: 'pressure', to: 'mail', sc: 1 },
      ] },
      temp: { t: "Ramesh was in hospital. Payments had to go. I assumed IT would remove it after the twentieth.", ch: [
        { t: 'You signed the Q2 access review: "all access appropriate" — in three minutes.', req: 'uar', to: 'uar', sc: 2 },
        { t: 'Did anyone check it against the SoD rules?', req: 'rule', to: 'uar', sc: 1 },
      ] },
      mail: { t: "Someone senior asked me to make sure Sri Sai wasn't delayed. I passed it on. That's all.", ch: [
        { t: 'You signed the Q2 access review: "all access appropriate" — in three minutes.', req: 'uar', to: 'uar', sc: 2 },
      ] },
      uar: { t: "...The listing didn't show conflicts. It's fifty pages of user IDs. I trusted it. I'll accept that review was not real. But I did not create that vendor and I did not approve those payments.", end: true },
    } },
    { who: 'ravi', intro: 'IT Admin · fulfilled REQ-5521', nodes: {
      start: { t: "I just fulfil the request as written. Approved by the Financial Controller — I don't argue with that.", ch: [
        { t: 'You also set AP_SELF_APPROVE = Yes for f.qureshi.', req: 'selfapp', to: 'self', sc: 2 },
        { t: 'Was an SoD check done before granting AP_APPROVER?', req: 'rule', to: 'sod', sc: 1 },
      ] },
      sod: { t: "There's no SoD check in the request form. The GRC tool was never connected to ServiceNow.", ch: [
        { t: 'You also set AP_SELF_APPROVE = Yes for f.qureshi.', req: 'selfapp', to: 'self', sc: 2 },
      ] },
      self: { t: "The request said 'temporary approvals for leave cover'. With the role alone he couldn't approve his own runs, so Farhan called and said Vikram needed it working that day. I flipped the profile. I should have asked for it in writing.", ch: [
        { t: 'Why was no end date set?', to: 'end', sc: 1 },
      ] },
      end: { t: "The end-date field isn't mandatory, and nothing auto-expires. I had a reminder on my calendar for the 20th... and then the HRMS upgrade happened.", end: true },
    } },
  ],
  sample: { id: 'WP-LA07', title: 'Sample Test: SoD Conflicts', instr: 'Test 6 NovaLedger users against the SoD ruleset. A prohibited combination without an approved exception is an Exception.',
    cols: ['User', 'Roles held', 'Rule', 'Exception approved?'],
    rows: [
      { c: ['a.smith', 'AP_CLERK', '—', 'n/a'], ex: false, why: 'Single role, no conflict.' },
      { c: ['f.qureshi', 'AP_EXEC + AP_APPROVER', 'AP-02 High', 'No'], ex: true, why: 'Prohibited combination with no CFO exception — and self-approval switched on.' },
      { c: ['b.jones', 'AP_CLERK + GL_SUPERVISOR', 'AP-03 Medium', 'Monitored monthly (evidence on file)'], ex: false, why: 'Medium conflict, treated as the ruleset requires: monthly monitoring with evidence.' },
      { c: ['m.khan', 'VENDOR_MAINT + VENDOR_BANK_VERIFY', 'AP-01 High', 'No'], ex: true, why: 'One person can change and "verify" vendor bank details — prohibited.' },
      { c: ['r.iyengar', 'AP_APPROVER', '—', 'n/a'], ex: false, why: 'Single role, no conflict.' },
      { c: ['k.patel', 'AR_CLERK', '—', 'n/a'], ex: false, why: 'Receivables only, no AP conflict.' },
    ] },
  report: [
    { q: 'Who made the Sri Sai payments possible end to end?', kind: 'who', a: 1, opts: [
      { t: 'Vikram Rao, by approving the runs', img: 'vikram' }, { t: 'Farhan Qureshi — created the vendor, changed its bank and approved his own payments', img: 'farhan' },
      { t: 'Ravi Teja, by granting the role', img: 'ravi' }, { t: 'Ramesh Iyengar, the regular approver', img: null, ph: 'NO PHOTO ON FILE' }] },
    { q: 'Which control failed?', a: 0, opts: [
      { t: 'Segregation of duties — incompatible AP roles and self-approval of payments (LA-07 / AP-04)' }, { t: 'Change management for settle-engine' },
      { t: 'Backup of the NovaLedger database' }, { t: 'Password expiry for finance users' }] },
    { q: 'What is the root cause?', a: 2, opts: [
      { t: 'Farhan was not trained on the AP policy' }, { t: 'The vendor\'s GST lapsed' },
      { t: 'Temporary approver access was granted with no end date and no SoD check, the system self-approval block was overridden for that user, and the access review rubber-stamped it' },
      { t: 'Payment runs are too large' }] },
    { q: 'What should NovaPay do?', a: 1, opts: [
      { t: 'Lower the payment approval limit to ₹5 lakh' },
      { t: 'Remove the conflicting role and user-level override, enforce SoD checks and auto-expiry on all access requests, independently verify vendor bank changes by callback, and re-perform the access review with conflicts highlighted' },
      { t: 'Move AP to a new team' }, { t: 'Ask Vikram to review every invoice personally' }] },
  ],
  debrief: {
    win: "Two names on every payment — and both were Farhan's. A 'temporary' role, a profile override and a three-minute review did the rest. And look where the money landed: KV Holdings. K. Varma. That is a name I know.",
    lose: "Follow the vendor from birth to payout: who created it, who changed the bank, who entered, who approved. Then ask how one user could do all four.",
  },
};
