"use client";

import { useId, useState } from "react";
import { ArrowDown, ArrowUp, Clipboard, Plus, Save, Trash2, X } from "lucide-react";
import type {
  Condition,
  Definition,
  Effect,
  EnemyAction,
  EnemyPhase,
  StatusName,
  TriggerEffect,
} from "@/lib/types";

type Props = {
  value: Definition;
  previousId?: string;
  definitions: Definition[];
  onClose: () => void;
  onSaved: () => void | Promise<void>;
};

const EFFECT_TYPES: Effect["type"][] = ["damage", "block", "draw", "energy", "heal", "loseHp", "applyStatus", "addStatusCard", "resource", "conditional"];
const TRIGGERS: TriggerEffect["trigger"][] = ["battleStart", "turnStart", "cardPlayed", "enemyDefeated", "endTurn", "battleWon"];
const STATUSES: StatusName[] = ["strength", "weak", "vulnerable"];
const ACTION_TYPES: EnemyAction["type"][] = ["attack", "block", "attackBlock", "applyStatus", "addStatusCard"];

const slug = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const number = (value: string) => Number(value || 0);
const move = <T,>(items: T[], from: number, to: number) => {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

function newEffect(type: Effect["type"]): Effect {
  if (type === "damage") return { type, amount: 6 };
  if (type === "block") return { type, amount: 5 };
  if (type === "draw") return { type, amount: 1 };
  if (type === "energy") return { type, amount: 1 };
  if (type === "heal") return { type, amount: 5 };
  if (type === "loseHp") return { type, amount: 1 };
  if (type === "applyStatus") return { type, status: "weak", amount: 1, target: "enemy" };
  if (type === "addStatusCard") return { type, cardId: "", amount: 1, destination: "discard" };
  if (type === "resource") return { type, resource: "Cannon Charge", amount: 1, mode: "add" };
  return { type, condition: { kind: "resourceAtLeast", resource: "Cannon Charge", amount: 1 }, then: [], else: [] };
}

function newAction(type: EnemyAction["type"]): EnemyAction {
  if (type === "attack") return { type, amount: 5 };
  if (type === "block") return { type, amount: 5 };
  if (type === "attackBlock") return { type, attack: 5, block: 5 };
  if (type === "applyStatus") return { type, status: "weak", amount: 1 };
  return { type, cardId: "", amount: 1 };
}

function EditorSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return <section className="form-section"><header><div><h3>{title}</h3>{description && <p>{description}</p>}</div></header>{children}</section>;
}

function RowActions({ index, length, onMove, onRemove }: { index: number; length: number; onMove: (to: number) => void; onRemove: () => void }) {
  return <div className="row-actions"><button type="button" title="Move up" disabled={index === 0} onClick={() => onMove(index - 1)}><ArrowUp /></button><button type="button" title="Move down" disabled={index === length - 1} onClick={() => onMove(index + 1)}><ArrowDown /></button><button type="button" title="Remove" onClick={onRemove}><Trash2 /></button></div>;
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label className="check-field"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><span>{label}</span></label>;
}

function ConditionEditor({ value, onChange }: { value: Condition; onChange: (condition: Condition) => void }) {
  return <div className="nested-editor condition-editor"><label>Condition type<select value={value.kind} onChange={(event) => {
    const kind = event.target.value as Condition["kind"];
    onChange(kind === "resourceAtLeast" ? { kind, resource: "Cannon Charge", amount: 1 } : kind === "targetHpBelow" ? { kind, percent: 50 } : { kind, tag: "attack" });
  }}><option value="resourceAtLeast">Resource at least</option><option value="targetHpBelow">Target HP below</option><option value="cardHasTag">Card has tag</option></select></label>
    {value.kind === "resourceAtLeast" && <><label>Resource<input value={value.resource} onChange={(e) => onChange({ ...value, resource: e.target.value })} /></label><label>Amount<input type="number" value={value.amount} onChange={(e) => onChange({ ...value, amount: number(e.target.value) })} /></label></>}
    {value.kind === "targetHpBelow" && <label>HP threshold (%)<input type="number" min="0" max="100" value={value.percent} onChange={(e) => onChange({ ...value, percent: number(e.target.value) })} /></label>}
    {value.kind === "cardHasTag" && <label>Card tag<input value={value.tag} onChange={(e) => onChange({ ...value, tag: e.target.value })} /></label>}
  </div>;
}

function CardIdField({ value, cards, onChange }: { value: string; cards: Extract<Definition, { kind: "card" }>[]; onChange: (value: string) => void }) {
  const listId = useId();
  return <label>Status card ID<input list={listId} placeholder="Choose or enter a stable ID" value={value} onChange={(event) => onChange(slug(event.target.value))} /><datalist id={listId}>{cards.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}</datalist></label>;
}

function EffectEditor({ effect, index, length, cards, onChange, onMove, onRemove }: { effect: Effect; index: number; length: number; cards: Extract<Definition, { kind: "card" }>[]; onChange: (effect: Effect) => void; onMove: (to: number) => void; onRemove: () => void }) {
  const patch = (change: Record<string, unknown>) => onChange({ ...effect, ...change } as Effect);
  const target = "target" in effect ? effect.target : undefined;
  return <article className="array-item"><div className="array-item-head"><b>{index + 1}. {effect.type}</b><RowActions index={index} length={length} onMove={onMove} onRemove={onRemove} /></div><div className="mini-grid">
    <label>Effect type<select value={effect.type} onChange={(event) => onChange(newEffect(event.target.value as Effect["type"]))}>{EFFECT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
    {(["damage", "block", "heal", "loseHp"] as string[]).includes(effect.type) && <><label>Amount<input type="number" value={(effect as Extract<Effect, { amount: number }>).amount} onChange={(e) => patch({ amount: number(e.target.value) })} /></label><label>Target<select value={target ?? "default"} onChange={(e) => patch({ target: e.target.value === "default" ? undefined : e.target.value })}><option value="default">Default</option><option value="player">Player</option><option value="enemy">Enemy</option></select></label></>}
    {(["draw", "energy"] as string[]).includes(effect.type) && <label>Amount<input type="number" value={(effect as Extract<Effect, { amount: number }>).amount} onChange={(e) => patch({ amount: number(e.target.value) })} /></label>}
    {effect.type === "damage" && <><label>Resource multiplier<input placeholder="None" value={effect.resourceMultiplier ?? ""} onChange={(e) => patch({ resourceMultiplier: e.target.value || undefined })} /></label><Check label="Consume multiplied resource" checked={Boolean(effect.consumeResource)} onChange={(checked) => patch({ consumeResource: checked || undefined })} /><label>Effect tag<input placeholder="Optional" value={effect.tag ?? ""} onChange={(e) => patch({ tag: e.target.value || undefined })} /></label></>}
    {effect.type === "applyStatus" && <><label>Status<select value={effect.status} onChange={(e) => patch({ status: e.target.value })}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label><label>Amount<input type="number" value={effect.amount} onChange={(e) => patch({ amount: number(e.target.value) })} /></label><label>Target<select value={effect.target} onChange={(e) => patch({ target: e.target.value })}><option value="player">Player</option><option value="enemy">Enemy</option></select></label></>}
    {effect.type === "addStatusCard" && <><CardIdField value={effect.cardId} cards={cards} onChange={(cardId) => patch({ cardId })} /><label>Copies<input type="number" min="1" value={effect.amount} onChange={(e) => patch({ amount: number(e.target.value) })} /></label><label>Destination<select value={effect.destination ?? "discard"} onChange={(e) => patch({ destination: e.target.value })}><option value="draw">Draw pile</option><option value="discard">Discard pile</option></select></label></>}
    {effect.type === "resource" && <><label>Resource name<input value={effect.resource} onChange={(e) => patch({ resource: e.target.value })} /></label><label>Amount<input type="number" value={effect.amount} onChange={(e) => patch({ amount: number(e.target.value) })} /></label><label>Mode<select value={effect.mode ?? "add"} onChange={(e) => patch({ mode: e.target.value })}><option value="add">Add</option><option value="set">Set</option></select></label></>}
  </div>
    {effect.type === "conditional" && <div className="conditional-body"><ConditionEditor value={effect.condition} onChange={(condition) => onChange({ ...effect, condition })} /><EffectList title="If true" effects={effect.then} cards={cards} onChange={(then) => onChange({ ...effect, then })} /><EffectList title="Otherwise" effects={effect.else ?? []} cards={cards} onChange={(otherwise) => onChange({ ...effect, else: otherwise })} /></div>}
  </article>;
}

function EffectList({ title, effects, cards, onChange }: { title: string; effects: Effect[]; cards: Extract<Definition, { kind: "card" }>[]; onChange: (effects: Effect[]) => void }) {
  return <div className="list-editor"><div className="list-editor-title"><b>{title}</b><button type="button" onClick={() => onChange([...effects, newEffect("damage")])}><Plus /> Add effect</button></div>{effects.length === 0 && <p className="empty-inline">No effects.</p>}{effects.map((effect, index) => <EffectEditor key={index} effect={effect} index={index} length={effects.length} cards={cards} onChange={(next) => onChange(effects.map((item, itemIndex) => itemIndex === index ? next : item))} onMove={(to) => onChange(move(effects, index, to))} onRemove={() => onChange(effects.filter((_, itemIndex) => itemIndex !== index))} />)}</div>;
}

function TriggerList({ title, triggers, cards, onChange }: { title: string; triggers: TriggerEffect[]; cards: Extract<Definition, { kind: "card" }>[]; onChange: (triggers: TriggerEffect[]) => void }) {
  return <div className="list-editor"><div className="list-editor-title"><b>{title}</b><button type="button" onClick={() => onChange([...triggers, { trigger: "battleStart", label: "", effects: [] }])}><Plus /> Add trigger</button></div>{triggers.length === 0 && <p className="empty-inline">No triggers.</p>}{triggers.map((trigger, index) => <article className="array-item" key={index}><div className="array-item-head"><b>{index + 1}. {trigger.label || trigger.trigger}</b><RowActions index={index} length={triggers.length} onMove={(to) => onChange(move(triggers, index, to))} onRemove={() => onChange(triggers.filter((_, itemIndex) => itemIndex !== index))} /></div><div className="mini-grid"><label>Trigger<select value={trigger.trigger} onChange={(e) => onChange(triggers.map((item, itemIndex) => itemIndex === index ? { ...item, trigger: e.target.value as TriggerEffect["trigger"] } : item))}>{TRIGGERS.map((item) => <option key={item}>{item}</option>)}</select></label><label>Log label<input placeholder="Optional" value={trigger.label ?? ""} onChange={(e) => onChange(triggers.map((item, itemIndex) => itemIndex === index ? { ...item, label: e.target.value || undefined } : item))} /></label><Check label="Only when condition matches" checked={Boolean(trigger.condition)} onChange={(checked) => onChange(triggers.map((item, itemIndex) => itemIndex === index ? { ...item, condition: checked ? { kind: "resourceAtLeast", resource: "Cannon Charge", amount: 1 } : undefined } : item))} /></div>{trigger.condition && <ConditionEditor value={trigger.condition} onChange={(condition) => onChange(triggers.map((item, itemIndex) => itemIndex === index ? { ...item, condition } : item))} />}<EffectList title="Triggered effects" effects={trigger.effects} cards={cards} onChange={(effects) => onChange(triggers.map((item, itemIndex) => itemIndex === index ? { ...item, effects } : item))} /></article>)}</div>;
}

function NumberMapEditor({ title, value, choices, keyLabel, onChange }: { title: string; value: Record<string, number>; choices?: { id: string; name: string }[]; keyLabel: string; onChange: (value: Record<string, number>) => void }) {
  const entries = Object.entries(value);
  const addKey = choices?.find((choice) => !(choice.id in value))?.id ?? `new-${keyLabel.toLowerCase().replace(/\s/g, "-")}`;
  const rename = (oldKey: string, newKey: string, amount: number) => { const next = { ...value }; delete next[oldKey]; next[newKey] = amount; onChange(next); };
  return <div className="list-editor"><div className="list-editor-title"><b>{title}</b><button type="button" onClick={() => onChange({ ...value, [addKey]: 1 })}><Plus /> Add row</button></div>{entries.length === 0 && <p className="empty-inline">No entries.</p>}{entries.map(([key, amount]) => <div className="map-row" key={key}>{choices ? <label>{keyLabel}<select value={key} onChange={(e) => rename(key, e.target.value, amount)}>{!choices.some((choice) => choice.id === key) && <option value={key}>{key}</option>}{choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name} · {choice.id}</option>)}</select></label> : <label>{keyLabel}<input value={key} onChange={(e) => rename(key, e.target.value, amount)} /></label>}<label>Amount<input type="number" value={amount} onChange={(e) => onChange({ ...value, [key]: number(e.target.value) })} /></label><button type="button" title="Remove row" onClick={() => { const next = { ...value }; delete next[key]; onChange(next); }}><Trash2 /></button></div>)}</div>;
}

function EnemyActionList({ title, actions, cards, onChange }: { title: string; actions: EnemyAction[]; cards: Extract<Definition, { kind: "card" }>[]; onChange: (actions: EnemyAction[]) => void }) {
  return <div className="list-editor"><div className="list-editor-title"><b>{title}</b><button type="button" onClick={() => onChange([...actions, newAction("attack")])}><Plus /> Add action</button></div>{actions.length === 0 && <p className="empty-inline">At least one action is required.</p>}{actions.map((action, index) => { const patch = (change: Record<string, unknown>) => onChange(actions.map((item, itemIndex) => itemIndex === index ? { ...action, ...change } as EnemyAction : item)); return <article className="array-item" key={index}><div className="array-item-head"><b>{index + 1}. {action.label || action.type}</b><RowActions index={index} length={actions.length} onMove={(to) => onChange(move(actions, index, to))} onRemove={() => onChange(actions.filter((_, itemIndex) => itemIndex !== index))} /></div><div className="mini-grid"><label>Action type<select value={action.type} onChange={(e) => onChange(actions.map((item, itemIndex) => itemIndex === index ? newAction(e.target.value as EnemyAction["type"]) : item))}>{ACTION_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label><label>Intent label<input placeholder="Optional" value={action.label ?? ""} onChange={(e) => patch({ label: e.target.value || undefined })} /></label>{("amount" in action && action.type !== "addStatusCard") && <label>Amount<input type="number" value={action.amount} onChange={(e) => patch({ amount: number(e.target.value) })} /></label>}{action.type === "attackBlock" && <><label>Attack<input type="number" value={action.attack} onChange={(e) => patch({ attack: number(e.target.value) })} /></label><label>Block<input type="number" value={action.block} onChange={(e) => patch({ block: number(e.target.value) })} /></label></>}{action.type === "applyStatus" && <label>Status<select value={action.status} onChange={(e) => patch({ status: e.target.value })}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>}{action.type === "addStatusCard" && <><CardIdField value={action.cardId} cards={cards} onChange={(cardId) => patch({ cardId })} /><label>Copies<input type="number" min="1" value={action.amount} onChange={(e) => patch({ amount: number(e.target.value) })} /></label></>}</div></article>; })}</div>;
}

function ModifierList({ value, onChange }: { value: { tag: string; damage?: number; block?: number }[]; onChange: (value: { tag: string; damage?: number; block?: number }[]) => void }) {
  return <div className="list-editor"><div className="list-editor-title"><b>Card tag modifiers</b><button type="button" onClick={() => onChange([...value, { tag: "attack", damage: 0, block: 0 }])}><Plus /> Add modifier</button></div>{value.length === 0 && <p className="empty-inline">No modifiers.</p>}{value.map((modifier, index) => <div className="map-row modifier-row" key={index}><label>Card tag<input value={modifier.tag} onChange={(e) => onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, tag: e.target.value } : item))} /></label><label>Damage change<input type="number" value={modifier.damage ?? 0} onChange={(e) => onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, damage: number(e.target.value) } : item))} /></label><label>Block change<input type="number" value={modifier.block ?? 0} onChange={(e) => onChange(value.map((item, itemIndex) => itemIndex === index ? { ...item, block: number(e.target.value) } : item))} /></label><button type="button" title="Remove modifier" onClick={() => onChange(value.filter((_, itemIndex) => itemIndex !== index))}><Trash2 /></button></div>)}</div>;
}

function PhaseList({ phases, cards, onChange }: { phases: EnemyPhase[]; cards: Extract<Definition, { kind: "card" }>[]; onChange: (phases: EnemyPhase[]) => void }) {
  return <div className="list-editor"><div className="list-editor-title"><b>HP threshold phases</b><button type="button" onClick={() => onChange([...phases, { thresholdPercent: 50, label: "Phase 2", actions: [newAction("attack")] }])}><Plus /> Add phase</button></div>{phases.length === 0 && <p className="empty-inline">No phase changes.</p>}{phases.map((phase, index) => <article className="array-item" key={index}><div className="array-item-head"><b>{phase.label || `Phase ${index + 1}`}</b><RowActions index={index} length={phases.length} onMove={(to) => onChange(move(phases, index, to))} onRemove={() => onChange(phases.filter((_, itemIndex) => itemIndex !== index))} /></div><div className="mini-grid"><label>Phase label<input value={phase.label} onChange={(e) => onChange(phases.map((item, itemIndex) => itemIndex === index ? { ...item, label: e.target.value } : item))} /></label><label>Activate at HP (%)<input type="number" min="0" max="100" value={phase.thresholdPercent} onChange={(e) => onChange(phases.map((item, itemIndex) => itemIndex === index ? { ...item, thresholdPercent: number(e.target.value) } : item))} /></label></div><EnemyActionList title="Phase action loop" actions={phase.actions} cards={cards} onChange={(actions) => onChange(phases.map((item, itemIndex) => itemIndex === index ? { ...item, actions } : item))} /></article>)}</div>;
}

export function DefinitionEditor({ value, previousId, definitions, onClose, onSaved }: Props) {
  const [draft, setDraft] = useState<Definition>(structuredClone(value));
  const [error, setError] = useState("");
  const cards = definitions.filter((definition): definition is Extract<Definition, { kind: "card" }> => definition.kind === "card");
  const patch = (change: Record<string, unknown>) => setDraft((current) => ({ ...current, ...change }) as Definition);
  const save = async () => {
    setError("");
    try {
      const response = await fetch("/api/definitions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ definition: draft, previousId }) });
      const data = await response.json();
      if (!response.ok) {
        if (Array.isArray(data.error)) throw new Error(data.error.map((issue: { path?: (string | number)[]; message?: string }) => `${issue.path?.join(".") || "definition"}: ${issue.message || "Invalid value"}`).join("\n"));
        throw new Error(data.error || "Validation failed");
      }
      await onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Validation failed");
    }
  };

  return <div className="modal-backdrop"><section className="editor-modal full-form-modal"><header><div><span className="eyebrow">{previousId ? "Edit definition" : "Create definition"}</span><h2>{draft.name}</h2></div><button type="button" aria-label="Close editor" onClick={onClose}><X /></button></header><div className="editor-body full-form-body"><div className="friendly-fields">
    <EditorSection title="Identity" description="Fields shared by every content definition."><div className="form-grid"><label>Name<input value={draft.name} onChange={(e) => patch({ name: e.target.value })} /></label><label>Stable ID<input value={draft.id} onChange={(e) => patch({ id: slug(e.target.value) })} /></label><label className="wide">Description<textarea value={draft.description} onChange={(e) => patch({ description: e.target.value })} /></label><label className="wide">Tags<input placeholder="attack, cannon, defense" value={(draft.tags ?? []).join(", ")} onChange={(e) => patch({ tags: e.target.value.split(",").map((tag) => tag.trim()).filter(Boolean) })} /></label></div></EditorSection>

    {draft.kind === "card" && <><EditorSection title="Card rules"><div className="form-grid"><label>Card type<select value={draft.cardType} onChange={(e) => patch({ cardType: e.target.value })}><option value="attack">Attack</option><option value="skill">Skill</option><option value="power">Power</option><option value="status">Status</option></select></label><label>Energy cost<input type="number" min="0" value={draft.cost} onChange={(e) => patch({ cost: number(e.target.value) })} /></label><Check label="Exhaust after play" checked={Boolean(draft.exhaust)} onChange={(checked) => patch({ exhaust: checked || undefined })} /><Check label="Cannot be played" checked={Boolean(draft.unplayable)} onChange={(checked) => patch({ unplayable: checked || undefined })} /></div></EditorSection><EditorSection title="Play effects" description="Resolved from top to bottom."><EffectList title="Ordered effects" effects={draft.effects} cards={cards} onChange={(effects) => patch({ effects })} /></EditorSection><EditorSection title="On-draw effects" description="Resolved as soon as this card enters the hand."><EffectList title="Ordered on-draw effects" effects={draft.onDraw ?? []} cards={cards} onChange={(onDraw) => patch({ onDraw: onDraw.length ? onDraw : undefined })} /></EditorSection></>}

    {draft.kind === "player" && <><EditorSection title="Ship rules"><div className="form-grid"><label>Maximum HP<input type="number" min="1" value={draft.maxHp} onChange={(e) => patch({ maxHp: number(e.target.value) })} /></label><label>Starting energy<input type="number" min="0" value={draft.startingEnergy} onChange={(e) => patch({ startingEnergy: number(e.target.value) })} /></label><label>Hand size<input type="number" min="1" value={draft.handSize} onChange={(e) => patch({ handSize: number(e.target.value) })} /></label></div></EditorSection><EditorSection title="Starting loadout"><NumberMapEditor title="Starting deck" value={draft.startingDeck} choices={cards} keyLabel="Card" onChange={(startingDeck) => patch({ startingDeck })} /><NumberMapEditor title="Starting resources" value={draft.startingResources} keyLabel="Resource" onChange={(startingResources) => patch({ startingResources })} /></EditorSection><EditorSection title="Passive effects"><TriggerList title="Ship triggers" triggers={draft.passiveEffects ?? []} cards={cards} onChange={(passiveEffects) => patch({ passiveEffects: passiveEffects.length ? passiveEffects : undefined })} /></EditorSection></>}

    {draft.kind === "crew" && <><EditorSection title="Crew triggers"><TriggerList title="Triggered effects" triggers={draft.triggers} cards={cards} onChange={(triggers) => patch({ triggers })} /></EditorSection><EditorSection title="Card modifiers" description="Adjust damage or block when a played card has the matching tag."><ModifierList value={draft.modifiers ?? []} onChange={(modifiers) => patch({ modifiers: modifiers.length ? modifiers : undefined })} /></EditorSection></>}

    {draft.kind === "relic" && <EditorSection title="Relic triggers"><TriggerList title="Triggered effects" triggers={draft.triggers} cards={cards} onChange={(triggers) => patch({ triggers })} /></EditorSection>}

    {draft.kind === "consumable" && <><EditorSection title="Consumable rules"><Check label="Requires an enemy target" checked={Boolean(draft.requiresTarget)} onChange={(checked) => patch({ requiresTarget: checked || undefined })} /></EditorSection><EditorSection title="Use effects" description="Resolved from top to bottom, then the consumable is removed."><EffectList title="Ordered effects" effects={draft.effects} cards={cards} onChange={(effects) => patch({ effects })} /></EditorSection></>}

    {draft.kind === "enemy" && <><EditorSection title="Enemy rules"><div className="form-grid"><label>Maximum HP<input type="number" min="1" value={draft.maxHp} onChange={(e) => patch({ maxHp: number(e.target.value) })} /></label><label>Starting block<input type="number" min="0" value={draft.startingBlock ?? 0} onChange={(e) => patch({ startingBlock: number(e.target.value) || undefined })} /></label>{STATUSES.map((status) => <label key={status}>Starting {status}<input type="number" min="0" value={draft.startingStatuses?.[status] ?? 0} onChange={(e) => patch({ startingStatuses: { ...(draft.startingStatuses ?? {}), [status]: number(e.target.value) } })} /></label>)}</div></EditorSection><EditorSection title="Default intent loop" description="Actions repeat in this order and are visible before they resolve."><EnemyActionList title="Ordered actions" actions={draft.actions} cards={cards} onChange={(actions) => patch({ actions })} /></EditorSection><EditorSection title="Phase changes"><PhaseList phases={draft.phases ?? []} cards={cards} onChange={(phases) => patch({ phases: phases.length ? phases : undefined })} /></EditorSection></>}
  </div><aside className="json-editor"><div><b>Definition JSON</b><span>Live preview · read only</span></div><textarea aria-label="Read-only definition JSON" readOnly spellCheck={false} value={JSON.stringify(draft, null, 2)} /><button type="button" className="copy-json" onClick={() => navigator.clipboard.writeText(JSON.stringify(draft, null, 2))}><Clipboard /> Copy JSON</button></aside></div><footer>{error && <pre className="field-error validation-errors">{error}</pre>}<button className="button secondary" type="button" onClick={onClose}>Cancel</button><button className="button primary" type="button" onClick={save}><Save /> Validate & save</button></footer></section></div>;
}
