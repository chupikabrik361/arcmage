import type { SpellConfig } from '../../data/spells';
import type { GameScene } from '../../scenes/GameScene';
import { AbsoluteZero } from './absolute_zero';
import { BeaconRune } from './beacon_rune';
import { Blink } from './blink';
import { BloodLance } from './blood_lance';
import { BloodNova } from './blood_nova';
import { BloodShield } from './blood_shield';
import { Bloodlust } from './bloodlust';
import { BoneGolem } from './bone_golem';
import { ChainLightning } from './chain_lightning';
import { CorpseExplosion } from './corpse_explosion';
import { Echo } from './echo';
import { Fireball } from './fireball';
import { FlameTrail } from './flame_trail';
import { FrostRing } from './frost_ring';
import { IceShard } from './ice_shard';
import { IceWall } from './ice_wall';
import { Ignite } from './ignite';
import { Meteor } from './meteor';
import { Overload } from './overload';
import { RaiseDead } from './raise_dead';
import { Rewind } from './rewind';
import { RuneLink } from './rune_link';
import { RuneTurret } from './rune_turret';
import { Shatter } from './shatter';
import type { Spell } from './Spell';
import { StasisVolley } from './stasis_volley';
import { StaticCharge } from './static_charge';
import { TimeBubble } from './time_bubble';
import { TrapRune } from './trap_rune';
import { Vampirism } from './vampirism';
import { WitherAura } from './wither_aura';

type SpellCtor = new (w: GameScene, cfg: SpellConfig) => Spell;

/** id заклинания из конфига → класс с логикой. Новое заклинание: файл + строка здесь + запись в data/spells.ts. */
export const SPELL_CLASSES: Record<string, SpellCtor> = {
  fireball: Fireball, flame_trail: FlameTrail, ignite: Ignite, meteor: Meteor,
  ice_shard: IceShard, frost_ring: FrostRing, ice_wall: IceWall, shatter: Shatter,
  chain_lightning: ChainLightning, static_charge: StaticCharge, blink: Blink, overload: Overload,
  raise_dead: RaiseDead, bone_golem: BoneGolem, corpse_explosion: CorpseExplosion, wither_aura: WitherAura,
  blood_lance: BloodLance, blood_nova: BloodNova, vampirism: Vampirism, blood_shield: BloodShield, bloodlust: Bloodlust,
  stasis_volley: StasisVolley, time_bubble: TimeBubble, echo: Echo, rewind: Rewind,
  rune_turret: RuneTurret, trap_rune: TrapRune, beacon_rune: BeaconRune, rune_link: RuneLink,
  absolute_zero: AbsoluteZero,
};
