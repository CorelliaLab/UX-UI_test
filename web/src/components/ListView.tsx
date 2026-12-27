import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, FolderInput } from 'lucide-react';
import type { KGExtras, XRayCircuit, XRayDocument, XRayNode } from '../types/xray';
import { canDrillInto, getDepthColor } from '../engine/graphView';
import { resolveConceptId } from './InspectorPane';

interface ListViewProps {
  doc: XRayDocument;
  extras: KGExtras;
  nodeMap: Map<string, XRayNode>;
  selectedNodeId: string | null;
  activeCircuit: XRayCircuit | null;
  activeCircuitNodeIds: Set<string>;
  onSelectNode: (id: string) => void;
  onDrillAndShowGraph: (id: string) => void;
}

type SortKey = 'name' | 'depth' | 'pagerank' | 'betweenness' | 'fanOut' | 'fanIn' | 'circuitCount';
type KindFilter = 'file' | 'callable' | 'package' | 'all';

function formatStatusChip(node: XRayNode, extras: KGExtras): { label: string; cls: string } {
  const cid = resolveConceptId(node);
  const extra = cid ? extras.concepts[cid] : undefined;
  if (extra) {
    switch (extra.status) {
      case 'horizon':
        return { label: 'Horizon', cls: 'status-horizon' };
      case 'familiar-leaf':
        return { label: 'Foundation', cls: 'status-familiar-leaf' };
      case 'rusty-review':
        return { label: 'Review', cls: 'status-rusty-review' };
      default:
        return { label: 'Concept', cls: 'status-unfamiliar' };
    }
  }
  if (node.kind === 'package') return { label: 'Layer', cls: 'status-merged' };
  return { label: 'Section', cls: 'role-utility' };
}

export const ListView: React.FC<ListViewProps> = ({
  doc,
  extras,
  nodeMap,
  selectedNodeId,
  activeCircuit,
  activeCircuitNodeIds,
  onSelectNode,
  onDrillAndShowGraph,
}) => {
  const [sortKey, setSortKey] = useState<SortKey>('pagerank');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [kindFilter, setKindFilter] = useState<KindFilter>('file');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'depth' ? 'asc' : 'desc');
    }
  };

  const rows = useMemo(() => {
    const base = doc.nodes.filter((n) => {
      if (n.kind === 'workspace') return false;
      if (kindFilter === 'all') return true;
      if (kindFilter === 'callable') return n.kind === 'callable' || n.kind === 'type' || n.kind === 'state';
      return n.kind === kindFilter;
    });
    return [...base].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'name':
          cmp = a.name.localeCompare(b.name);
          break;
        default:
          cmp = (a.metrics[sortKey] ?? 0) - (b.metrics[sortKey] ?? 0);
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [doc.nodes, kindFilter, sortKey, sortDir]);

  const maxPagerank = useMemo(
    () => Math.max(0.01, ...rows.map((r) => r.metrics.pagerank)),
    [rows],
  );
  const maxBetweenness = useMemo(
    () => Math.max(0.01, ...rows.map((r) => r.metrics.betweenness)),
    [rows],
  );

  const sortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return sortDir === 'asc' ? (
      <ArrowUp size={11} className="sort-icon" />
    ) : (
      <ArrowDown size={11} className="sort-icon" />
    );
  };

  const isCriticalActive = activeCircuit?.kind === 'critical_path';
  const circuitStepLookup = useMemo(() => {
    const map = new Map<string, number>();
    if (!activeCircuit) return map;
    const ordered =
      activeCircuit.kind === 'critical_path' && activeCircuit.readingOrderIds.length > 0
        ? activeCircuit.readingOrderIds
        : activeCircuit.nodeIds;
    ordered.forEach((id, i) => {
      const step = i + 1;
      map.set(id, step);
      let curr = nodeMap.get(id)?.parentId ?? null;
      while (curr) {
        const parent = nodeMap.get(curr);
        if (!parent) break;
        if (parent.kind === 'file' && !map.has(parent.id)) {
          map.set(parent.id, step);
          break;
        }
        curr = parent.parentId;
      }
    });
    return map;
  }, [activeCircuit, nodeMap]);

  return (
    <div className="list-view-wrap">
      <div className="list-view-header">
        <div className="list-view-heading">
          <h2 className="list-view-title">Concept Catalog</h2>
          <span className="list-view-sub">
            {rows.length} {rows.length === 1 ? 'item' : 'items'} — sort by Centrality for foundational hubs or Hinge for mandatory choke-points.
          </span>
        </div>

        <div className="segmented" role="group" aria-label="Filter catalog stratum">
          {(
            [
              { id: 'file', label: 'Concepts' },
              { id: 'callable', label: 'Sections' },
              { id: 'package', label: 'Layers' },
              { id: 'all', label: 'All' },
            ] as { id: KindFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className={`seg-btn ${kindFilter === f.id ? 'active' : ''}`}
              onClick={() => setKindFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="metric-table-scroll">
        <table className="metric-table">
          <thead>
            <tr>
              <th
                className={`col-concept ${sortKey === 'name' ? 'is-sorted' : ''}`}
                onClick={() => handleSort('name')}
              >
                <span className="th-inner">Concept {sortIcon('name')}</span>
              </th>
              <th
                className={`col-status ${sortKey === 'depth' ? 'is-sorted' : ''}`}
                onClick={() => handleSort('depth')}
              >
                <span className="th-inner">Status {sortIcon('depth')}</span>
              </th>
              <th
                className={`num col-num ${sortKey === 'pagerank' ? 'is-sorted' : ''}`}
                onClick={() => handleSort('pagerank')}
              >
                <span className="th-inner th-num">{sortIcon('pagerank')} Centrality</span>
              </th>
              <th
                className={`num col-num ${sortKey === 'betweenness' ? 'is-sorted' : ''}`}
                onClick={() => handleSort('betweenness')}
              >
                <span className="th-inner th-num">{sortIcon('betweenness')} Hinge</span>
              </th>
              <th
                className={`num col-tight ${sortKey === 'fanOut' ? 'is-sorted' : ''}`}
                onClick={() => handleSort('fanOut')}
              >
                <span className="th-inner th-num">{sortIcon('fanOut')} Prereqs</span>
              </th>
              <th
                className={`num col-tight ${sortKey === 'fanIn' ? 'is-sorted' : ''}`}
                onClick={() => handleSort('fanIn')}
              >
                <span className="th-inner th-num">{sortIcon('fanIn')} Unlocks</span>
              </th>
              <th
                className={`num col-tight ${sortKey === 'circuitCount' ? 'is-sorted' : ''}`}
                onClick={() => handleSort('circuitCount')}
              >
                <span className="th-inner th-num">{sortIcon('circuitCount')} Paths</span>
              </th>
              <th className="col-action" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((node) => {
              const drillable = canDrillInto(node, nodeMap);
              const parent = node.parentId ? nodeMap.get(node.parentId) : null;
              const status = formatStatusChip(node, extras);
              const stepNum = circuitStepLookup.get(node.id);
              const inActivePath = activeCircuitNodeIds.has(node.id) || stepNum !== undefined;
              const prPct = Math.round((node.metrics.pagerank / maxPagerank) * 100);
              const btPct = Math.round((node.metrics.betweenness / maxBetweenness) * 100);

              return (
                <tr
                  key={node.id}
                  className={[
                    selectedNodeId === node.id ? 'selected' : '',
                    inActivePath ? (isCriticalActive ? 'in-critical-path' : 'in-signal-path') : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onSelectNode(node.id)}
                >
                  <td className="col-concept">
                    <div className="table-name-cell">
                      <div className="table-name-row">
                        <span
                          className="table-depth-dot"
                          style={{ background: getDepthColor(node.metrics.depth) }}
                          aria-hidden="true"
                        />
                        <span className="table-name-main" title={node.name}>
                          {node.name}
                        </span>
                        {stepNum !== undefined && (
                          <span
                            className={`table-path-step ${isCriticalActive ? 'is-critical' : 'is-signal'}`}
                            title={`Step ${stepNum} on ${activeCircuit?.name ?? 'active path'}`}
                          >
                            #{stepNum}
                          </span>
                        )}
                      </div>
                      {parent && parent.kind !== 'workspace' && (
                        <span className="table-name-sub" title={parent.name}>
                          {parent.name}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="col-status">
                    <div className="table-status-cell">
                      <span className={`meta-chip ${status.cls}`}>{status.label}</span>
                      {node.isDominator && <span className="meta-chip dom-tag">Spine</span>}
                    </div>
                  </td>
                  <td className="num col-num">
                    <div className="metric-bar-cell">
                      <span className="metric-bar-val">{Math.round(node.metrics.pagerank * 100)}</span>
                      <span className="metric-bar-track" aria-hidden="true">
                        <span className="metric-bar-fill is-atlas" style={{ width: `${prPct}%` }} />
                      </span>
                    </div>
                  </td>
                  <td className="num col-num">
                    <div className="metric-bar-cell">
                      <span className="metric-bar-val">{Math.round(node.metrics.betweenness * 100)}</span>
                      <span className="metric-bar-track" aria-hidden="true">
                        <span className="metric-bar-fill is-ochre" style={{ width: `${btPct}%` }} />
                      </span>
                    </div>
                  </td>
                  <td className="num col-tight">{node.metrics.fanOut}</td>
                  <td className="num col-tight">{node.metrics.fanIn}</td>
                  <td className="num col-tight">{node.metrics.circuitCount}</td>
                  <td className="col-action">
                    {drillable && (
                      <button
                        type="button"
                        className="tool-btn tool-btn-xs"
                        title="Drill inside in Schematic view"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDrillAndShowGraph(node.id);
                        }}
                      >
                        <FolderInput size={12} />
                        <span>Drill</span>
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
