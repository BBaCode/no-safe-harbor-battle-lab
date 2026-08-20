export const CONTENT_KINDS = ["card", "player", "crew", "relic", "consumable", "enemy"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];
export type Target = "player" | "enemy";
export type Trigger = "battleStart" | "turnStart" | "cardPlayed" | "enemyDefeated" | "endTurn" | "battleWon";
export type StatusName = "strength" | "weak" | "vulnerable";
export type Statuses = Record<StatusName, number>;
export type Condition = { kind: "resourceAtLeast"; resource: string; amount: number } | { kind: "targetHpBelow"; percent: number } | { kind: "cardHasTag"; tag: string };
export type Effect =
  | { type: "damage"; amount: number; target?: Target; resourceMultiplier?: string; consumeResource?: boolean; tag?: string }
  | { type: "block"; amount: number; target?: Target }
  | { type: "draw"; amount: number }
  | { type: "energy"; amount: number }
  | { type: "heal"; amount: number; target?: Target }
  | { type: "loseHp"; amount: number; target?: Target }
  | { type: "applyStatus"; status: StatusName; amount: number; target: Target }
  | { type: "addStatusCard"; cardId: string; amount: number; destination?: "draw" | "discard" }
  | { type: "resource"; resource: string; amount: number; mode?: "add" | "set" }
  | { type: "conditional"; condition: Condition; then: Effect[]; else?: Effect[] };
export interface BaseDefinition { id: string; kind: ContentKind; name: string; description: string; tags?: string[]; }
export interface CardDefinition extends BaseDefinition { kind: "card"; cardType: "attack" | "skill" | "power" | "status"; cost: number; effects: Effect[]; exhaust?: boolean; unplayable?: boolean; onDraw?: Effect[]; }
export interface TriggerEffect { trigger: Trigger; effects: Effect[]; condition?: Condition; label?: string; }
export interface CrewDefinition extends BaseDefinition { kind: "crew"; triggers: TriggerEffect[]; modifiers?: { tag: string; damage?: number; block?: number }[]; }
export interface RelicDefinition extends BaseDefinition { kind: "relic"; triggers: TriggerEffect[]; }
export interface ConsumableDefinition extends BaseDefinition { kind: "consumable"; effects: Effect[]; requiresTarget?: boolean; }
export interface PlayerDefinition extends BaseDefinition { kind: "player"; maxHp: number; startingEnergy: number; handSize: number; startingDeck: Record<string, number>; startingResources: Record<string, number>; passiveEffects?: TriggerEffect[]; }
export type EnemyAction = { type: "attack"; amount: number; label?: string } | { type: "block"; amount: number; label?: string } | { type: "attackBlock"; attack: number; block: number; label?: string } | { type: "applyStatus"; status: StatusName; amount: number; label?: string } | { type: "addStatusCard"; cardId: string; amount: number; label?: string };
export interface EnemyPhase { thresholdPercent: number; actions: EnemyAction[]; label: string; }
export interface EnemyDefinition extends BaseDefinition { kind: "enemy"; maxHp: number; startingBlock?: number; startingStatuses?: Partial<Statuses>; actions: EnemyAction[]; phases?: EnemyPhase[]; }
export type Definition = CardDefinition | PlayerDefinition | CrewDefinition | RelicDefinition | ConsumableDefinition | EnemyDefinition;
export interface EncounterSnapshot {
  version: 1; name: string; description: string; tags: string[]; notes?: string; seed: string;
  rules: { blockExpires: "ownerTurnStart"; debuffsTick: "ownerTurnEnd" };
  startingHp: number; currentHp: number; energyOverride?: number; handSizeOverride?: number;
  player: PlayerDefinition; deck: CardDefinition[]; crew: CrewDefinition[]; relics: RelicDefinition[]; consumables: ConsumableDefinition[]; enemies: EnemyDefinition[];
  sourceIds: { player: string; deck: Record<string, number>; crew: string[]; relics: string[]; consumables: string[]; enemies: string[] };
}
export interface CardInstance { instanceId: string; definition: CardDefinition; }
export interface EnemyState { instanceId: string; definition: EnemyDefinition; hp: number; block: number; statuses: Statuses; actionIndex: number; activePhase?: string; }
export interface LogEntry { id: number; turn: number; phase: "system" | "player" | "enemy"; message: string; details?: Record<string, unknown>; }
export interface BattleState {
  version: 1; snapshot: EncounterSnapshot; seed: string; rngState: number; status: "active" | "victory" | "defeat"; turn: number;
  player: { hp: number; maxHp: number; block: number; energy: number; statuses: Statuses; resources: Record<string, number> };
  enemies: EnemyState[]; drawPile: CardInstance[]; hand: CardInstance[]; discardPile: CardInstance[]; exhaustPile: CardInstance[];
  consumables: ConsumableDefinition[]; log: LogEntry[]; nextId: number;
}
