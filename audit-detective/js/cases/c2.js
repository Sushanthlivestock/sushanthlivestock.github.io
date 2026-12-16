// Case 02 — The Midnight Deployment (change management)
const R = (k, ...c) => ({ k, c }), L = (k, t) => ({ k, t }), P = (k, t) => ({ k, t });
export default {
  id: 'c2', no: 2, title: 'The Midnight Deployment', thumb: 'c2',
  area: 'Change Management · Emergency Changes',
  briefing: [
    "Second file, and this one smells worse. At 00:47 on 18th November a new version of settle-engine — the service that calculates every merchant payout — went live in production.",
    "Since then, Finance has watched a suspense account called NP-SUSP-0099 quietly fill up. Seven lakh rupees in three days, a few paise at a time.",
    "There is a change ticket, CHG-4471, marked Emergency. Find out whether this change was authorised, tested and approved before it went live — and who really pushed it.",
  ],
  objectives: [
    ['Establish what the 00:47 release actually changed', ['diff', 'impact']],
    ['Check the change ticket against the emergency change rules', ['retro', 'policy']],
    ['Find out how the approval gate was passed and by whom', ['bypass', 'whodeploy']],
    ['Was there really an emergency?', ['noinc']],
  ],
  minKeys: 5,
  clues: {
    diff: { key: true, t: 'Rounding changed, remainder to suspense', n: 'Commit a91f3c2 switches fee rounding from HALF_UP to DOWN and posts the remainder to NP-SUSP-0099. The ticket says "settlement timeout fix".' },
    impact: { key: true, t: '₹7,41,382 in NP-SUSP-0099', n: 'Finance: the suspense account went from ₹0 to ₹7,41,382 between 18-Nov and 21-Nov — all from settlement rounding.' },
    retro: { key: true, t: 'Approved 8 hours after go-live', n: 'CHG-4471 was implemented at 00:47 but approved at 09:12 the same morning. No testing evidence, no backout plan.' },
    policy: { key: true, t: 'Emergency changes need ECAB first', n: 'Change Policy §6.3: emergency changes need approval from the Change Manager AND Head of Engineering before implementation, then review at the next CAB.' },
    bypass: { key: true, t: 'Approval gate skipped', n: 'Jenkins build #2291 ran with SKIP_APPROVAL_GATE=true, a parameter meant only for DR drills.' },
    whodeploy: { key: true, t: 'Shared account, Arjun\'s laptop', n: 'deploy_admin logged in to the bastion from NP-LT-0577 — assigned to Arjun Mehta in the CMDB.' },
    shared: { key: true, t: 'deploy_admin is a shared password', n: 'Privileged account register: deploy_admin password is known to 3 developers and was last rotated 14-Feb-2025.' },
    noinc: { key: true, t: 'No outage that night', n: 'Monitoring shows settle-engine p99 latency normal (210–260 ms) on 17–18 Nov and no incident ticket. The "emergency" did not exist.' },
    cab: { key: false, t: 'CHG-4471 never went to CAB', n: 'CAB minutes of 17-Nov list CHG-4460, 4462, 4465. CHG-4471 is not mentioned.' },
    rubber: { key: false, t: 'Retro approvals are routine', n: 'Sneha admits she approved 11 emergency changes after the fact this quarter "because engineering always says it is urgent".' },
    normal: { key: false, herring: true, t: 'CHG-4462 was a normal release', n: 'Build #2287 for CHG-4462 passed the approval gate with CAB approval — a properly controlled change.' },
    thread: { key: false, thread: true, t: 'Loose thread: "KV wanted it tonight"', n: 'Arjun says the hotfix was requested on a late call by "KV", who told him to raise the ticket as an emergency.' },
  },
  docs: [
    { id: 'memo', icon: 'memo', title: 'Engagement Memo', kind: 'memo', sys: 'Lantern & Ledger Assurance · Internal · Ref NP-ITGC-27-021',
      head: { to: 'Audit Associate', from: 'Meera Iyer, Engagement Partner', date: '22-Nov-2026', subj: 'NovaPay — Change Management (ITGC CM-02)' },
      items: [
        P(null, 'Control CM-02: Changes to in-scope production systems are authorised, tested and approved before implementation; emergency changes follow the documented emergency route.'),
        P(null, 'Population: 64 production changes to settle-engine and NovaLedger between 01-Oct and 21-Nov-2026 (Jenkins deployment history).'),
        P(null, 'Procedure: for CHG-4471, compare implementation time with approval time, inspect testing evidence and the code that actually shipped, and check who deployed it.'),
        P(null, 'A ticket only tells you what someone claimed. The code and the logs tell you what happened.'),
      ] },
    { id: 'chg', icon: 'ticket', title: 'Change Ticket CHG-4471', kind: 'ticket', sys: 'ServiceNow · Change Request · State: Closed Complete',
      items: [
        R(null, 'Number / Type', 'CHG-4471 · Emergency'),
        R(null, 'Short description', 'Hotfix: settle-engine timeout under peak load'),
        R(null, 'Requested by', 'arjun.m · 18-Nov-2026 00:31'),
        R(null, 'Configuration item', 'settle-engine (PROD) · Risk: High'),
        R('retro', 'Implemented', '18-Nov-2026 00:47 — Approved: 18-Nov-2026 09:12 by sneha.r'),
        R('retro', 'Test evidence', '"N/A — urgent, tested locally"'),
        R(null, 'Backout plan', '(blank)'),
        R(null, 'Head of Engineering approval', '(not recorded)'),
      ] },
    { id: 'git', icon: 'log', title: 'Git: settle-engine', kind: 'log', sys: 'git log -p release/4.12 · repo novapay/settle-engine · 3 commits shown',
      items: [
        L(null, 'commit 7d0e19b  Author: Vamsi K <vamsi.k@novapay.in>  2026-11-14 15:02  "chore: bump jackson 2.17.2 (CVE-2025-52999)"'),
        L(null, 'commit 5be2a07  Author: Arjun Mehta <arjun.m@novapay.in>  2026-11-17 11:40  "feat: merchant statement pdf footer" (CHG-4462)'),
        L(null, 'commit a91f3c2  Author: Arjun Mehta <arjun.m@novapay.in>  2026-11-18 00:29  "fix: settlement timeout under load"'),
        L(null, '  src/main/java/com/novapay/settle/FeeCalculator.java'),
        L('diff', '-    BigDecimal fee = gross.multiply(rate).setScale(2, RoundingMode.HALF_UP);'),
        L('diff', '+    BigDecimal fee = gross.multiply(rate).setScale(2, RoundingMode.DOWN);'),
        L('diff', '+    BigDecimal rem = gross.multiply(rate).subtract(fee);  ledger.post("NP-SUSP-0099", rem);'),
        L(null, '  (no change to timeout, thread-pool or connection settings in this commit)'),
      ] },
    { id: 'jenk', icon: 'log', title: 'Jenkins Deploy History', kind: 'log', sys: 'jenkins.novapay.local · job settle-engine-prod-deploy · Nov-2026',
      items: [
        L('normal', '#2287  17-Nov 16:30  user=pipeline  CHG=CHG-4462  approval_gate=PASSED (sneha.r, CAB-17Nov)  result=SUCCESS'),
        L(null, '#2289  17-Nov 18:05  user=pipeline  CHG=CHG-4465  approval_gate=PENDING  result=ABORTED'),
        L('bypass', '#2291  18-Nov 00:44  user=deploy_admin  CHG=CHG-4471  params: SKIP_APPROVAL_GATE=true  image=settle-engine:4.12.1-hf'),
        L(null, '#2291  18-Nov 00:47  rollout prod-k8s/settle-engine 6/6 pods ready  result=SUCCESS'),
        L(null, '-- Parameter note (2024): SKIP_APPROVAL_GATE intended for DR drills only; restricted to role deploy_admin --'),
      ] },
    { id: 'bast', icon: 'log', title: 'Bastion SSH Log', kind: 'log', sys: 'bastion-01 /var/log/auth.log · 17–18 Nov 2026',
      items: [
        L(null, 'Nov 17 22:10:03 sshd: Accepted publickey for lakshmi.n from 10.24.8.30 (host NP-LT-0291)'),
        L(null, 'Nov 17 22:58:41 sshd: session closed for lakshmi.n'),
        L('whodeploy', 'Nov 18 00:41:17 sshd: Accepted password for deploy_admin from 10.24.8.44 (host NP-LT-0577 · CMDB owner: Arjun Mehta)'),
        L(null, 'Nov 18 00:43:55 sudo: deploy_admin : COMMAND=/usr/local/bin/jenkins-cli build settle-engine-prod-deploy -p SKIP_APPROVAL_GATE=true'),
        L(null, 'Nov 18 00:52:09 sshd: session closed for deploy_admin'),
      ] },
    { id: 'pam', icon: 'table', title: 'Privileged Account Register', kind: 'table', sys: 'NovaPay IT · Shared & Privileged Accounts · v2026-10',
      cols: ['Account', 'System', 'Owner', 'Password known to', 'Last rotated'],
      rows: [
        R(null, 'root', 'prod-k8s nodes', 'Infra', 'Vault (break-glass)', '01-Oct-2026'),
        R('shared', 'deploy_admin', 'Jenkins / bastion', 'DevOps', 'arjun.m, vamsi.k, lakshmi.n', '14-Feb-2025'),
        R(null, 'sa_novaledger', 'NovaLedger DB', 'DBA', 'Vault (checkout)', '15-Oct-2026'),
        R(null, 'svc_recon', 'NovaLedger', 'Finance IT', 'Vault (service)', '30-Sep-2026'),
      ] },
    { id: 'mon', icon: 'log', title: 'Monitoring: settle-engine', kind: 'log', sys: 'Grafana · settle-engine p99 latency & errors · 17-Nov 20:00 → 18-Nov 02:00 IST',
      items: [
        L(null, '20:00  p99=236ms  5xx=0.01%  tps=412'),
        L(null, '22:00  p99=248ms  5xx=0.00%  tps=388'),
        L('noinc', '23:30  p99=221ms  5xx=0.00%  tps=203   (alerts: none)'),
        L(null, '00:30  p99=214ms  5xx=0.00%  tps=96'),
        L('noinc', 'PagerDuty: 0 incidents for service settle-engine between 10-Nov and 21-Nov'),
      ] },
    { id: 'pol', icon: 'memo', title: 'Change Mgmt Policy v4.0', kind: 'memo', sys: 'NovaPay ISMS · POL-IS-11 · Effective 01-Apr-2026',
      head: { subj: '§6 Change categories' },
      items: [
        P(null, '6.1  Normal changes are approved by the Change Advisory Board (CAB, Mondays 16:00) before deployment.'),
        P(null, '6.2  Standard changes are pre-approved, low-risk and listed in the standard change catalogue.'),
        P('policy', '6.3  Emergency changes restore service during a P1/P2 incident. They require approval by the Change Manager AND Head of Engineering (ECAB) BEFORE implementation, and a post-implementation review at the next CAB.'),
        P(null, '6.4  Developers shall not deploy to production. Deployments run only through the pipeline approval gate.'),
      ] },
    { id: 'cab', icon: 'memo', title: 'CAB Minutes 17-Nov', kind: 'memo', sys: 'CAB · Minutes · Chair: Sneha Reddy',
      head: { date: 'Mon 17-Nov-2026 16:00', subj: 'Change Advisory Board — weekly' },
      items: [
        P(null, 'Approved: CHG-4460 (NovaLedger patch 12.2.14), CHG-4462 (merchant statement footer).'),
        P(null, 'Deferred: CHG-4465 (Kafka upgrade) — rollback plan incomplete.'),
        P('cab', 'Emergency changes since last CAB: none reported. Next CAB 24-Nov-2026.'),
      ] },
    { id: 'mail', icon: 'mail', title: 'Email: suspense balance', kind: 'email', sys: 'Outlook · 1 message',
      head: { from: 'Vikram Rao <vikram.rao@novapay.in>', to: 'Audit Team; Sneha Reddy', date: 'Fri 21-Nov-2026 19:20', subj: 'NP-SUSP-0099 — unexplained balance' },
      items: [
        P(null, 'Team, during daily recon we noticed NP-SUSP-0099 (settlement suspense) growing every day since 18-Nov.'),
        P('impact', 'Balance today: ₹7,41,382.17 across 1,96,044 settlement lines — every credit is a sub-rupee rounding remainder.'),
        P(null, 'This account is normally zero. Please check whether something changed in settle-engine. — Vikram'),
      ] },
  ],
  talks: [
    { who: 'arjun', intro: 'Senior Developer · Payments squad', nodes: {
      start: { t: "Midnight release? Yeah, that was me firefighting. Settlements were timing out. You're welcome.", ch: [
        { t: 'Monitoring shows no timeouts and no incident that night.', req: 'noinc', to: 'noinc', sc: 1 },
        { t: 'Walk me through the fix.', to: 'fix', sc: 1 },
        { t: 'Developers deploying at midnight — very professional.', to: 'snark', sc: -1 },
      ] },
      snark: { t: "Cool. Are we done? I have actual work.", to: 'start' },
      fix: { t: "Thread pool tuning, connection timeouts. Standard stuff. It's all in the ticket.", ch: [
        { t: 'Your commit only changes rounding — and posts the remainder to NP-SUSP-0099.', req: 'diff', to: 'diff', sc: 2 },
        { t: 'Who deployed it?', to: 'who', sc: 1 },
      ] },
      noinc: { t: "...Maybe it wasn't a P1. It was going to be. Peak load in December.", ch: [
        { t: 'Your commit only changes rounding — and posts the remainder to NP-SUSP-0099.', req: 'diff', to: 'diff', sc: 2 },
      ] },
      who: { t: "The pipeline deployed it. Obviously.", ch: [
        { t: 'deploy_admin logged in from your laptop and skipped the approval gate.', req: 'whodeploy', to: 'diff2', sc: 2 },
      ] },
      diff: { t: "That's a... settlement reconciliation improvement. Rounding was inconsistent with the bank.", ch: [
        { t: 'deploy_admin logged in from your laptop and skipped the approval gate.', req: 'whodeploy', to: 'diff2', sc: 2 },
        { t: "Then why is the ticket called 'timeout fix'?", to: 'diff2', sc: 1 },
      ] },
      diff2: { t: "Okay. Okay. I pushed it. Everyone on the team knows the deploy_admin password — it hasn't changed in almost two years. I didn't write that rounding logic for fun.", ch: [
        { t: 'Who asked you to?', to: 'kv', sc: 1 },
      ] },
      kv: { t: "I got a call around 11:30. KV. Said it was a board-level fix for the bank reconciliation, it had to go tonight, raise it as an emergency and Sneha would sign it in the morning. I'm a developer. When KV calls, you ship.", gain: 'thread', end: true },
    } },
    { who: 'sneha', intro: 'Change & Release Manager · CAB chair', nodes: {
      start: { t: "CHG-4471 is approved and closed. I don't see the problem.", ch: [
        { t: 'It was implemented at 00:47 and you approved it at 09:12.', req: 'retro', to: 'retro', sc: 1 },
        { t: 'How do emergency changes work here?', to: 'how', sc: 1 },
      ] },
      how: { t: "Engineering raises an emergency, it's deployed, and I approve it once I've seen it's stable.", ch: [
        { t: 'Policy 6.3 says ECAB approves BEFORE implementation — you and the Head of Engineering.', req: 'policy', to: 'retro', sc: 2 },
        { t: 'And testing evidence?', to: 'retro', sc: 1 },
      ] },
      retro: { t: "...Yes. In practice nobody waits for ECAB at midnight. Arjun messaged me at 9 saying it was urgent and stable. I approved it.", ch: [
        { t: 'How many emergency changes did you approve after the fact this quarter?', to: 'count', sc: 1 },
        { t: 'So you rubber-stamp whatever engineering sends?', to: 'defend', sc: -1 },
      ] },
      defend: { t: "I run a 40-change-a-week CAB with one analyst. Careful.", to: 'retro' },
      count: { t: "Eleven. Engineering always says it's urgent. And the approval gate is supposed to stop real deployments without me anyway — I didn't know it could be skipped.", gain: 'rubber', end: true },
    } },
    { who: 'vikram', intro: 'Financial Controller · raised the suspense alert', nodes: {
      start: { t: "Finally. Seven lakh rupees in a suspense account nobody can explain. What did IT do to my settlements?", ch: [
        { t: 'A release on 18-Nov changed fee rounding to send the remainder to NP-SUSP-0099.', req: 'diff', to: 'expl', sc: 1 },
        { t: 'Who can move money out of NP-SUSP-0099?', to: 'move', sc: 1 },
      ] },
      expl: { t: "So merchants were underpaid by a few paise on every single line. Two lakh lines. That's a regulatory problem, not just an IT one.", ch: [
        { t: 'Who can move money out of NP-SUSP-0099?', to: 'move', sc: 1 },
      ] },
      move: { t: "Treasury sweeps suspense balances to vendor clearing at month end, after my sign-off. I haven't signed anything for November yet. Keep it that way.", end: true },
    } },
    { who: 'lakshmi', intro: 'Infrastructure & Backup Engineer · knows the deploy_admin password', nodes: {
      start: { t: "deploy_admin? Yes, I know the password. All of DevOps does. We use it when Jenkins agents get stuck.", ch: [
        { t: 'Were you on the bastion on the night of 17-Nov?', to: 'night', sc: 1 },
        { t: 'The register says it was last rotated in February 2025.', req: 'shared', to: 'rot', sc: 1 },
      ] },
      night: { t: "Until about 11 PM, patching the Kafka nodes. My session closed at 22:58 — check the log. I was asleep by midnight.", ch: [
        { t: 'The register says it was last rotated in February 2025.', req: 'shared', to: 'rot', sc: 1 },
      ] },
      rot: { t: "We asked to move it into Vault twice. The CTO's office said it would 'slow down releases'. So it stayed in a shared note.", end: true },
    } },
  ],
  sample: { id: 'WP-CM02', title: 'Sample Test: Changes', instr: 'Test 6 production changes against Policy §6 — approved (CAB, or ECAB for emergencies) BEFORE deployment. Mark each Pass or Exception.',
    cols: ['Change', 'Type', 'Approved', 'Deployed', 'Notes'],
    rows: [
      { c: ['CHG-4438', 'Emergency', 'ECAB 03-Nov 02:10', '03-Nov 02:40', 'P1 INC-79310; PIR at CAB 10-Nov'], ex: false, why: 'A genuine P1, ECAB approval before deployment, and a post-implementation review.' },
      { c: ['CHG-4452', 'Normal', 'CAB 10-Nov 16:00', '10-Nov 14:20', 'Deployed via pipeline'], ex: true, why: 'Deployed 1 h 40 min BEFORE CAB approved it.' },
      { c: ['CHG-4460', 'Normal', 'CAB 17-Nov 16:00', '17-Nov 20:10', 'Approval gate PASSED'], ex: false, why: 'Approved, then deployed through the gate.' },
      { c: ['CHG-4462', 'Normal', 'CAB 17-Nov 16:00', '17-Nov 16:30', 'Approval gate PASSED'], ex: false, why: 'Approved before deployment.' },
      { c: ['CHG-4465', 'Normal', 'Deferred', 'Not deployed (aborted)', 'Gate PENDING'], ex: false, why: 'Never reached production — the gate worked.' },
      { c: ['CHG-4471', 'Emergency', 'sneha.r 18-Nov 09:12', '18-Nov 00:47', 'SKIP_APPROVAL_GATE=true'], ex: true, why: 'No incident, no ECAB, approved 8 hours after go-live.' },
    ] },
  report: [
    { q: 'Who pushed the unauthorised change to production?', kind: 'who', a: 0, opts: [
      { t: 'Arjun Mehta, using the shared deploy_admin account', img: 'arjun' }, { t: 'Sneha Reddy, by approving it', img: 'sneha' },
      { t: 'Vikram Rao, to cover a reconciliation gap', img: 'vikram' }, { t: 'Lakshmi Narayan, on the bastion', img: 'lakshmi' }] },
    { q: 'Which control failed?', a: 2, opts: [
      { t: 'Backup and recovery of settlement data' }, { t: 'Timely revocation of leaver access' },
      { t: 'Change management — changes authorised, tested and approved before implementation (CM-02)' }, { t: 'Physical access to the data centre' }] },
    { q: 'What is the root cause?', a: 1, opts: [
      { t: 'The ticket description was badly written' },
      { t: 'The emergency route was abused: a shared, unrotated deploy_admin account could skip the approval gate, and emergency changes were routinely approved after go-live with no testing or ECAB' },
      { t: 'CAB meets only once a week' }, { t: 'The settle-engine code has no unit tests' }] },
    { q: 'What should NovaPay do?', a: 3, opts: [
      { t: 'Ban all deployments after 10 PM' }, { t: 'Ask developers to write better ticket descriptions' },
      { t: 'Move CAB to twice a week' },
      { t: 'Roll back the change and refund merchants; remove SKIP_APPROVAL_GATE from production, vault and rotate deploy_admin with named accounts, enforce ECAB pre-approval, and reconcile every production deployment to an approved ticket monthly' }] },
  ],
  debrief: {
    win: "The ticket said 'timeout'. The code said 'skim'. You read the code. A shared password and a skippable gate turned one developer into a release pipeline. And now we have a 'KV' on the phone at midnight. K again.",
    lose: "Line up the times: commit, build, rollout, approval. Then read what the code actually changed. Who held the keys that night?",
  },
};
