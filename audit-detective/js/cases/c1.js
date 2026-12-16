// Case 01 — The Ghost Login (logical access: leaver revocation)
const R = (k, ...c) => ({ k, c }), L = (k, t) => ({ k, t }), P = (k, t) => ({ k, t });
export default {
  id: 'c1', no: 1, title: 'The Ghost Login', thumb: 'c1',
  tag: 'A man who left NovaPay three weeks ago logged in at 2:14 AM.',
  area: 'Logical Access · User Termination',
  briefing: [
    "Welcome to the NovaPay engagement. NovaPay Payments Pvt. Ltd. — HITEC City, 1,400 employees, processes merchant settlements for half of Telangana. We're doing the FY 2026-27 ITGC audit.",
    "Last night the SOC flagged something odd. At 02:14 on 3rd November, someone logged in to NovaLedger — the finance ERP — as r.kumar. Rohit Kumar, Finance Analyst. HR says his last working day was 12th October.",
    "A ghost login. Find out who used that account, which control failed, why it failed, and what NovaPay must fix. Evidence first, opinions later. Flag only what proves something.",
  ],
  objectives: [
    ['Confirm r.kumar was already a leaver at the time of the login', ['hrlate', 'active']],
    ['Find out what the 02:14 session did and where it came from', ['export', 'vpn']],
    ['Establish what the policy required and what IT actually revoked', ['policy', 'adonly']],
    ['Interview the people involved', ['gap', 'motive']],
  ],
  minKeys: 4,
  clues: {
    hrlate: { key: true, t: 'HR told IT 18 days late', n: 'Rohit\'s LWD was 12-Oct-2026 but HR only notified IT on 30-Oct-2026. Policy needs notice on or before LWD.' },
    active: { key: true, t: 'Leaver still ACTIVE in NovaLedger', n: 'r.kumar is ACTIVE in the 06-Nov user listing, last login 03-Nov-2026 02:14 — 22 days after his LWD.' },
    adonly: { key: true, t: 'Only the AD account was disabled', n: 'AD event 4725 disabled rkumar on 14-Oct. NovaLedger uses LOCAL authentication, so disabling AD did not lock him out of the app.' },
    export: { key: true, t: '4,812 settlement rows exported', n: 'The 02:14 session opened MERCH_SETTLEMENT_OCT and exported 4,812 rows to XLSX before logging out at 02:31.' },
    vpn: { key: true, t: 'VPN session from a personal device', n: 'FortiGate: user rkumar (local VPN account) connected 02:11 from 49.204.131.22 (ACT Fibernet, Hyderabad) on device ROHIT-HP-PERSONAL and was assigned 10.24.8.37.' },
    policy: { key: true, t: 'Policy: revoke within 24 hours', n: 'Access Management Policy v3.2 §5.4 — all access, including application and VPN accounts, must be revoked within 24 hours of LWD.' },
    gap: { key: false, t: 'Nobody owned app de-provisioning', n: 'Ravi: "AD done. App owners to handle NovaLedger." No app owner was ever assigned the ticket.' },
    asset: { key: false, t: 'VPN revocation left unchecked', n: 'Asset return form: "FortiClient local account — IT to revoke" was never ticked.' },
    batch: { key: false, herring: true, t: 'svc_recon runs at 02:00 nightly', n: 'The 02:00 activity is the scheduled reconciliation service account — expected, not suspicious.' },
    motive: { key: false, t: 'Rohit was promised his F&F', n: 'Rohit says an unknown caller promised his pending full-and-final settlement would be cleared if he sent the October settlement file.' },
    thread: { key: false, thread: true, t: 'Loose thread: a message signed "K"', n: 'The WhatsApp message to Rohit came from an unsaved number and was signed only "— K". Who is K?' },
  },
  docs: [
    { id: 'memo', icon: 'memo', title: 'Engagement Memo', kind: 'memo', sys: 'Lantern & Ledger Assurance · Internal · Ref NP-ITGC-27-014',
      head: { to: 'Audit Associate', from: 'Meera Iyer, Engagement Partner', date: '04-Nov-2026', subj: 'NovaPay — Logical Access: Terminations (ITGC LA-03)' },
      items: [
        P(null, 'Control LA-03: Access of terminated users to in-scope systems (NovaLedger, Active Directory, FortiGate VPN) is revoked in a timely manner.'),
        P(null, 'Population: 27 leavers between 01-Jul-2026 and 31-Oct-2026 per Darwinbox HRMS. SOC alert SOC-2611-0093 raised for r.kumar.'),
        P(null, 'Procedure: compare LWD with revocation dates for each system; inspect activity after LWD; corroborate with interviews.'),
        P(null, 'Reminder: "timely" is defined by the client\'s own policy. Find the policy, then test against it.'),
      ] },
    { id: 'hr', icon: 'table', title: 'HR Leaver Report', kind: 'table', sys: 'Darwinbox HRMS · Report: Separations (Oct-2026) · Exported 05-Nov-2026 11:42 by priya.r',
      cols: ['Emp ID', 'Name', 'Dept', 'Resigned', 'LWD', 'IT notified'],
      rows: [
        R(null, 'NP10233', 'Sana Bhat', 'Customer Ops', '24-Sep-2026', '25-Oct-2026', '25-Oct-2026'),
        R(null, 'NP10418', 'Anil Gupta', 'Engineering', '15-Sep-2026', '15-Oct-2026', '15-Oct-2026'),
        R('hrlate', 'NP10561', 'Rohit Kumar', 'Finance', '12-Sep-2026', '12-Oct-2026', '30-Oct-2026'),
        R(null, 'NP10602', 'Divya Menon', 'Risk', '01-Oct-2026', '31-Oct-2026', '31-Oct-2026'),
        R(null, 'NP10077', 'Mohan Joseph', 'Finance', '02-Aug-2026', '02-Sep-2026', '02-Sep-2026'),
        R(null, 'NP10690', 'Tarun Shetty', 'Sales', '20-Sep-2026', '20-Oct-2026', '21-Oct-2026'),
      ] },
    { id: 'ual', icon: 'table', title: 'NovaLedger User Listing', kind: 'table', sys: 'NovaLedger 12.2 · FND_USER extract · Run 06-Nov-2026 09:15 by ravi.t · 412 rows (8 shown)',
      cols: ['User ID', 'Name', 'Responsibility', 'Status', 'Auth', 'Last login'],
      rows: [
        R(null, 'a.smith', 'Anita Smith', 'AP_CLERK', 'ACTIVE', 'SSO', '03-Nov 09:15'),
        R(null, 'b.jones', 'Bala Jonnalagadda', 'GL_SUPERVISOR', 'ACTIVE', 'SSO', '03-Nov 10:30'),
        R('active', 'r.kumar', 'Rohit Kumar', 'FIN_ANALYST, AR_INQUIRY', 'ACTIVE', 'LOCAL', '03-Nov 02:14'),
        R(null, 'm.joseph', 'Mohan Joseph', 'FIN_ANALYST', 'END-DATED 02-Sep', 'LOCAL', '01-Sep 18:02'),
        R(null, 'k.patel', 'Kavya Patel', 'AR_CLERK', 'ACTIVE', 'SSO', '02-Nov 16:45'),
        R('batch', 'svc_recon', 'Recon Service', 'BATCH_RECON', 'ACTIVE', 'LOCAL', '03-Nov 02:00'),
        R(null, 'd.menon', 'Divya Menon', 'RISK_VIEW', 'END-DATED 31-Oct', 'SSO', '31-Oct 17:20'),
        R(null, 'f.qureshi', 'Farhan Qureshi', 'AP_EXEC', 'ACTIVE', 'SSO', '03-Nov 11:04'),
      ] },
    { id: 'ad', icon: 'log', title: 'AD Security Log', kind: 'log', sys: 'DC01.novapay.local · Windows Security Log · Filter: EventID 4725, 4740 · Oct-2026',
      items: [
        L(null, '2026-10-02 09:41:12  4740  A user account was locked out   Target: a.smith   Caller: DC01'),
        L(null, '2026-10-15 18:05:33  4725  A user account was disabled     Target: agupta    By: NOVAPAY\\ravi.t'),
        L('adonly', '2026-10-14 10:02:47  4725  A user account was disabled     Target: rkumar    By: NOVAPAY\\ravi.t'),
        L(null, '2026-10-21 11:18:09  4725  A user account was disabled     Target: tshetty   By: NOVAPAY\\ravi.t'),
        L(null, '2026-10-25 19:40:51  4725  A user account was disabled     Target: sbhat     By: NOVAPAY\\ravi.t'),
        L(null, '-- note: NovaLedger local accounts and FortiGate local VPN users are not managed by AD --'),
      ] },
    { id: 'app', icon: 'log', title: 'NovaLedger Audit Trail', kind: 'log', sys: 'NovaLedger · FND_LOGINS + Sign-on Audit · 03-Nov-2026 00:00–06:00 IST',
      items: [
        L('batch', '02:00:01  svc_recon   LOGIN   SUCCESS  src=10.10.4.12 (app-batch-01)  auth=LOCAL'),
        L(null, '02:00:03  svc_recon   CONC    RUN      NP_DAILY_SETTLEMENT_RECON  req#88123145'),
        L(null, '02:09:44  svc_recon   LOGOUT'),
        L('active', '02:14:38  r.kumar     LOGIN   SUCCESS  src=10.24.8.37  auth=LOCAL  pwd_last_chg=28-Sep-2026'),
        L(null, '02:15:10  r.kumar     RESP    FIN_ANALYST'),
        L(null, '02:16:52  r.kumar     OPEN    Report MERCH_SETTLEMENT_OCT (period OCT-26)'),
        L('export', '02:19:27  r.kumar     EXPORT  MERCH_SETTLEMENT_OCT → XLSX  rows=4,812  size=2.1 MB'),
        L(null, '02:24:03  r.kumar     OPEN    Form Merchant Bank Accounts (view only)'),
        L(null, '02:31:15  r.kumar     LOGOUT'),
      ] },
    { id: 'vpn', icon: 'log', title: 'FortiGate VPN Log', kind: 'log', sys: 'FGT-HYD-01 · SSL-VPN event log · 03-Nov-2026 · tunnel-up / tunnel-down',
      items: [
        L(null, '01:52:18  tunnel-up    user="vamsi.k"  group=VPN-ENG      remote=103.21.58.7    ip=10.24.8.21  dev=NP-LT-0388'),
        L('vpn', '02:11:05  tunnel-up    user="rkumar"   group=VPN-FINANCE  remote=49.204.131.22 (ACT Fibernet, HYD)  ip=10.24.8.37  dev=ROHIT-HP-PERSONAL  auth=local'),
        L(null, '02:33:40  tunnel-down  user="rkumar"   duration=1355s  bytes_in=2.4MB'),
        L(null, '03:05:12  tunnel-down  user="vamsi.k"  duration=4374s'),
        L(null, '-- FortiGate user database: local. Not synchronised with AD (per IT config note 2024) --'),
      ] },
    { id: 'asset', icon: 'ticket', title: 'Asset Return Form', kind: 'ticket', sys: 'NovaPay IT · Exit Clearance AR-2610-117 · Signed 12-Oct-2026',
      items: [
        R(null, 'Employee', 'Rohit Kumar (NP10561), Finance'),
        R(null, 'Laptop', 'NP-LT-0412 Dell Latitude 5440 — RETURNED ✔'),
        R(null, 'ID / access card', 'Returned ✔ (badge deactivated 12-Oct 18:30)'),
        R('asset', 'VPN', 'FortiClient local account — IT to revoke ☐'),
        R(null, 'Cleared by', 'Ravi Teja (IT) · Priya Raghavan (HR)'),
      ] },
    { id: 'mail', icon: 'mail', title: 'Email: Oct leavers', kind: 'email', sys: 'Outlook · Thread (2 messages)',
      head: { from: 'Priya Raghavan <priya.r@novapay.in>', to: 'IT Helpdesk <it-help@novapay.in>', date: 'Fri 30-Oct-2026 17:52', subj: 'Leavers for October — please disable' },
      items: [
        P(null, 'Hi team, PFA the consolidated leaver list for October. Sorry for the delay — month-end payroll.'),
        P('hrlate', 'Rohit Kumar (12-Oct), Anil, Sana, Tarun and Divya are included. Please disable all access.'),
        P(null, '— Ravi Teja, Sat 31-Oct-2026 10:12 —'),
        P('gap', '"AD accounts were already done when I saw exit forms. App owners to handle NovaLedger and VPN separately. Closing ticket INC-77120."'),
      ] },
    { id: 'pol', icon: 'memo', title: 'Access Mgmt Policy v3.2', kind: 'memo', sys: 'NovaPay ISMS · POL-IS-07 · Approved by CISO · Effective 01-Apr-2026',
      head: { subj: '§5.4 De-provisioning of leavers' },
      items: [
        P(null, '5.4.1  HR shall notify IT Service Desk of every separation on or before the employee\'s last working day (LWD).'),
        P('policy', '5.4.2  IT shall revoke all logical access — directory, application, database and remote access (VPN) accounts — within 24 hours of LWD.'),
        P(null, '5.4.3  Application owners shall confirm revocation of application-level accounts in the ticket.'),
        P(null, '5.4.4  A monthly reconciliation of HR leavers against active accounts shall be performed by IAM.'),
      ] },
  ],
  talks: [
    { who: 'ravi', intro: 'IT Admin · runs AD and the helpdesk', nodes: {
      start: { t: "Audit again? Look, I already told the SOC people. I removed Rohit's access the same day... I think.", ch: [
        { t: 'Walk me through how you remove a leaver.', to: 'process', sc: 1 },
        { t: 'Show the AD log: you disabled rkumar on 14-Oct, two days after his LWD.', req: 'adonly', to: 'ad', sc: 1 },
        { t: "So you're the one who left the door open?", to: 'hostile', sc: -1 },
      ] },
      process: { t: "Exit form comes from HR, I disable the AD account, collect the laptop. Done. That's what I've always done.", ch: [
        { t: 'And NovaLedger? Its accounts use LOCAL login, not AD.', req: 'active', to: 'local', sc: 1 },
        { t: 'Who handles the VPN accounts?', to: 'vpnq', sc: 1 },
      ] },
      ad: { t: "Fourteenth... yeah. The exit form reached me on the 14th. The laptop came back on the 12th, so I assumed HR had told everyone.", ch: [
        { t: 'And NovaLedger? It uses local login, not AD.', req: 'active', to: 'local', sc: 1 },
        { t: 'Who handles the VPN accounts?', to: 'vpnq', sc: 1 },
      ] },
      hostile: { t: "Hey — I'm one guy covering fourteen hundred users. Talk to me with evidence, not accusations.", to: 'start' },
      local: { t: "...Right. NovaLedger's finance people were never moved to SSO. I thought app owners removed those. Honestly, nobody ever told me who the app owner is.", gain: 'gap', ch: [
        { t: 'Who owns NovaLedger access then?', to: 'owner', sc: 1 },
      ] },
      vpnq: { t: "VPN is on FortiGate. Local users, not synced to AD — we never got budget for the RADIUS integration. I clean them up... when I get a list.", ch: [
        { t: 'Did you get a list for Rohit?', to: 'owner', sc: 1 },
      ] },
      owner: { t: "On paper, Finance owns NovaLedger and IT owns VPN. In practice the HR email came on the 30th and I closed the ticket after AD. I didn't touch the VPN. I'll own that.", end: true },
    } },
    { who: 'priya', intro: 'HR Business Partner · Finance & Tech', nodes: {
      start: { t: "I'm not sure why HR is involved. IT handles system access, not us.", ch: [
        { t: 'Your policy says HR must notify IT on or before the LWD.', req: 'policy', to: 'pol', sc: 1 },
        { t: 'When did you tell IT that Rohit was leaving?', to: 'when', sc: 1 },
        { t: 'Do you even read your own policies?', to: 'rude', sc: -1 },
      ] },
      rude: { t: "I'll pretend I didn't hear that. Do you have a real question?", to: 'start' },
      pol: { t: "Yes... 5.4.1. We usually send exit forms to IT on the day. October was payroll revision month.", ch: [
        { t: 'Your email to IT is dated 30-Oct. His LWD was 12-Oct.', req: 'hrlate', to: 'late', sc: 1 },
      ] },
      when: { t: "I'd have to check. We send a monthly leaver email to the helpdesk.", ch: [
        { t: 'Your email to IT is dated 30-Oct. His LWD was 12-Oct.', req: 'hrlate', to: 'late', sc: 1 },
        { t: 'Monthly? The policy says on or before the LWD.', req: 'policy', to: 'late', sc: 1 },
      ] },
      late: { t: "...Eighteen days. Fine. Darwinbox can send separations to IT automatically, but the integration was switched off during the HRMS upgrade in August. Nobody switched it back on.", ch: [
        { t: 'Why did Rohit leave NovaPay?', to: 'why', sc: 1 },
      ] },
      why: { t: "Off the record? He was upset. His full-and-final settlement is on hold — Finance flagged a recovery on his notice period. He kept calling about it.", end: true },
    } },
    { who: 'vikram', intro: 'Financial Controller · business owner of NovaLedger', nodes: {
      start: { t: "NovaLedger is Finance's system, yes. But user accounts are an IT matter. I sign what they send me.", ch: [
        { t: 'Policy 5.4.3 says application owners confirm revocation of app accounts.', req: 'policy', to: 'own', sc: 1 },
        { t: 'Did anyone ask you to remove Rohit from NovaLedger?', to: 'ask', sc: 1 },
        { t: 'So nobody owns anything here?', to: 'snap', sc: -1 },
      ] },
      snap: { t: "I own a ₹900-crore ledger, young man. Ask a sensible question.", to: 'start' },
      ask: { t: "Nobody asked. IT closes the ticket; it never comes to me.", ch: [
        { t: 'Policy 5.4.3 says application owners confirm revocation of app accounts.', req: 'policy', to: 'own', sc: 1 },
      ] },
      own: { t: "...Then the policy assumes a step that doesn't exist. No ticket ever reaches the application owner. And the monthly reconciliation in 5.4.4 — I've never seen one.", ch: [
        { t: 'Rohit\'s F&F was on hold. Who decided that?', to: 'ff', sc: 1 },
      ] },
      ff: { t: "My team flagged a notice-period recovery. Standard. Though I'm told it was cleared a few days ago — not by me. Someone senior must have intervened.", end: true },
    } },
    { who: 'rohit', req: ['vpn'], intro: 'Former Finance Analyst · met at a café in Ameerpet', nodes: {
      start: { t: "You're the auditor? I don't work there anymore. I have nothing to say.", ch: [
        { t: 'Someone logged in as you at 02:14 on 3rd November.', to: 'deny', sc: 0 },
        { t: 'Your VPN session came from ROHIT-HP-PERSONAL on ACT Fibernet.', req: 'vpn', to: 'cornered', sc: 1 },
      ] },
      deny: { t: "Wasn't me. Probably someone used my old ID. Their security is a joke.", ch: [
        { t: 'Your VPN session came from ROHIT-HP-PERSONAL on ACT Fibernet.', req: 'vpn', to: 'cornered', sc: 1 },
        { t: "Then you won't mind if we hand this to the police.", to: 'threat', sc: -1 },
      ] },
      threat: { t: "Go ahead. I'm leaving.", to: 'start', note: 'He nearly walks out. Pressure without proof backfires.' },
      cornered: { t: "...My password still worked. Nobody changed anything. I just — I needed my settlement money.", ch: [
        { t: 'You exported 4,812 settlement rows. Why?', req: 'export', to: 'why', sc: 1 },
        { t: 'Who told you to do it?', to: 'who', sc: 1 },
      ] },
      why: { t: "I got a WhatsApp from a number I didn't know. It said: send the October merchant settlement export and your F&F will be cleared by Monday.", gain: 'motive', ch: [
        { t: 'Who sent it?', to: 'who', sc: 1 },
      ] },
      who: { t: "No name. No DP. It just ended with \"— K\". I sent the file to the number and deleted the chat. I know how that sounds.", gain: 'thread', end: true },
    } },
  ],
  sample: { id: 'WP-LA03', title: 'Sample Test: Leavers', instr: 'Test 6 of the 27 leavers against Policy §5.4.2 — ALL access (AD, NovaLedger, VPN) revoked within 24 hours of LWD. Mark each one Pass or Exception.',
    cols: ['Leaver', 'LWD', 'AD disabled', 'NovaLedger', 'VPN'],
    rows: [
      { c: ['Mohan Joseph', '02-Sep', '02-Sep 17:40', 'End-dated 02-Sep', 'No VPN account'], ex: false, why: 'Everything revoked on the LWD.' },
      { c: ['Anil Gupta', '15-Oct', '15-Oct 18:05', 'SSO (via AD)', 'Revoked 15-Oct'], ex: false, why: 'SSO user, so disabling AD removed NovaLedger too. Same day.' },
      { c: ['Rohit Kumar', '12-Oct', '14-Oct 10:02', 'ACTIVE (local)', 'ACTIVE (local)'], ex: true, why: 'AD late by ~2 days; local NovaLedger and VPN accounts never revoked.' },
      { c: ['Tarun Shetty', '20-Oct', '21-Oct 11:18', 'SSO (via AD)', 'No VPN account'], ex: false, why: 'Within 24 hours of the end of the LWD.' },
      { c: ['Sana Bhat', '25-Oct', '25-Oct 19:40', 'SSO (via AD)', 'ACTIVE as of 06-Nov'], ex: true, why: 'Her local VPN account is still active — the same gap as Rohit.' },
      { c: ['Divya Menon', '31-Oct', '31-Oct 18:10', 'End-dated 31-Oct', 'Revoked 31-Oct'], ex: false, why: 'All access removed on the LWD.' },
    ] },
  report: [
    { q: 'Who logged in as r.kumar at 02:14 on 03-Nov?', kind: 'who', a: 2, opts: [
      { t: 'Ravi Teja, using admin rights', img: 'ravi' }, { t: 'Priya Raghavan, to cover the delay', img: 'priya' },
      { t: 'Rohit Kumar himself, from his personal laptop over VPN', img: 'rohit' }, { t: 'The svc_recon batch job', img: null, ph: '[ service account ]' }] },
    { q: 'Which control failed?', a: 1, opts: [
      { t: 'Change management — unapproved change to NovaLedger' }, { t: 'Timely revocation of access for terminated users (LA-03)' },
      { t: 'Segregation of duties in the AP process' }, { t: 'Password complexity and expiry settings' }] },
    { q: 'What is the root cause?', a: 3, opts: [
      { t: 'Ravi forgot a single step — an isolated human error' }, { t: 'The VPN firewall had an open port' },
      { t: 'Rohit guessed a weak password' },
      { t: 'HR notified IT 18 days late (feed switched off) and the manual process covered only AD, leaving local NovaLedger and VPN accounts with no owner' }] },
    { q: 'What should NovaPay do?', a: 0, opts: [
      { t: 'Re-enable an automated HRMS→IAM leaver feed, revoke AD, app and VPN accounts within 24 h with owner sign-off, run a monthly leaver reconciliation, and review all post-LWD activity' },
      { t: 'Terminate Ravi and hire a second admin' }, { t: 'Force everyone to change passwords every 30 days' }, { t: 'Shut down VPN access for the Finance team' }] },
  ],
  debrief: {
    win: "Clean work. A leaver walked back in through an app nobody owned and a VPN nobody synced — and you proved it with their own logs. Note that 'K'. Something tells me Rohit was a pawn.",
    lose: "Not quite. Go back to the timeline: LWD, notification, revocation per system, then activity. The logs don't lie — people do.",
  },
};
