'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Papa from 'papaparse';
import ParetoChart from './components/ParetoChart';

// ─── Tipos ───────────────────────────────────────────────────────────────────
interface Row {
  uf: string;
  servico: string;
  pove: string;
  atividade: string;
  NomedoCliente: string;
  circuito: string;
  [key: string]: string;
}

// ─── Constantes ──────────────────────────────────────────────────────────────
const DEFAULT_SERVICOS = ['Instalação', 'INSINET', 'ALTCTEC', 'INSMTRO', 'Modificacao de Velocidade'];
const ALL_UFS = ['SP', 'RJ', 'MG', 'RS', 'PR', 'SC', 'BA', 'PE', 'CE', 'GO', 'DF', 'PA', 'AM', 'MA', 'ES', 'MT', 'MS', 'RN', 'PB', 'AL', 'SE', 'PI', 'RO', 'TO', 'AC', 'AP', 'RR'];
const ALL_POVE = ['SIM', 'NAO'];

const PRIORITY_COLS = ['NomedoCliente', 'circuito'];
const HIDDEN_COLS: string[] = [];

// ─── Helper: contagem ─────────────────────────────────────────────────────────
function countBy(rows: Row[], key: keyof Row): Record<string, number> {
  return rows.reduce((acc, r) => {
    const val = r[key] || '(vazio)';
    acc[val] = (acc[val] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
}

// ─── Componente MultiSelect ───────────────────────────────────────────────────
function MultiSelect({
  label, options, selected, onChange,
}: { label: string; options: string[]; selected: string[]; onChange: (v: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const allChecked = selected.length === options.length;

  const toggle = (val: string) => {
    onChange(selected.includes(val) ? selected.filter((x) => x !== val) : [...selected, val]);
  };
  const toggleAll = () => onChange(allChecked ? [] : [...options]);

  return (
    <div style={{ position: 'relative' }}>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>
        {label}
      </label>
      <button
        onClick={() => setOpen(!open)}
        style={{
          width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '10px 14px', color: 'var(--text-primary)', fontSize: 13,
          textAlign: 'left', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          transition: 'border-color 0.2s',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
        onMouseLeave={(e) => (e.currentTarget.style.borderColor = open ? 'var(--accent)' : 'var(--border)')}
      >
        <span style={{ color: selected.length === 0 ? 'var(--text-muted)' : 'var(--text-primary)' }}>
          {selected.length === 0 ? 'Nenhum' : selected.length === options.length ? 'Todos' : `${selected.length} selecionado(s)`}
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: '0.2s' }}>
          <path d="M6 9l6 6 6-6" stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 100,
          background: '#1a2235', border: '1px solid var(--border)', borderRadius: 12,
          marginTop: 4, maxHeight: 260, overflowY: 'auto', boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
        }}>
          <div className="filter-option" onClick={toggleAll} style={{ borderBottom: '1px solid var(--border)', fontWeight: 600 }}>
            <input type="checkbox" readOnly checked={allChecked} style={{ accentColor: 'var(--accent)' }} />
            Todos
          </div>
          {options.map((opt) => (
            <div key={opt} className="filter-option" onClick={() => toggle(opt)}>
              <input type="checkbox" readOnly checked={selected.includes(opt)} style={{ accentColor: 'var(--accent)' }} />
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────────────────────
export default function Dashboard() {
  const [rows, setRows] = useState<Row[]>([]);
  const [allCols, setAllCols] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dataDate, setDataDate] = useState('');

  // Filtros
  const [selUF, setSelUF] = useState<string[]>(['SP']);
  const [allServicos, setAllServicos] = useState<string[]>(DEFAULT_SERVICOS);
  const [selServico, setSelServico] = useState<string[]>(DEFAULT_SERVICOS);
  const [selPove, setSelPove] = useState<string[]>(['SIM']);
  const [searchCliente, setSearchCliente] = useState('');
  const [searchCircuito, setSearchCircuito] = useState('');

  // Tabela
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState('NomedoCliente');
  const [sortAsc, setSortAsc] = useState(true);
  const PAGE_SIZE = 50;

  // ── Carrega CSV ──
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await fetch('/api/data');
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.error || 'Erro ao carregar dados');
        }
        const text = await res.text();

        Papa.parse<Row>(text, {
          header: true,
          delimiter: ';',
          skipEmptyLines: true,
          complete: (result) => {
            const data = result.data as Row[];
            setRows(data);

            // Colunas — prioridade primeiro
            const cols = result.meta.fields || [];
            const rest = cols.filter((c) => !PRIORITY_COLS.includes(c) && !HIDDEN_COLS.includes(c));
            setAllCols([...PRIORITY_COLS, ...rest]);

            // Serviços únicos do CSV
            const servs = [...new Set(data.map((r) => r.servico).filter(Boolean))].sort();
            setAllServicos(servs);

            // Data do arquivo
            const now = new Date();
            setDataDate(now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }));

            setLoading(false);
          },
          error: () => { throw new Error('Falha ao parsear o CSV'); },
        });
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : 'Erro desconhecido');
        setLoading(false);
      }
    };
    load();
  }, []);

  // ── Filtra ──
  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const ufOk = selUF.length === 0 || selUF.includes(r.uf);
      const svcOk = selServico.length === 0 || selServico.includes(r.servico);
      const poveOk = selPove.length === 0 || selPove.includes((r.pove || '').toUpperCase());
      const cliOk = !searchCliente || (r.NomedoCliente || '').toLowerCase().includes(searchCliente.toLowerCase());
      const cirOk = !searchCircuito || (r.circuito || '').toLowerCase().includes(searchCircuito.toLowerCase());
      return ufOk && svcOk && poveOk && cliOk && cirOk;
    });
  }, [rows, selUF, selServico, selPove, searchCliente, searchCircuito]);

  // ── Ordena + pagina ──
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const va = (a[sortCol] || '').toLowerCase();
      const vb = (b[sortCol] || '').toLowerCase();
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
  }, [filtered, sortCol, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paginated = useMemo(() => sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [sorted, page]);

  const handleSort = useCallback((col: string) => {
    if (sortCol === col) setSortAsc((a) => !a);
    else { setSortCol(col); setSortAsc(true); }
    setPage(1);
  }, [sortCol]);

  // ── Paretos ──
  const atividadeData = useMemo(() => countBy(filtered, 'atividade'), [filtered]);
  const clienteData = useMemo(() => countBy(filtered, 'NomedoCliente'), [filtered]);

  // ── Logout ──
  const handleLogout = async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  };

  // ── KPIs ──
  const kpiServicos = useMemo(() => {
    const c = countBy(filtered, 'servico');
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 4);
  }, [filtered]);

  // ─── Render: Loading ───
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
        <div className="spinner" style={{ width: 56, height: 56 }} />
        <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>Carregando dados do backlog...</p>
      </div>
    );
  }

  // ─── Render: Error ───
  if (error) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
        <div style={{ fontSize: 48 }}>⚠️</div>
        <h2 style={{ color: '#f87171', fontSize: 20, fontWeight: 700 }}>Dados não encontrados</h2>
        <p style={{ color: 'var(--text-secondary)', textAlign: 'center', maxWidth: 400 }}>{error}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Execute o script <code style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: 4 }}>atualizar.ps1</code> para baixar os dados.</p>
      </div>
    );
  }

  // ─── Render: Dashboard ───
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>

      {/* ── Header ── */}
      <header style={{
        background: 'var(--bg-card)',
        borderBottom: '1px solid var(--border)',
        padding: '0 24px',
        height: 64,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 200,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <h1 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>Backlog B2B</h1>
            <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Atualizado: {dataDate}</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="badge badge-blue">{filtered.length.toLocaleString('pt-BR')} registros</span>
          <button onClick={handleLogout} className="btn-danger" style={{ padding: '8px 16px', fontSize: 13 }}>
            Sair
          </button>
        </div>
      </header>

      <main style={{ padding: '24px', maxWidth: 1600, margin: '0 auto' }}>

        {/* ── Filtros ── */}
        <div className="filter-panel" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M3 6h18M6 12h12M9 18h6" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" /></svg>
              Filtros
            </h2>
            <button onClick={() => { setSelUF(['SP']); setSelServico(DEFAULT_SERVICOS); setSelPove(['SIM']); setSearchCliente(''); setSearchCircuito(''); setPage(1); }}
              style={{ fontSize: 12, color: 'var(--accent-light)', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 8px' }}>
              Restaurar padrões
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
            <MultiSelect label="UF" options={ALL_UFS} selected={selUF} onChange={(v) => { setSelUF(v); setPage(1); }} />
            <MultiSelect label="Serviço" options={allServicos} selected={selServico} onChange={(v) => { setSelServico(v); setPage(1); }} />
            <MultiSelect label="POVE" options={ALL_POVE} selected={selPove} onChange={(v) => { setSelPove(v); setPage(1); }} />
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Buscar Cliente</label>
              <input id="search-cliente" className="input-field" placeholder="Nome do cliente..." value={searchCliente} onChange={(e) => { setSearchCliente(e.target.value); setPage(1); }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>Buscar Circuito</label>
              <input id="search-circuito" className="input-field" placeholder="Código do circuito..." value={searchCircuito} onChange={(e) => { setSearchCircuito(e.target.value); setPage(1); }} />
            </div>
          </div>
        </div>

        {/* ── KPIs ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
          <div className="card fade-in">
            <p style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Total Filtrado</p>
            <p className="kpi-value">{filtered.length.toLocaleString('pt-BR')}</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>de {rows.length.toLocaleString('pt-BR')} total</p>
          </div>
          {kpiServicos.map(([srv, cnt]) => (
            <div key={srv} className="card fade-in">
              <p style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{srv}</p>
              <p className="kpi-value" style={{ fontSize: '2rem' }}>{cnt.toLocaleString('pt-BR')}</p>
            </div>
          ))}
        </div>

        {/* ── Paretos ── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <ParetoChart data={atividadeData} title="Pareto — Atividade" color="#3b82f6" maxItems={15} />
          <ParetoChart data={clienteData} title="Pareto — Cliente (Top 15)" color="#8b5cf6" maxItems={15} />
        </div>

        {/* ── Tabela ── */}
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              Registros Detalhados
            </h3>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Pág. {page}/{totalPages} · {sorted.length} registros
            </span>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: '60vh', overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  {allCols.map((col) => (
                    <th key={col} onClick={() => handleSort(col)} title={col}>
                      {col.length > 16 ? col.slice(0, 16) + '…' : col}
                      {sortCol === col && (
                        <span style={{ marginLeft: 4 }}>{sortAsc ? '↑' : '↓'}</span>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paginated.map((row, i) => (
                  <tr key={i}>
                    {allCols.map((col) => (
                      <td key={col} title={row[col] || ''}>
                        {row[col] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginação */}
          <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <button onClick={() => setPage(1)} disabled={page === 1} className="btn-primary" style={{ padding: '6px 12px', opacity: page === 1 ? 0.4 : 1, fontSize: 13 }}>«</button>
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn-primary" style={{ padding: '6px 14px', opacity: page === 1 ? 0.4 : 1, fontSize: 13 }}>‹</button>
            <span style={{ color: 'var(--text-secondary)', fontSize: 13, padding: '0 12px' }}>
              {page} de {totalPages}
            </span>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn-primary" style={{ padding: '6px 14px', opacity: page === totalPages ? 0.4 : 1, fontSize: 13 }}>›</button>
            <button onClick={() => setPage(totalPages)} disabled={page === totalPages} className="btn-primary" style={{ padding: '6px 12px', opacity: page === totalPages ? 0.4 : 1, fontSize: 13 }}>»</button>
          </div>
        </div>
      </main>
    </div>
  );
}
