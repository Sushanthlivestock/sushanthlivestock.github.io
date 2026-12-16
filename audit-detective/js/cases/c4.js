// Case 04 — The Vanishing Backup (backup & recovery)
const R = (k, ...c) => ({ k, c }), L = (k, t) => ({ k, t }), P = (k, t) => ({ k, t });
export default {
  id: 'c4', no: 4, title: 'The Vanishing Backup', thumb: 'c4',
  area: 'IT Operations · Backup & Recovery',
  briefing: [
    "Bad news. We asked NovaPay for the NovaLedger audit trail — the table that records who changed what — so we could rebuild the Sri Sai and settlement timeline. On 3rd December, at 01:58, someone truncated that table in production.",
    "No panic, said IT. We back up nightly. Then they tried to restore it. The restore failed. Every backup since 16th November is missing the audit schema — and the dashboard shows green ticks for all of them.",
    "Find out what happened to the backups, which control failed, and why nobody noticed. Without that trail, the people behind this walk free.",
  ],
  objectives: [
    ['Find when and how the backups stopped covering the audit trail', ['excl', 'size']],
    ['Find out why nobody was alerted', ['alert']],
    ['Check the restore testing and the backup policy', ['restore', 'policy']],
    ['Find who changed the backup job — and on whose word', ['who', 'order']],
  ],
  minKeys: 5,
  clues: {
    excl: { key: true, t: 'AUDIT schema excluded on 15-Nov', n: 'Backup job NL-PROD-NIGHTLY was edited at 23:40 on 15-Nov: exclude list += "NLAUDIT.*". Comment: "storage optimisation".' },
    size: { key: true, t: 'Backups shrank 38% overnight', n: 'Nightly full backup fell from 412 GB to 256 GB on 16-Nov and stayed there. Status still "Completed (with exclusions)".' },
    alert: { key: true, t: 'Warnings went to a dead mailbox', n: 'Job warnings route to backup-alerts@novapay.in — a distribution list with zero members since the Aug HRMS clean-up.' },
    restore: { key: true, t: 'No restore test since June', n: 'Restore test register: last successful test 14-Jun-2026. Q3 test marked "deferred — capacity".' },
    policy: { key: true, t: 'Policy: full scope + quarterly restore', n: 'Backup Policy §4: all in-scope databases including audit logs; scope changes need a CR; restores tested quarterly; failures alerted to on-call.' },
    who: { key: true, t: 'Lakshmi edited the job, no CR', n: 'Veeam audit: user NOVAPAY\\lakshmi.n changed NL-PROD-NIGHTLY on 15-Nov 23:40 from NP-LT-0291. No change request referenced.' },
    trunc: { key: true, t: 'Audit trail truncated at 01:58', n: 'DB audit: TRUNCATE TABLE NLAUDIT.FND_AUDIT_TRAIL by sa_novaledger on 03-Dec 01:58, session from bastion-01 (checked out from Vault by kiran.v).' },
    order: { key: false, t: 'The exclusion was ordered verbally', n: 'Lakshmi: the CTO told her on a call to exclude the audit schema "to cut storage cost before the board meeting". No ticket.' },
    offsite: { key: false, t: 'Offsite tapes stopped too', n: 'Iron Mountain pickup log: weekly tape rotation not collected since 18-Nov — "no media released by customer".' },
    disk: { key: false, herring: true, t: 'Storage really was full', n: 'Backup repository was 91% full in November — a real capacity problem, but no reason to drop an in-scope schema without approval.' },
    thread: { key: false, thread: true, t: 'Loose thread: the 01:58 Vault checkout', n: 'Vault shows sa_novaledger credentials checked out by kiran.v at 01:52 on 03-Dec, reason "perf tuning".' },
  },
  docs: [
    { id: 'memo', icon: 'memo', title: 'Engagement Memo', kind: 'memo', sys: 'Lantern & Ledger Assurance · Internal · Ref NP-ITGC-27-040',
      head: { to: 'Audit Associate', from: 'Meera Iyer, Engagement Partner', date: '04-Dec-2026', subj: 'NovaPay — Backup & Recovery (ITGC OP-04)' },
      items: [
        P(null, 'Control OP-04: In-scope data is backed up per policy, failures are monitored and resolved, and restores are tested periodically.'),
        P(null, 'Trigger: restore of NLAUDIT.FND_AUDIT_TRAIL failed on 03-Dec-2026 after the table was truncated in production.'),
        P(null, 'Procedure: inspect the backup job configuration history, job results, alert routing, restore tests and offsite rotation.'),
        P(null, 'A green tick only tells you the job finished. It does not tell you what it saved.'),
      ] },
    { id: 'jobs', icon: 'table', title: 'Backup Job History', kind: 'table', sys: 'Veeam B&R · Job NL-PROD-NIGHTLY (NovaLedger Oracle 19c) · Nov–Dec 2026',
      cols: ['Date', 'Start', 'Status', 'Size', 'Objects'],
      rows: [
        R(null, '14-Nov-2026', '01:00', 'Success', '411.8 GB', 'NLAPP, NLGL, NLAP, NLAUDIT'),
        R(null, '15-Nov-2026', '01:00', 'Success', '412.3 GB', 'NLAPP, NLGL, NLAP, NLAUDIT'),
        R('size', '16-Nov-2026', '01:00', 'Completed (with exclusions)', '256.1 GB', 'NLAPP, NLGL, NLAP'),
        R(null, '17-Nov-2026', '01:00', 'Completed (with exclusions)', '256.4 GB', 'NLAPP, NLGL, NLAP'),
        R(null, '02-Dec-2026', '01:00', 'Completed (with exclusions)', '258.0 GB', 'NLAPP, NLGL, NLAP'),
        R(null, '03-Dec-2026', '01:00', 'Completed (with exclusions)', '258.2 GB', 'NLAPP, NLGL, NLAP'),
      ] },
    { id: 'cfg', icon: 'log', title: 'Backup Config Audit', kind: 'log', sys: 'Veeam B&R · Audit log · Job NL-PROD-NIGHTLY',
      items: [
        L(null, '2026-09-02 11:20:44  NOVAPAY\\lakshmi.n  Retention 14 → 30 restore points  ref CHG-4102'),
        L('excl', '2026-11-15 23:40:12  NOVAPAY\\lakshmi.n  Exclusions += "NLAUDIT.*"  comment="storage optimisation"'),
        L('who', '2026-11-15 23:40:12  session host=NP-LT-0291  change_ref=(none)'),
        L(null, '2026-11-15 23:41:03  NOVAPAY\\lakshmi.n  Notification: on warning → backup-alerts@novapay.in (unchanged)'),
      ] },
    { id: 'dl', icon: 'table', title: 'Mail Distribution Lists', kind: 'table', sys: 'Exchange Online · Get-DistributionGroupMember · 04-Dec-2026',
      cols: ['List', 'Members', 'Owner', 'Last modified'],
      rows: [
        R(null, 'it-help@novapay.in', '6', 'ravi.t', '12-Mar-2026'),
        R('alert', 'backup-alerts@novapay.in', '0', '(none)', '19-Aug-2026 — members removed in HRMS clean-up'),
        R(null, 'soc-alerts@novapay.in', '4', 'soc.lead', '02-Oct-2026'),
      ] },
    { id: 'rt', icon: 'table', title: 'Restore Test Register', kind: 'table', sys: 'NovaPay IT Ops · DR & Restore Tests · FY 2026-27',
      cols: ['Quarter', 'System', 'Planned', 'Result', 'Evidence'],
      rows: [
        R(null, 'Q1', 'NovaLedger', '10-Jun-2026', 'Success (14-Jun)', 'RT-Q1-NL.pdf'),
        R('restore', 'Q2', 'NovaLedger', '15-Sep-2026', 'Deferred — capacity', '(none)'),
        R(null, 'Q2', 'settle-engine', '22-Sep-2026', 'Success', 'RT-Q2-SE.pdf'),
        R(null, 'Q3', 'NovaLedger', '15-Dec-2026', 'Not started', '—'),
      ] },
    { id: 'db', icon: 'log', title: 'DB Audit (Unified)', kind: 'log', sys: 'Oracle Unified Audit · NLPROD · 03-Dec-2026 01:30–02:30',
      items: [
        L(null, '01:30:00  SVC_RECON      SELECT  NLAP.AP_INVOICES_ALL     (batch)'),
        L(null, '01:52:31  SA_NOVALEDGER  LOGON   client=bastion-01  os_user=ec2-user  program=sqlplus'),
        L('trunc', '01:58:07  SA_NOVALEDGER  TRUNCATE TABLE NLAUDIT.FND_AUDIT_TRAIL   rows_before=18,402,117'),
        L(null, '01:58:40  SA_NOVALEDGER  ALTER SYSTEM SET audit_trail=NONE SCOPE=SPFILE   (failed: ORA-01031 insufficient privileges)'),
        L(null, '02:04:12  SA_NOVALEDGER  LOGOFF'),
      ] },
    { id: 'vault', icon: 'log', title: 'Vault Checkout Log', kind: 'log', sys: 'HashiCorp Vault · secret/db/nlprod/sa_novaledger · Dec-2026',
      items: [
        L(null, '01-Dec 10:14  dba.suresh   checkout  reason="index rebuild CHG-4510"  ttl=4h'),
        L('thread', '03-Dec 01:52  kiran.v      checkout  reason="perf tuning"  ttl=1h  approval=self (break-glass policy: CTO)'),
        L(null, '03-Dec 09:30  dba.suresh   checkout  reason="restore attempt INC-81102"  ttl=8h'),
      ] },
    { id: 'pol', icon: 'memo', title: 'Backup Policy v2.3', kind: 'memo', sys: 'NovaPay ISMS · POL-IS-14 · Effective 01-Apr-2026',
      head: { subj: '§4 Backup scope, monitoring and testing' },
      items: [
        P('policy', '4.1  All in-scope production databases, including audit and log schemas, shall be backed up nightly (full) and retained for 30 days onsite and 1 year offsite.'),
        P('policy', '4.2  Any change to backup scope or exclusions requires an approved change request.'),
        P(null, '4.3  Backup failures and warnings shall be alerted to the on-call engineer and resolved within 1 business day.'),
        P(null, '4.4  Restores of each in-scope system shall be tested at least quarterly and evidence retained.'),
      ] },
    { id: 'cap', icon: 'log', title: 'Storage Capacity Report', kind: 'log', sys: 'Veeam ONE · Repository REPO-HYD-01',
      items: [
        L('disk', 'Nov-2026  Capacity 60 TB  Used 54.6 TB (91%)  Forecast full: 09-Jan-2027'),
        L(null, 'Recommendation: approve CAPEX PR-7781 (additional 40 TB) — pending CTO approval since 12-Oct-2026'),
      ] },
    { id: 'tape', icon: 'log', title: 'Offsite Tape Pickup', kind: 'log', sys: 'Iron Mountain · Customer NOVAPAY-HYD · Pickup log',
      items: [
        L(null, '04-Nov-2026  Picked up 4 LTO-8 (set W45)  Signed: lakshmi.n'),
        L(null, '11-Nov-2026  Picked up 4 LTO-8 (set W46)  Signed: lakshmi.n'),
        L('offsite', '18-Nov-2026  No media released by customer  ("hold per CTO office")'),
        L(null, '25-Nov-2026  No media released by customer'),
      ] },
  ],
  talks: [
    { who: 'lakshmi', intro: 'Infrastructure & Backup Engineer', nodes: {
      start: { t: "I've been here since four in the morning trying to restore that table. The backups are green. I don't understand it.", ch: [
        { t: 'The backups have excluded the audit schema since 16-Nov.', req: 'size', to: 'excl', sc: 1 },
        { t: 'The job config was edited from your laptop at 23:40 on 15-Nov.', req: 'who', to: 'who', sc: 2 },
        { t: "Convenient that you're the only one who can fix it.", to: 'acc', sc: -1 },
      ] },
      acc: { t: "I've worked eleven hours straight. Accuse me with something, or let me work.", to: 'start' },
      excl: { t: "With exclusions... oh no. That's the 'storage optimisation'. I thought audit tables were also archived to the SIEM.", ch: [
        { t: 'The job config was edited from your laptop at 23:40 on 15-Nov.', req: 'who', to: 'who', sc: 2 },
      ] },
      who: { t: "Yes. I made that change. There was no CR. I know the policy.", ch: [
        { t: 'Why would you exclude an in-scope schema?', to: 'why', sc: 1 },
        { t: 'And the warnings? They go to a list with zero members.', req: 'alert', to: 'alert', sc: 1 },
      ] },
      alert: { t: "Zero? I... we were never told. That list used to have me and the on-call. Nobody's seen a backup warning since August.", ch: [
        { t: 'Why would you exclude an in-scope schema?', to: 'why', sc: 1 },
      ] },
      why: { t: "Kiran sir called me at 11 that night. He said the board wanted storage costs down before the meeting, the CAPEX for disks wasn't happening, and the audit schema was 'just logs'. He said a CR would be raised later. It never was. He also told me to hold the offsite tapes.", gain: 'order', end: true },
    } },
    { who: 'kiran', req: ['who'], intro: 'Chief Technology Officer', nodes: {
      start: { t: "Auditor. Sit. I'm told you're very thorough. I like thorough people. How can I help?", ch: [
        { t: 'Lakshmi says you ordered the audit schema out of the backups.', req: 'order', to: 'order', sc: 1 },
        { t: 'Who truncated the audit trail at 01:58 on 3rd December?', req: 'trunc', to: 'trunc', sc: 1 },
        { t: 'Why does every road in this audit lead to your office?', to: 'bold', sc: 0 },
      ] },
      bold: { t: "Because I run technology for fourteen hundred people. Every road leads to my office. Be careful which ones you walk down.", to: 'start' },
      order: { t: "I asked my team to optimise storage. If an engineer excludes the wrong schema without a change request, that is an engineer's mistake — and a process gap you should write up.", ch: [
        { t: 'Who truncated the audit trail at 01:58 on 3rd December?', req: 'trunc', to: 'trunc', sc: 1 },
      ] },
      trunc: { t: "The service account sa_novaledger. Shared, I believe. Lots of DBAs. Terrible practice. Put it in your report.", ch: [
        { t: 'Vault shows you checked out sa_novaledger at 01:52. Reason: "perf tuning".', req: 'thread', to: 'vault', sc: 2 },
        { t: 'Thank you for your time.', to: 'bye', sc: 0 },
      ] },
      bye: { t: "Anytime. My door is always open.", end: true },
      vault: { t: "...Performance tuning. The settlement batch was slow. I'm the CTO — break-glass access is my job. This conversation is over. Talk to the CFO if you want anything else from me.", end: true },
    } },
    { who: 'ravi', intro: 'IT Admin · ran the August mailbox clean-up', nodes: {
      start: { t: "The distribution lists? We cleaned up hundreds after the HRMS upgrade. Orphaned lists, leavers, duplicates.", ch: [
        { t: 'backup-alerts@novapay.in has had zero members since 19-Aug.', req: 'alert', to: 'dl', sc: 2 },
        { t: 'Who signs off a clean-up like that?', to: 'who', sc: 1 },
      ] },
      who: { t: "Nobody, really. I ran a script that removed anyone not matched to an active HR record. Service and shared mailboxes got caught too.", ch: [
        { t: 'backup-alerts@novapay.in has had zero members since 19-Aug.', req: 'alert', to: 'dl', sc: 2 },
      ] },
      dl: { t: "...The on-call members were in a shared mailbox, not named users. My script dropped them. So every backup warning since August went nowhere. Nobody noticed because nobody was getting the noise.", end: true },
    } },
  ],
  sample: { id: 'WP-OP04', title: 'Sample Test: Backups', instr: 'Test 6 backup items against Backup Policy §4 (full scope, failures resolved, quarterly restore, offsite rotation). Mark each Pass or Exception.',
    cols: ['Item', 'Date', 'Expected', 'Observed'],
    rows: [
      { c: ['NovaLedger full backup', '14-Nov', 'All 4 schemas', 'All 4 schemas, 411.8 GB'], ex: false, why: 'Complete scope, before the exclusion.' },
      { c: ['NovaLedger full backup', '20-Nov', 'All 4 schemas', 'NLAUDIT missing, 256 GB, "with exclusions"'], ex: true, why: 'In-scope audit schema excluded without a CR.' },
      { c: ['settle-engine DB backup', '20-Nov', 'Full + logs', 'Full + logs, success'], ex: false, why: 'Complete and successful.' },
      { c: ['NovaLedger restore test', 'Q2 (Sep)', 'Tested quarterly', 'Deferred — no evidence'], ex: true, why: 'Quarterly restore test not performed.' },
      { c: ['Offsite tape rotation', '25-Nov', 'Weekly pickup', 'No media released'], ex: true, why: 'Offsite copies stopped — "hold per CTO office".' },
      { c: ['AD system-state backup', '20-Nov', 'Daily', 'Success, alert to soc-alerts (4 members)'], ex: false, why: 'Complete and monitored.' },
    ] },
  report: [
    { q: 'Who made the change that stopped the audit trail being backed up?', kind: 'who', a: 0, opts: [
      { t: 'Lakshmi Narayan — edited the job with no change request', img: 'lakshmi' }, { t: 'Ravi Teja, during the mailbox clean-up', img: 'ravi' },
      { t: 'Sneha Reddy, by approving a CR', img: 'sneha' }, { t: 'The backup software, automatically', img: null, ph: '[ software ]' }] },
    { q: 'Which control failed?', a: 3, opts: [
      { t: 'Segregation of duties in AP' }, { t: 'Leaver access revocation' }, { t: 'Password management for service accounts' },
      { t: 'Backup and recovery — scope, monitoring and restore testing (OP-04)' }] },
    { q: 'What is the root cause?', a: 1, opts: [
      { t: 'The storage repository was nearly full' },
      { t: 'Backup scope was changed on a verbal instruction with no change request, warnings went to an empty mailbox, and restore tests were skipped — so the gap stayed invisible until a restore was needed' },
      { t: 'Veeam has a bug that hides exclusions' }, { t: 'The table was too big to back up' }] },
    { q: 'What should NovaPay do?', a: 2, opts: [
      { t: 'Buy more storage immediately and close the issue' }, { t: 'Discipline Lakshmi' },
      { t: 'Restore full backup scope, bring all scope changes under change management, route alerts to a monitored on-call group with daily review of job content (not just status), resume quarterly restore tests and offsite rotation, and investigate the 03-Dec truncation' },
      { t: 'Stop keeping audit trails to save space' }] },
  ],
  debrief: {
    win: "Green ticks, empty backups, an empty mailbox and a restore test nobody ran. Lakshmi pulled the trigger — but she didn't load the gun. A CTO who orders the audit trail out of the backups, holds the tapes, and checks out the master database password six minutes before the trail is wiped... It's time we opened the last file.",
    lose: "A 'successful' backup that is 156 GB smaller is not a success. Find the change, then find out why nobody was told — and who asked for it.",
  },
};
