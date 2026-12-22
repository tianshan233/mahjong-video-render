import React from 'react';
import {
  C,
  Txt,
  Pill,
  Corner,
  Hud,
  FlatTile,
  ALL34,
  HAND14,
  ramp,
  win,
  spread,
  easeOut,
  cue,
  shotDur,
} from '../kit';

const X0 = 132;
const X1 = 1788;
const SLOT = (X1 - X0) / 37;
const TILE_Y = 292;
const AXIS_Y = 368;
const CELL_Y = 566;
const CELL_W = SLOT * 0.7;
const CELL_H = 48;

const slotOf = (i: number) =>
  i + (i >= 9 ? 1 : 0) + (i >= 18 ? 1 : 0) + (i >= 27 ? 1 : 0);

const xOf = (i: number) => X0 + (slotOf(i) + 0.5) * SLOT;

const toHexAlpha = (value: number) =>
  Math.max(0, Math.min(255, Math.round(value * 255)))
    .toString(16)
    .padStart(2, '0');

const groupCenter = (a: number, b: number) =>
  (xOf(a) + xOf(b)) / 2;

export const S05_codex: React.FC<{t: number; frame: number}> = ({t, frame}) => {
  const D = shotDur('S05');
  const voice = cue('S05', 0);
  const show = win(t, 0, D + 0.25, 0.35, 0.45);
  const rowIn = ramp(t, 0.08, 0.55);
  const cardIn = ramp(t, voice + 1.35, 0.5);
  const dropStart = voice + 2.05;
  const dropStep = 0.22;
  const dropDur = 0.52;
  const eastPulse = 0.94 + Math.sin(frame / 5) * 0.06;

  const hits = ALL34.map((code, targetIndex) =>
    HAND14.map((handCode, handIndex) => ({
      handCode,
      handIndex,
      targetIndex,
      match: handCode === code,
    })).filter((hit) => hit.match),
  );

  return (
    <>
      <Hud
        stage={1}
        step={0}
        clock={`${Math.max(0, t).toFixed(1)}s`}
        o={show}
      />

      <div
        style={{
          position: 'absolute',
          left: X0 - 18,
          top: AXIS_Y,
          width: X1 - X0 + 36,
          height: 2,
          background: C.line,
          opacity: rowIn * show,
        }}
      />

      {[
        ['万', 0, 8],
        ['筒', 9, 17],
        ['索', 18, 26],
        ['字', 27, 33],
      ].map(([label, a, b]) => (
        <Pill
          key={label as string}
          x={groupCenter(a as number, b as number)}
          y={188}
          color={C.ivory}
          size={18}
          o={ramp(t, 0.45, 0.4) * show}
        >
          {label}
        </Pill>
      ))}

      {ALL34.map((code, i) => (
        <FlatTile
          key={`axis-${code}`}
          code={code}
          x={xOf(i)}
          y={TILE_Y}
          w={31}
          o={rowIn * show}
          edge={C.line}
        />
      ))}

      {ALL34.map((code, i) => {
        const targetSlot = slotOf(i);
        const local = hits[i].reduce((best, hit) => {
          const handStart = dropStart + hit.handIndex * dropStep;
          const wave = spread(
            t,
            handStart + dropDur,
            Math.abs(targetSlot - slotOf(hit.targetIndex)),
            14,
            0.38,
          );
          return Math.max(best, wave);
        }, 0);

        const count = hits[i].length;
        const isEast = code === 'E';
        const intensity = isEast ? 2 * eastPulse : 1;
        const activeOpacity =
          local > 0
            ? Math.min(1, 0.34 + local * 0.48 * intensity)
            : 0.42;
        const fillAlpha =
          local > 0
            ? Math.min(0.72, 0.08 + local * 0.38 * intensity)
            : 0;
        const edge = local > 0 ? C.ivory : C.line;

        return (
          <div
            key={`cell-${code}`}
            style={{
              position: 'absolute',
              left: xOf(i) - CELL_W / 2,
              top: CELL_Y - CELL_H / 2,
              width: CELL_W,
              height: CELL_H,
              border: `1.5px solid ${edge}`,
              borderRadius: 4,
              opacity: activeOpacity * show,
              background:
                fillAlpha > 0
                  ? `${C.ivory}${toHexAlpha(fillAlpha)}`
                  : C.glass,
              boxShadow:
                isEast && local > 0
                  ? `0 0 ${12 + 12 * local}px ${C.ivory}`
                  : undefined,
            }}
          >
            {count > 0 && (
              <div
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  transform: 'translate(-50%,-50%)',
                  background: C.ivory,
                  opacity: local * (isEast ? 1 : 0.55) * show,
                }}
              />
            )}
          </div>
        );
      })}

      {HAND14.map((code, handIndex) => {
        const targetIndex = ALL34.indexOf(code);
        const start = dropStart + handIndex * dropStep;
        const p = easeOut((t - start) / dropDur);
        if (p <= 0) return null;

        const sameTileBefore = HAND14
          .slice(0, handIndex)
          .filter((item) => item === code).length;
        const offset =
          code === 'E' ? (sameTileBefore === 0 ? -7 : 7) : 0;
        const landingY = CELL_Y + (code === 'E' ? 0 : -1);
        const y = landingY * p + 158 * (1 - p);

        return (
          <FlatTile
            key={`hand-${handIndex}`}
            code={code}
            x={xOf(targetIndex) + offset}
            y={y}
            w={29}
            o={show * (0.84 + 0.16 * p)}
            edge={code === 'E' && p >= 1 ? C.ivory : C.line}
            glow={code === 'E' && p >= 1 ? 0.7 : 0}
          />
        );
      })}

      <Txt
        x={960}
        y={742}
        size={58}
        mono
        weight={600}
        color={C.ivory}
        o={cardIn * show}
      >
        34
      </Txt>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'translateY(-220px)',
          pointerEvents: 'none',
        }}
      >
        <Corner
          text="结构示意 · 34 类牌型"
          o={ramp(t, 1.0, 0.35) * show}
        />
      </div>
    </>
  );
};
