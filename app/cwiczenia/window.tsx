// The rose window: twelve petals, in each three panes from the middle outwards (3, 7 and 12 minutes),
// every one closed by an arch. Drawn from the path's data; a pane's colour says how far it is lit.
// For the eye and the mouse: beside it the page always has the same exercises as a list of buttons.

import { lightOf, type Choice, type Entry, type Light, type Path } from "@/lib/exercises/engine";

const HEART = 40;
const RIM = 174;
const LEAD = 6;

/** A point at an angle from the top, clockwise. */
const point = (radius: number, degrees: number) => {
  const r = ((degrees - 90) * Math.PI) / 180;
  return `${(radius * Math.cos(r)).toFixed(1)} ${(radius * Math.sin(r)).toFixed(1)}`;
};

/** One pane of a petal: which ring of how many, around which angle, how wide to each side. */
function pane(ring: number, rings: number, middle: number, half: number): string {
  const depth = 150 / rings;
  const inner = HEART + ring * depth;
  const last = ring === rings - 1;
  const outer = last ? RIM : inner + depth - LEAD;
  const [from, to] = [middle - half, middle + half];
  const round = (RIM * Math.sin((half * Math.PI) / 180) * 1.03).toFixed(1);
  const roof = last ? `A${round} ${round} 0 0 1 ${point(outer, to)}` : `Q${point(outer * 1.14, middle)} ${point(outer, to)}`;
  const floor = ring ? `Q${point(inner * 1.13, middle)} ${point(inner, from)}` : "";
  return `M${point(inner, from)}L${point(outer, from)}${roof}L${point(inner, to)}${floor}Z`;
}

/** The glass of a stage, lit so far. */
export const glass = (stage: string, light: Light) => {
  const [on, off] = [`var(--pane-${stage})`, `var(--pane-${stage}-off)`];
  return light === "lit" ? on : light === "dark" ? off : `color-mix(in oklab, ${on} 45%, ${off})`;
};

type Props = {
  path: Path;
  entries: Entry[];
  chosen: Choice | null;
  /** During a session: how much of the chosen pane has filled with light, 0 to 1. */
  filling?: number;
  onChoose?: (choice: Choice) => void;
};

export default function RoseWindow({ path, entries, chosen, filling, onChoose }: Props) {
  const turn = 360 / path.exercises.length;
  const half = turn / 2 - 1.2;
  const rings = path.levels.length;
  const reach = path.levels.findIndex((l) => l.id === chosen?.level);
  return (
    <svg className="ex-window" viewBox="-228 -228 456 456" aria-hidden="true" data-active={onChoose ? true : undefined}>
      <circle className="ground" r="224" />
      <circle className="rim" r="219" />
      {path.exercises.map((exercise, i) => {
        const lights = path.levels.map((l) => lightOf(path, entries, { exercise: exercise.id, level: l.id }));
        const here = exercise.id === chosen?.exercise;
        const [x, y] = point(203, (i + 0.5) * turn).split(" ");
        return (
          <g key={exercise.id}>
            <circle className="lamp" cx={x} cy={y} r="8" data-lit={lights.every((l) => l === "lit") || undefined} />
            {path.levels.map((level, ring) => (
              <path
                key={level.id}
                className="pane"
                data-chosen={(here && ring <= reach) || undefined}
                d={pane(ring, rings, i * turn, half)}
                style={{ fill: glass(exercise.stage, lights[ring]) }}
                onClick={onChoose && (() => onChoose({ exercise: exercise.id, level: level.id }))}
              >
                {onChoose && <title>{`${exercise.name}, ${level.minutes} min`}</title>}
              </path>
            ))}
            {here && filling !== undefined && (
              <path
                className="pane filling"
                data-chosen
                d={pane(reach, rings, i * turn, half)}
                style={{ fill: glass(exercise.stage, "lit"), fillOpacity: filling }}
              />
            )}
          </g>
        );
      })}
      {/* The drop of Teardrop (app/drop.tsx), in the middle. */}
      <g className="heart" transform="translate(-17.4 -24.7) scale(1.45)">
        <path d="M12 1.5C12 1.5 2.75 14.5 2.75 22.75a9.25 9.25 0 0 0 18.5 0C21.25 14.5 12 1.5 12 1.5Z" />
        <path className="light" d="M7.25 22.5a4.75 4.75 0 0 0 4.25 5" />
      </g>
    </svg>
  );
}
