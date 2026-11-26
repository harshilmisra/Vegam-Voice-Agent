'use client';

import { useMemo, useState } from 'react';
import { CUSTOMERS, LOCATIONS, SKUS, CAP_LABELS, SEED_REQUESTS, formatPhone } from '../lib/data';
import { KB, KB_CATEGORIES } from '../lib/kb';
import { LANGS } from '../lib/lang';
import { SCENARIOS, TEST_PINCODES, PRESENTER_FAQ, plateText } from '../lib/scenarios';

const SECTIONS = [
  ['scenarios', 'Test scenarios'],
  ['callers', 'Demo callers'],
  ['centres', 'Service centres'],
  ['kb', 'Knowledge base'],
  ['faq', 'Presenter FAQ'],
];

const CATEGORY_NAMES = {
  service: 'Service',
  warranty: 'Warranty',
  roadside: 'Roadside',
  test_drive: 'Test drive',
  sales: 'Models and prices',
  ev: 'Electric',
  features: 'Features',
  troubleshooting: 'Troubleshooting',
};

const htmlLang = (code) => (code ? (code.startsWith('od') ? 'or' : code.slice(0, 2)) : undefined);

function CopyButton({ text }) {
  const [done, setDone] = useState(false);
  function copy() {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(text).then(() => {
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    }).catch(() => {});
  }
  return (
    <button type="button" className="copy" onClick={copy} aria-label="Copy this line">
      {done ? 'Copied' : 'Copy'}
    </button>
  );
}

function vehicleStatus(v, today) {
  const parts = [v.warranty_till >= today ? `Warranty till ${v.warranty_till}` : `Warranty ended ${v.warranty_till}`];
  parts.push(v.rsa_valid_till >= today ? 'roadside cover active' : 'roadside cover expired');
  if (v.free_services_left) parts.push(`${v.free_services_left} free service${v.free_services_left > 1 ? 's' : ''} left`);
  return parts.join(', ');
}

function openItems(customer) {
  const regs = new Set(customer.vehicles.map((v) => v.reg));
  return SEED_REQUESTS.filter((r) => regs.has(r.registration_number));
}

export default function DemoGuide({ onUseCaller, callActive }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const today = new Date().toISOString().slice(0, 10);

  const kbItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return KB.filter((e) => {
      if (category !== 'all' && e.cat !== category) return false;
      if (!q) return true;
      return [e.q, e.a, ...(e.steps || []), ...e.tags].join(' ').toLowerCase().includes(q);
    });
  }, [query, category]);

  const nameFor = (phone) => CUSTOMERS.find((c) => c.phone === phone)?.name || `a new caller, ${formatPhone(phone)}`;

  return (
    <div className="guide">
      <nav className="guide-nav" aria-label="Demo guide sections">
        <p className="guide-nav-title">Demo guide</p>
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#guide-${id}`}>{label}</a>
        ))}
      </nav>

      <div className="guide-body">
        {/* ---------- scenarios ---------- */}
        <section id="guide-scenarios" className="guide-section">
          <h2>Test scenarios</h2>
          <p className="section-intro">
            Each scenario lists what to say and what the agent should do. "Use this caller" loads the right customer on the Live demo tab.
            Speak the lines, or copy them into the message box.
          </p>
          <div className="scenarios">
            {SCENARIOS.map((s, i) => (
              <article key={s.id} className="scn">
                <header className="scn-head">
                  <span className="scn-num">{i + 1}</span>
                  <div className="scn-title">
                    <h3>{s.title}</h3>
                    <p className="scn-meta">{LANGS[s.lang].name}, calling as {nameFor(s.caller)}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => onUseCaller(s.caller)}
                    disabled={callActive}
                    title={callActive ? 'End the current call first' : undefined}
                  >
                    Use this caller
                  </button>
                </header>
                <ul className="scn-proves" aria-label="What this scenario shows">
                  {s.proves.map((p) => <li key={p}>{p}</li>)}
                </ul>
                <ol className="steps">
                  <li className="steps-head" aria-hidden="true"><span>Caller says</span><span>Agent should</span></li>
                  {s.steps.map((st, j) => (
                    <li key={j} className="step">
                      <div className="step-say">
                        {st.say ? (
                          <>
                            <q lang={htmlLang(st.lang || s.lang)}>{st.say}</q>
                            <CopyButton text={st.say} />
                          </>
                        ) : (
                          <span className="step-do">{st.do}</span>
                        )}
                      </div>
                      <div className="step-expect">{st.expect}</div>
                    </li>
                  ))}
                </ol>
                <p className="scn-show"><strong>Point at:</strong> {s.show}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ---------- callers ---------- */}
        <section id="guide-callers" className="guide-section">
          <h2>Demo callers</h2>
          <p className="section-intro">
            Pick these in the Caller list. Any other valid 10-digit mobile number, such as 99000 12345, is treated as a new caller.
          </p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Caller</th>
                  <th>Location</th>
                  <th>Usual language</th>
                  <th>Vehicles</th>
                  <th>Open items</th>
                  <th>Good for showing</th>
                </tr>
              </thead>
              <tbody>
                {CUSTOMERS.map((c) => {
                  const items = openItems(c);
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="cell-strong">{c.name}</div>
                        <div className="cell-sub">{formatPhone(c.phone)}</div>
                      </td>
                      <td>
                        {c.city}
                        <div className="cell-sub">Pincode {c.pincode}</div>
                      </td>
                      <td>
                        {LANGS[c.pref_lang].name}
                        <div className="cell-sub" lang={htmlLang(c.pref_lang)}>{LANGS[c.pref_lang].native}</div>
                      </td>
                      <td>
                        <ul className="cell-list">
                          {c.vehicles.map((v) => (
                            <li key={v.reg}>
                              <span className="plate plate-sm"><span>{plateText(v.reg)}</span></span>
                              <div>{SKUS[v.sku].variant}</div>
                              <div className="cell-sub">{vehicleStatus(v, today)}</div>
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td>
                        {items.length ? items.map((r) => (
                          <div key={r.id} className="cell-item">
                            <div className="cell-strong">{r.id}</div>
                            <div className="cell-sub">{r.detail}</div>
                          </div>
                        )) : <span className="cell-sub">None</span>}
                      </td>
                      <td className="cell-sub">{c.demo_note}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* ---------- centres ---------- */}
        <section id="guide-centres" className="guide-section">
          <h2>Service centres</h2>
          <p className="section-intro">
            The agent recommends the nearest centre that can actually service the vehicle, so a farther centre is sometimes the right answer.
          </p>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Centre</th>
                  <th>City</th>
                  <th>Can service</th>
                  <th>Test drive cars</th>
                </tr>
              </thead>
              <tbody>
                {LOCATIONS.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <div className="cell-strong">{l.name}</div>
                      <div className="cell-sub">{l.address}</div>
                    </td>
                    <td>{l.city}</td>
                    <td>
                      <div className="pill-list">
                        {l.caps.map((c) => <span key={c} className="pill">{CAP_LABELS[c]}</span>)}
                      </div>
                    </td>
                    <td className="cell-sub">{l.demo_fleet.map((s) => SKUS[s].variant).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h3 className="sub-h">Pincodes that work</h3>
          <div className="pins">
            {TEST_PINCODES.map((p) => (
              <div key={p.pin} className="pin">
                <strong>{p.pin}</strong>
                {p.area}
              </div>
            ))}
          </div>
        </section>

        {/* ---------- knowledge base ---------- */}
        <section id="guide-kb" className="guide-section">
          <h2>Knowledge base</h2>
          <p className="section-intro">
            Everything the agent can answer about service, warranty, roadside help, models and features. It searches this list before answering, and says so when something is not covered.
          </p>
          <div className="kb-tools">
            <input
              className="input kb-search"
              type="search"
              placeholder="Search, for example battery, warranty, CarPlay"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search the knowledge base"
            />
            <div className="filter-row" role="group" aria-label="Filter by category">
              <button type="button" className="filter" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All</button>
              {KB_CATEGORIES.map((c) => (
                <button key={c} type="button" className="filter" aria-pressed={category === c} onClick={() => setCategory(c)}>
                  {CATEGORY_NAMES[c] || c}
                </button>
              ))}
            </div>
            <p className="kb-count">{kbItems.length} of {KB.length} entries</p>
          </div>
          <div className="qa-list">
            {kbItems.length === 0 && <p className="empty-note">Nothing matches. Try a shorter word, or choose All.</p>}
            {kbItems.map((e) => (
              <details key={e.id} className="qa">
                <summary>
                  <span className="qa-cat">{CATEGORY_NAMES[e.cat] || e.cat}</span>
                  <span>{e.q}</span>
                </summary>
                <div className="qa-body">
                  <p>{e.a}</p>
                  {e.steps && (
                    <ol>
                      {e.steps.map((st) => <li key={st}>{st}</li>)}
                    </ol>
                  )}
                  {e.escalate && <p className="qa-meta">Escalates when: {e.escalate}</p>}
                  {e.action && <p className="qa-meta">Next step offered: {e.action.replace(/_/g, ' ')}</p>}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* ---------- presenter FAQ ---------- */}
        <section id="guide-faq" className="guide-section">
          <h2>Presenter FAQ</h2>
          <p className="section-intro">Short answers to the questions people usually ask during the demo.</p>
          <div className="qa-list">
            {PRESENTER_FAQ.map((f) => (
              <details key={f.q} className="qa">
                <summary><span>{f.q}</span></summary>
                <div className="qa-body"><p>{f.a}</p></div>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}