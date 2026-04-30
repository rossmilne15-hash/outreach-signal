'use client';
import { useState, useEffect, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, CartesianGrid,
} from 'recharts';
import {
  Activity, AlertTriangle, ArrowUpRight, CheckCircle2, Clock,
  Pause, Send, TrendingUp, Users, XCircle, Sparkles, Inbox,
} from 'lucide-react';
import { supabase } from '../lib/supabase';

const OWNER_ID = 'aaaaaaaa-0000-0000-0000-000000000001';

export default function Dashboard() {
  const [now, setNow] = useState(new Date());
  const [accounts, setAccounts] = useState([]);
  const [timeseries, setTimeseries] = useState([]);
  const [events, setEvents] = useState([]);
  const [brief, setBrief] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        // Load accounts with today stats
        const { data: acctData } = await supabase
          .from('account_today_stats')
          .select('*')
          .eq('owner_id', OWNER_ID);
        if (acctData) setAccounts(acctData);

        // Load 14-day timeseries
        const { data: tsData } = await supabase
          .from('daily_volume_14d')
          .select('*')
          .eq('owner_id', OWNER_ID)
          .order('day', { ascending: true });
        if (tsData) {
          setTimeseries(tsData.map((r, i) => ({
            day: 'D' + (i + 1),
            sent: r.sent || 0,
            accepted: r.accepted || 0,
            replied: r.replied || 0,
          })));
        }

        // Load recent activity
        const { data: evData } = await supabase
          .from('recent_activity')
          .select('*')
          .eq('owner_id', OWNER_ID)
          .limit(20);
        if (evData) setEvents(evData);

        // Load today's brief
        const today = new Date().toISOString().split('T')[0];
        const { data: briefData } = await supabase
          .from('daily_briefs')
          .select('*')
          .eq('owner_id', OWNER_ID)
          .eq('brief_date', today)
          .single();
        if (briefData) setBrief(briefData);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const totals = useMemo(() =>
    timeseries.reduce(
      (acc, d) => ({ sent: acc.sent + d.sent, accepted: acc.accepted + d.accepted, replied: acc.replied + d.replied }),
      { sent: 0, accepted: 0, replied: 0 }
    ), [timeseries]);

  const acceptanceRate = useMemo(() =>
    totals.sent > 0 ? ((totals.accepted / totals.sent) * 100).toFixed(1) : '0.0', [totals]);
  const replyRate = useMemo(() =>
    totals.accepted > 0 ? ((totals.replied / totals.accepted) * 100).toFixed(1) : '0.0', [totals]);

  const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();

  const eventIcon = {
    sent: <Send size={14} strokeWidth={2.2} />,
    accepted: <CheckCircle2 size={14} strokeWidth={2.2} />,
    replied: <Inbox size={14} strokeWidth={2.2} />,
    paused: <AlertTriangle size={14} strokeWidth={2.2} />,
    flagged: <AlertTriangle size={14} strokeWidth={2.2} />,
  };

  const eventColor = {
    sent: 'var(--ink-soft)',
    accepted: 'var(--accent)',
    replied: 'var(--gold)',
    paused: 'var(--danger)',
    flagged: 'var(--danger)',
  };

  return (
    <div className="root">
      <style>{`
        :root {
          --bg: #f4efe6; --bg-card: #faf6ee; --bg-card-2: #ede6d6;
          --ink: #1a1815; --ink-soft: #6b6357; --line: #d9cfb8; --line-soft: #e8dec8;
          --accent: #2d5f3f; --gold: #b8862b; --danger: #a83a2a;
          --display: 'Fraunces', 'Times New Roman', serif;
          --body: 'Inter', system-ui, sans-serif;
          --mono: 'JetBrains Mono', 'Menlo', monospace;
        }
        * { box-sizing: border-box; }
        .root { min-height: 100vh; background: var(--bg); color: var(--ink); font-family: var(--body); padding: 20px 16px 80px; max-width: 480px; margin: 0 auto; }
        .header { display: flex; justify-content: space-between; align-items: flex-end; padding-bottom: 16px; border-bottom: 1px solid var(--line); margin-bottom: 20px; }
        .header-title { font-family: var(--display); font-weight: 800; font-size: 28px; line-height: 0.95; letter-spacing: -0.02em; font-style: italic; }
        .header-title .amp { color: var(--accent); font-style: normal; font-weight: 500; padding: 0 2px; }
        .header-sub { font-family: var(--mono); font-size: 9px; letter-spacing: 0.18em; color: var(--ink-soft); text-transform: uppercase; margin-top: 4px; }
        .header-meta { font-family: var(--mono); font-size: 10px; text-align: right; color: var(--ink-soft); line-height: 1.5; letter-spacing: 0.06em; }
        .live { display: inline-flex; align-items: center; gap: 5px; color: var(--accent); font-weight: 600; }
        .pulse { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); animation: pulse 2s ease-in-out infinite; }
        @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(0.85); } }
        .section-head { display: flex; justify-content: space-between; align-items: baseline; margin: 24px 0 10px; }
        .section-head h2 { font-family: var(--display); font-weight: 600; font-size: 16px; letter-spacing: -0.01em; margin: 0; }
        .section-head .count { font-family: var(--mono); font-size: 10px; color: var(--ink-soft); letter-spacing: 0.1em; }
        .brief { background: var(--bg-card); border: 1px solid var(--line); border-left: 3px solid var(--accent); padding: 16px 18px; }
        .brief-tag { display: inline-flex; align-items: center; gap: 5px; font-family: var(--mono); font-size: 9px; letter-spacing: 0.18em; color: var(--accent); text-transform: uppercase; margin-bottom: 8px; font-weight: 600; }
        .brief-text { font-family: var(--display); font-size: 15px; line-height: 1.5; letter-spacing: -0.005em; color: var(--ink); font-style: italic; }
        .stat-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .stat-card { background: var(--bg-card); border: 1px solid var(--line); padding: 12px 14px 8px; }
        .stat-label { font-family: var(--mono); font-size: 9px; letter-spacing: 0.16em; color: var(--ink-soft); text-transform: uppercase; }
        .stat-value { font-family: var(--display); font-size: 32px; font-weight: 600; letter-spacing: -0.03em; line-height: 1; margin-top: 4px; }
        .stat-delta { font-family: var(--mono); font-size: 10px; color: var(--accent); display: inline-flex; align-items: center; gap: 2px; background: color-mix(in srgb, var(--accent) 12%, transparent); padding: 2px 5px; border-radius: 2px; }
        .funnel { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; align-items: center; gap: 6px; background: var(--bg-card); border: 1px solid var(--line); padding: 14px; margin-top: 8px; }
        .funnel-step { text-align: center; }
        .funnel-num { font-family: var(--display); font-weight: 600; font-size: 22px; letter-spacing: -0.02em; }
        .funnel-cap { font-family: var(--mono); font-size: 8px; letter-spacing: 0.16em; color: var(--ink-soft); text-transform: uppercase; }
        .funnel-arrow { font-family: var(--mono); color: var(--ink-soft); font-size: 11px; }
        .funnel-rate { font-family: var(--mono); font-size: 9px; color: var(--accent); display: block; margin-top: 2px; }
        .chart-card { background: var(--bg-card); border: 1px solid var(--line); padding: 14px 4px 8px 4px; }
        .chart-card-head { display: flex; justify-content: space-between; align-items: center; padding: 0 12px 8px; }
        .chart-card-head h3 { font-family: var(--display); font-weight: 500; font-size: 13px; margin: 0; }
        .legend { display: flex; gap: 10px; font-family: var(--mono); font-size: 9px; letter-spacing: 0.08em; color: var(--ink-soft); }
        .legend-dot { display: inline-block; width: 8px; height: 2px; vertical-align: middle; margin-right: 4px; }
        .accounts-stack { display: flex; flex-direction: column; }
        .account-row { background: var(--bg-card); border: 1px solid var(--line); border-bottom: none; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
        .account-row:last-child { border-bottom: 1px solid var(--line); }
        .account-name { font-family: var(--display); font-weight: 600; font-size: 15px; letter-spacing: -0.01em; }
        .account-role { font-size: 11px; color: var(--ink-soft); }
        .account-metrics { display: grid; grid-template-columns: auto auto 1fr; align-items: center; gap: 12px; }
        .metric-block { display: flex; flex-direction: column; gap: 1px; }
        .metric-num { font-family: var(--mono); font-size: 14px; font-weight: 600; line-height: 1; }
        .metric-denom { color: var(--ink-soft); font-weight: 400; }
        .metric-cap { font-family: var(--mono); font-size: 8px; letter-spacing: 0.14em; color: var(--ink-soft); }
        .util-bar { height: 4px; background: var(--line-soft); position: relative; border-radius: 1px; }
        .util-fill { position: absolute; top: 0; left: 0; height: 100%; transition: width 0.4s ease; }
        .status-dot { display: inline-flex; align-items: center; gap: 6px; font-family: var(--mono); font-size: 10px; letter-spacing: 0.12em; }
        .events { background: var(--bg-card); border: 1px solid var(--line); padding: 4px 0; }
        .event-row { display: grid; grid-template-columns: 32px 18px 1fr; gap: 8px; padding: 12px 14px; border-bottom: 1px dashed var(--line-soft); align-items: flex-start; }
        .event-row:last-child { border-bottom: none; }
        .event-time { font-family: var(--mono); font-size: 10px; color: var(--ink-soft); padding-top: 2px; }
        .event-body { min-width: 0; }
        .event-headline { font-size: 12.5px; line-height: 1.4; }
        .event-account { font-weight: 600; }
        .event-arrow { color: var(--ink-soft); margin: 0 4px; font-family: var(--mono); }
        .event-target { color: var(--ink-soft); }
        .event-note { font-family: var(--display); font-style: italic; font-size: 12px; color: var(--ink); margin-top: 3px; padding-left: 8px; border-left: 2px solid var(--line); }
        .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid var(--line); font-family: var(--mono); font-size: 9px; letter-spacing: 0.16em; color: var(--ink-soft); text-transform: uppercase; text-align: center; }
        .loading { text-align: center; padding: 40px; font-family: var(--mono); font-size: 11px; color: var(--ink-soft); letter-spacing: 0.1em; }
      `}</style>

      <div className="header">
        <div>
          <div className="header-title">outreach<span className="amp">&amp;</span>signal</div>
          <div className="header-sub">Connection desk · v0.1</div>
        </div>
        <div className="header-meta">
          <div className="live"><span className="pulse" /> LIVE</div>
          <div>{timeStr}</div>
          <div>{dateStr}</div>
        </div>
      </div>

      {loading ? (
        <div className="loading">LOADING DATA...</div>
      ) : (
        <>
          <div className="brief">
            <div className="brief-tag"><Sparkles size={10} /> Morning brief · written by Claude</div>
            <div className="brief-text">
              {brief?.body || 'No brief yet for today. Add data via the Supabase table editor or trigger the Claude brief generator.'}
            </div>
          </div>

          <div className="section-head">
            <h2>Last 14 days</h2>
            <span className="count">ROLLING</span>
          </div>
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Sent</div>
              <div className="stat-value">{totals.sent.toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Accepted</div>
              <div className="stat-value" style={{color: 'var(--accent)'}}>{totals.accepted.toLocaleString()}</div>
            </div>
          </div>

          <div className="funnel">
            <div className="funnel-step">
              <div className="funnel-num">{totals.sent}</div>
              <div className="funnel-cap">Sent</div>
            </div>
            <div className="funnel-arrow">›<span className="funnel-rate">{acceptanceRate}%</span></div>
            <div className="funnel-step">
              <div className="funnel-num" style={{color: 'var(--accent)'}}>{totals.accepted}</div>
              <div className="funnel-cap">Accepted</div>
            </div>
            <div className="funnel-arrow">›<span className="funnel-rate">{replyRate}%</span></div>
            <div className="funnel-step">
              <div className="funnel-num" style={{color: 'var(--gold)'}}>{totals.replied}</div>
              <div className="funnel-cap">Replied</div>
            </div>
          </div>

          {timeseries.length > 0 && (
            <>
              <div className="section-head">
                <h2>Daily volume</h2>
                <span className="count">14D</span>
              </div>
              <div className="chart-card">
                <div className="chart-card-head">
                  <h3>Sent vs. accepted</h3>
                  <div className="legend">
                    <span><span className="legend-dot" style={{background: 'var(--ink-soft)'}} />SENT</span>
                    <span><span className="legend-dot" style={{background: 'var(--accent)'}} />ACCEPT</span>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={160}>
                  <LineChart data={timeseries} margin={{top: 6, right: 16, left: 8, bottom: 6}}>
                    <CartesianGrid stroke="var(--line-soft)" strokeDasharray="2 4" vertical={false} />
                    <XAxis dataKey="day" tick={{fontSize: 9, fontFamily: 'var(--mono)', fill: 'var(--ink-soft)'}} axisLine={false} tickLine={false} />
                    <YAxis tick={{fontSize: 9, fontFamily: 'var(--mono)', fill: 'var(--ink-soft)'}} axisLine={false} tickLine={false} width={24} />
                    <Tooltip contentStyle={{background: 'var(--bg-card)', border: '1px solid var(--line)', borderRadius: 0, fontFamily: 'var(--mono)', fontSize: 11}} cursor={{stroke: 'var(--ink-soft)', strokeDasharray: '2 4'}} />
                    <Line type="monotone" dataKey="sent" stroke="var(--ink-soft)" strokeWidth={1.5} dot={false} />
                    <Line type="monotone" dataKey="accepted" stroke="var(--accent)" strokeWidth={2} dot={{r: 2.5, fill: 'var(--accent)'}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          <div className="section-head">
            <h2>Accounts</h2>
            <span className="count">{accounts.filter(a => a.status !== 'paused').length}/{accounts.length} ACTIVE</span>
          </div>
          <div className="accounts-stack">
            {accounts.length === 0 ? (
              <div style={{padding: 16, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)'}}>No accounts yet. Add one via Supabase table editor.</div>
            ) : accounts.map(a => {
              const utilization = a.daily_limit > 0 ? (a.sent_today / a.daily_limit) * 100 : 0;
              const statusColor = {active: 'var(--accent)', warming: 'var(--gold)', paused: 'var(--danger)', banned: 'var(--danger)'}[a.status] || 'var(--ink-soft)';
              return (
                <div key={a.account_id} className="account-row">
                  <div style={{display: 'flex', flexDirection: 'column', gap: 4}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: 10}}>
                      <span className="account-name">{a.name}</span>
                      <span className="status-dot" style={{color: statusColor}}>
                        <span style={{width: 6, height: 6, borderRadius: '50%', background: statusColor, display: 'inline-block'}} />
                        {a.status?.toUpperCase()}
                      </span>
                    </div>
                    <span className="account-role">{a.role}</span>
                  </div>
                  <div className="account-metrics">
                    <div className="metric-block">
                      <div className="metric-num">{a.sent_today || 0}<span className="metric-denom">/{a.daily_limit || '—'}</span></div>
                      <div className="metric-cap">TODAY</div>
                    </div>
                    <div className="metric-block">
                      <div className="metric-num" style={{color: a.health > 80 ? 'var(--accent)' : a.health > 60 ? 'var(--gold)' : 'var(--danger)'}}>{a.health}</div>
                      <div className="metric-cap">HEALTH</div>
                    </div>
                    <div className="util-bar">
                      <div className="util-fill" style={{width: utilization + '%', background: utilization > 90 ? 'var(--gold)' : 'var(--accent)'}} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="section-head">
            <h2>Activity</h2>
            <span className="count">LIVE FEED</span>
          </div>
          <div className="events">
            {events.length === 0 ? (
              <div style={{padding: 16, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-soft)'}}>No events yet. Add events via Supabase table editor.</div>
            ) : events.map(e => (
              <div key={e.id} className="event-row">
                <span className="event-time">{new Date(e.created_at).toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'})}</span>
                <span style={{color: eventColor[e.type] || 'var(--ink-soft)', paddingTop: 1}}>{eventIcon[e.type] || <Activity size={14} />}</span>
                <div className="event-body">
                  <div className="event-headline">
                    <span className="event-account">{e.account_name}</span>
                    {e.target_name && <><span className="event-arrow">→</span><span className="event-target">{e.target_name}{e.target_headline ? ', ' + e.target_headline : ''}</span></>}
                  </div>
                  {e.reply_summary && <div className="event-note">{e.reply_summary}</div>}
                </div>
              </div>
            ))}
          </div>

          <div className="footer">— end of feed —</div>
        </>
      )}
    </div>
  );
}
