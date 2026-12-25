import { useEffect, useState } from 'react';
import AnimatedElement from '../ui/AnimatedElement';
import PointerLabel from '../ui/PointerLabel';
import DimOverlay from '../ui/DimOverlay';
import { STATE_COLORS, COMPARE_COLORS, VALUE_UPDATE_COLOR, POINTER_PALETTE, DURATIONS } from '../constants';
import { RendererProps } from './types';

const BOX_SIZE = 50;
const GAP = 8;
const CELL = BOX_SIZE + GAP;
const CONTAINER_HEIGHT = 140;
const ELEM_Y = 50;

interface LinearElement {
  id: string | number;
  value: any;
  index: number;
  color: string;
  textColor: string;
  opacity: number;
  pulse: boolean;
  flash: string | null;
  _fadingIn?: boolean;
}

interface LinearState {
  elements: LinearElement[];
  pointers: Record<string, number>;
  dimRegion: { activeStart: number; activeEnd: number } | null;
  annotations: Record<string, string>;
  elementGroups: Record<string, string>;
  _pendingRemove?: number;
}

function initState(config: any): LinearState {
  if (!config || !config.data) return { elements: [], pointers: {}, dimRegion: null, annotations: {}, elementGroups: {} };
  const elements: LinearElement[] = config.data.map((val: any, i: number) => {
    const isObj = val !== null && typeof val === 'object' && !Array.isArray(val);
    return {
      id: isObj && val.id != null ? val.id : i,
      value: isObj && val.value != null ? val.value : val,
      index: i,
      color: STATE_COLORS.default.bg, textColor: STATE_COLORS.default.text,
      opacity: 1, pulse: false, flash: null,
    };
  });
  return { elements, pointers: {}, dimRegion: null, annotations: {}, elementGroups: {} };
}

// Match element by current position index — tracer API always passes current array positions
function elMatch(el: LinearElement, target: any): boolean {
  // eslint-disable-next-line eqeqeq
  return el.index == target;
}

function applyStepToState(state: LinearState, step: any, instant: boolean, isTopLevel = true): LinearState {
  if (!step) return state;
  if (isTopLevel) state = { ...state, annotations: {} };
  let { elements, pointers, annotations, elementGroups } = state;

  switch (step.type) {
    case 'swap': {
      const [i, j] = step.targets;
      const elems = elements.map((el) => ({ ...el, pulse: false, flash: null }));
      const ii = elems.findIndex((e) => elMatch(e, i)); const ij = elems.findIndex((e) => elMatch(e, j));
      if (ii === -1 || ij === -1) return state;
      const ne = [...elems];
      const tmpIdx = ne[ii].index;
      ne[ii] = { ...ne[ii], index: ne[ij].index }; ne[ij] = { ...ne[ij], index: tmpIdx };
      return { ...state, elements: ne };
    }
    case 'batch-shift': {
      const [start, end] = step.range; const dir = step.direction === 'right' ? 1 : -1;
      return { ...state, elements: elements.map((el) => el.index >= start && el.index <= end
        ? { ...el, index: el.index + dir, pulse: false, flash: null } : { ...el, pulse: false, flash: null }) };
    }
    case 'fade-in': {
      const ne = elements.map((el) => ({ ...el, index: el.index >= step.target ? el.index + 1 : el.index, pulse: false, flash: null }));
      ne.push({ id: `fi-${Date.now()}-${Math.random()}`, value: step.value ?? step.target, index: step.target,
        color: STATE_COLORS.default.bg, textColor: STATE_COLORS.default.text, opacity: instant ? 1 : 0,
        pulse: false, flash: null, _fadingIn: !instant });
      return { ...state, elements: ne };
    }
    case 'fade-out': {
      const targetEl = elements.find((el) => elMatch(el, step.target));
      const removeIdx = targetEl ? targetEl.index : Number(step.target);
      const ne = elements.map((el) => el.index === removeIdx ? { ...el, opacity: 0, pulse: false, flash: null } : { ...el, pulse: false, flash: null });
      return { ...state, elements: ne, _pendingRemove: removeIdx };
    }
    case 'visit': {
      const sc = (STATE_COLORS as any)[step.state] || STATE_COLORS.default;
      return { ...state, elements: elements.map((el) => elMatch(el, step.target)
        ? { ...el, color: sc.bg, textColor: sc.text, pulse: !instant, flash: null } : { ...el, pulse: false, flash: null }) };
    }
    case 'pointer': {
      const { label, to } = step;
      if (to === null || to === undefined) { const np = { ...pointers }; delete np[label]; return { ...state, pointers: np }; }
      // Store the positional index for pointer placement
      const targetEl = elements.find((el) => elMatch(el, to));
      const posIdx = targetEl ? targetEl.index : Number(to);
      return { ...state, pointers: { ...pointers, [label]: posIdx } };
    }
    case 'compare': {
      const [a, b] = step.targets;
      let fc = COMPARE_COLORS.neutral;
      if (step.result === 'pass') fc = COMPARE_COLORS.pass;
      else if (step.result === 'fail') fc = COMPARE_COLORS.fail;
      return { ...state, elements: elements.map((el) => elMatch(el, a) || elMatch(el, b)
        ? { ...el, flash: instant ? null : fc, pulse: false } : { ...el, pulse: false, flash: null }) };
    }
    case 'search-narrow': return { ...state, dimRegion: { activeStart: step.active[0], activeEnd: step.active[1] } };
    case 'value-update': {
      return { ...state, elements: elements.map((el) => elMatch(el, step.target)
        ? { ...el, value: step.value, flash: instant ? null : VALUE_UPDATE_COLOR, pulse: false } : { ...el, pulse: false, flash: null }) };
    }
    case 'batch': {
      return (step.steps as any[]).reduce(
        (s: LinearState, sub: any) => applyStepToState(s, sub, instant, false),
        state
      );
    }
    case 'annotate': {
      const na = { ...annotations };
      if (step.text === null) delete na[String(step.target)]; else na[String(step.target)] = step.text;
      return { ...state, annotations: na };
    }
    case 'group': {
      if (!step.targets) return { ...state, elementGroups: {} };
      const ng = { ...elementGroups };
      step.targets.forEach((t: any) => { if (step.color === null) delete ng[String(t)]; else ng[String(t)] = step.color; });
      return { ...state, elementGroups: ng };
    }
    default: return state;
  }
}

export default function LinearRenderer({ config, steps, currentIndex, isSeek }: RendererProps) {
  const [state, setState] = useState(() => initState(config));
  useEffect(() => { setState(initState(config)); }, [config]);

  useEffect(() => {
    if (currentIndex < 0 || !steps) { setState(initState(config)); return; }
    if (isSeek) {
      let s = initState(config);
      for (let i = 0; i <= currentIndex; i++) {
        s = applyStepToState(s, steps[i], true);
        if (s._pendingRemove !== undefined) {
          const t = s._pendingRemove;
          s = { ...s, elements: s.elements.filter((el: any) => el.index !== t).map((el: any) => ({ ...el, index: el.index > t ? el.index - 1 : el.index })), _pendingRemove: undefined };
        }
        s = { ...s, elements: s.elements.map((el: any) => el._fadingIn ? { ...el, opacity: 1, _fadingIn: false } : el) };
      }
      setState(s);
    } else {
      setState(prev => {
        let cleaned = prev;
        if (prev._pendingRemove !== undefined) {
          const t = prev._pendingRemove;
          cleaned = { ...prev, elements: prev.elements.filter((el: any) => el.index !== t).map((el: any) => ({ ...el, index: el.index > t ? el.index - 1 : el.index })), _pendingRemove: undefined };
        }
        return applyStepToState(cleaned, steps[currentIndex], false);
      });
      if (steps[currentIndex]?.type === 'fade-in') {
        setTimeout(() => setState(prev => ({ ...prev, elements: prev.elements.map((el: any) => el._fadingIn ? { ...el, opacity: 1, _fadingIn: false } : el) })), 50);
      }
      if (steps[currentIndex]?.type === 'fade-out') {
        setTimeout(() => setState(prev => {
          if (prev._pendingRemove === undefined) return prev;
          const t = prev._pendingRemove;
          return { ...prev, elements: prev.elements.filter((el: any) => el.index !== t).map((el: any) => ({ ...el, index: el.index > t ? el.index - 1 : el.index })), _pendingRemove: undefined };
        }), DURATIONS.fade + 100);
      }
    }
  }, [currentIndex, isSeek, config, steps]);

  const { elements, pointers, dimRegion, annotations, elementGroups } = state;
  const maxIndex = elements.reduce((m, el) => Math.max(m, el.index), elements.length - 1);
  const totalWidth = (maxIndex + 1) * CELL + GAP;
  const pointerLabels = Object.entries(pointers);
  const pointerColorMap: Record<string, string> = {};
  pointerLabels.forEach(([label], i) => { pointerColorMap[label] = POINTER_PALETTE[i % POINTER_PALETTE.length]; });
  const pointersByTarget: Record<number, string[]> = {};
  pointerLabels.forEach(([label, ti]) => { if (!pointersByTarget[ti as number]) pointersByTarget[ti as number] = []; pointersByTarget[ti as number].push(label); });

  return (
    <div style={{ position: 'relative', width: totalWidth, height: CONTAINER_HEIGHT, minWidth: '100%' }}>
      {dimRegion && <DimOverlay totalWidth={totalWidth} totalHeight={CONTAINER_HEIGHT}
        activeStart={dimRegion.activeStart} activeEnd={dimRegion.activeEnd}
        elementWidth={BOX_SIZE} gap={GAP} />}
      {elements.map((el) => (
        <AnimatedElement key={el.id} x={el.index * CELL} y={ELEM_Y}
          value={el.value} color={el.color} textColor={el.textColor}
          opacity={el.opacity} pulse={el.pulse} flash={el.flash}
          size={BOX_SIZE} instant={isSeek}
          groupColor={elementGroups[String(el.index)] ?? null}
        />
      ))}
      {elements.map((el) => (
        <div key={`lbl-${el.id}`} style={{ position: 'absolute', left: el.index * CELL,
          top: ELEM_Y + BOX_SIZE + 4, width: BOX_SIZE, textAlign: 'center',
          fontSize: 10, color: 'hsl(var(--muted-foreground))', fontFamily: "'JetBrains Mono', monospace",
          transition: isSeek ? 'none' : `left ${DURATIONS.move}ms ease-out` }}>
          {config?.labels?.[el.index] ?? el.index}
        </div>
      ))}
      {pointerLabels.map(([label, targetIdx]) => {
        const stack = pointersByTarget[targetIdx as number] || []; const stackOffset = stack.indexOf(label);
        return <PointerLabel key={label} label={label} x={(targetIdx as number) * CELL + BOX_SIZE / 2} y={ELEM_Y}
          color={pointerColorMap[label]} position='above' stackOffset={stackOffset} instant={isSeek} />;
      })}
      {Object.entries(annotations).map(([annIdx, text]) => {
        const i = Number(annIdx);
        return <PointerLabel key={`ann-${annIdx}`} label={text}
          x={i * CELL + BOX_SIZE / 2} y={ELEM_Y + BOX_SIZE}
          color='#374151' position='below' instant={isSeek} />;
      })}
    </div>
  );
}
