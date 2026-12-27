import React, { useMemo } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Layers,
  Search,
  X,
} from 'lucide-react';
import type { XRayDocument, XRayNode } from '../types/xray';
import { canDrillInto, getDepthColor } from '../engine/graphView';

interface ExplorerPaneProps {
  doc: XRayDocument;
  nodeMap: Map<string, XRayNode>;
  expandedIds: Set<string>;
  selectedNodeId: string | null;
  hoveredNodeId: string | null;
  circuitStepMap: Map<string, number>;
  activeCircuitNodeIds: Set<string>;
  isCriticalPathActive?: boolean;
  tetheredTreeIds: Set<string>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onToggleExpand: (id: string) => void;
  onSelectNode: (id: string) => void;
  onDrillNode: (id: string) => void;
  onHoverNode: (id: string | null) => void;
  onContextMenuNode?: (node: XRayNode, clientX: number, clientY: number) => void;
  onTreeScroll: () => void;
  scrollContainerRef: React.RefObject<HTMLDivElement>;
}

function renderKindMarker(node: XRayNode) {
  if (node.kind === 'package') {
    return (
      <span className="tree-icon package" aria-hidden="true">
        <Layers size={13} strokeWidth={1.85} />
      </span>
    );
  }
  if (node.kind === 'file') {
    return (
      <span
        className="tree-depth-dot"
        style={{ background: getDepthColor(node.metrics.depth) }}
        aria-hidden="true"
      />
    );
  }
  return (
    <span className="tree-icon section" aria-hidden="true">
      <FileText size={11.5} strokeWidth={1.8} />
    </span>
  );
}

export const ExplorerPane: React.FC<ExplorerPaneProps> = ({
  doc,
  nodeMap,
  expandedIds,
  selectedNodeId,
  hoveredNodeId,
  circuitStepMap,
  activeCircuitNodeIds,
  isCriticalPathActive = false,
  tetheredTreeIds,
  searchQuery,
  onSearchChange,
  onToggleExpand,
  onSelectNode,
  onDrillNode,
  onHoverNode,
  onContextMenuNode,
  onTreeScroll,
  scrollContainerRef,
}) => {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Compute which nodes match search (plus their ancestors so hierarchy stays intact)
  const matchingIds = useMemo(() => {
    if (!normalizedQuery) return null;
    const matched = new Set<string>();
    for (const n of doc.nodes) {
      if (
        n.name.toLowerCase().includes(normalizedQuery) ||
        n.qualifiedName.toLowerCase().includes(normalizedQuery) ||
        (n.filePath && n.filePath.toLowerCase().includes(normalizedQuery))
      ) {
        let curr: string | null = n.id;
        while (curr) {
          matched.add(curr);
          curr = nodeMap.get(curr)?.parentId ?? null;
        }
      }
    }
    return matched;
  }, [doc.nodes, nodeMap, normalizedQuery]);

  // Flatten visible tree rows deterministically
  const rows = useMemo(() => {
    const out: { node: XRayNode; depth: number; hasChildren: boolean; isExpanded: boolean }[] = [];
    const root = nodeMap.get(doc.rootId);
    if (!root) return out;

    const visit = (nodeId: string, depth: number) => {
      const node = nodeMap.get(nodeId);
      if (!node) return;
      if (matchingIds && !matchingIds.has(nodeId)) return;

      const children = node.childrenIds.filter(
        (cid) => nodeMap.has(cid) && (!matchingIds || matchingIds.has(cid)),
      );
      const hasChildren = children.length > 0;
      const isExpanded = Boolean(matchingIds) || expandedIds.has(nodeId);

      out.push({ node, depth, hasChildren, isExpanded });
      if (hasChildren && isExpanded) {
        for (const cid of children) {
          visit(cid, depth + 1);
        }
      }
    };

    for (const cid of root.childrenIds) {
      visit(cid, 0);
    }
    return out;
  }, [doc.rootId, nodeMap, expandedIds, matchingIds]);

  return (
    <aside className="explorer-pane" aria-label="Concept Sitemap Explorer">
      <div className="pane-header">
        <div className="pane-title-row">
          <span className="pane-eyebrow">Concept Sitemap</span>
          <span className="pane-stat">{doc.meta.stats.files} concepts</span>
        </div>
        <div className="search-box">
          <Search size={13} aria-hidden="true" />
          <input
            id="explorer-search"
            className="search-input"
            type="text"
            placeholder="Filter concepts or layers…"
            aria-label="Filter concepts or layers"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="search-clear"
              aria-label="Clear filter"
              onClick={() => onSearchChange('')}
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="explorer-scroll"
        onScroll={onTreeScroll}
        role="tree"
        aria-label="Concept hierarchy"
      >
        {rows.map(({ node, depth, hasChildren, isExpanded }) => {
          const isSelected = selectedNodeId === node.id;
          const isHovered = hoveredNodeId === node.id;
          const stepNum = circuitStepMap.get(node.id);
          const isCircuitMember = activeCircuitNodeIds.has(node.id) || stepNum !== undefined;
          const isTethered = tetheredTreeIds.has(node.id);

          return (
            <div
              key={node.id}
              data-xray-tree-id={node.id}
              data-kind={node.kind}
              role="treeitem"
              aria-selected={isSelected}
              aria-expanded={hasChildren ? isExpanded : undefined}
              className={[
                'tree-row',
                node.kind === 'package' ? 'is-layer' : '',
                isSelected ? 'selected' : '',
                isHovered && !isSelected ? 'hovered-sync' : '',
                isCircuitMember ? (isCriticalPathActive ? 'critical-member' : 'circuit-member') : '',
                isTethered ? 'tether-active' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={{ paddingLeft: `${8 + depth * 12}px` }}
              onClick={() => onSelectNode(node.id)}
              onDoubleClick={() => {
                if (canDrillInto(node, nodeMap)) {
                  onDrillNode(node.id);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onContextMenuNode?.(node, e.clientX, e.clientY);
              }}
              onMouseEnter={() => onHoverNode(node.id)}
              onMouseLeave={() => onHoverNode(null)}
            >
              {hasChildren ? (
                <button
                  type="button"
                  className="tree-chevron"
                  aria-label={isExpanded ? 'Collapse' : 'Expand'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleExpand(node.id);
                  }}
                >
                  {isExpanded ? <ChevronDown size={12.5} /> : <ChevronRight size={12.5} />}
                </button>
              ) : (
                <span className="tree-spacer" />
              )}

              {renderKindMarker(node)}
              <span className="tree-label" title={node.name}>
                {node.name}
              </span>

              {stepNum !== undefined && !isTethered ? (
                <span
                  className={`tree-badge ${isCriticalPathActive ? 'step-critical' : 'step'} ${isSelected ? 'is-selected' : ''}`}
                >
                  {stepNum}
                </span>
              ) : !isTethered && node.kind === 'package' ? (
                <span className="tree-badge metric">{node.childrenIds.length}</span>
              ) : !isTethered && node.isDominator ? (
                <span className="tree-badge dom">spine</span>
              ) : !isTethered && node.metrics.fanIn > 0 ? (
                <span className="tree-badge metric">{node.metrics.fanIn}</span>
              ) : null}
            </div>
          );
        })}

        {rows.length === 0 && (
          <div className="empty-state-box">
            <p>No concepts match &ldquo;{searchQuery}&rdquo;.</p>
            <button
              type="button"
              className="tool-btn tool-btn-xs"
              onClick={() => onSearchChange('')}
            >
              Clear filter
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
