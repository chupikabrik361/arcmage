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
import { Dread } from './dread';
import { Echo } from './echo';
import { Eclipse } from './eclipse';
import { Fireball } from './fireball';
import { FlameTrail } from './flame_trail';
import { FrostRing } from './frost_ring';
import { Gale } from './gale';
import { GustBlade } from './gust_blade';
import { Halo } from './halo';
import { IceShard } from './ice_shard';
import { IceWall } from './ice_wall';
import { Ignite } from './ignite';
import { Meteor } from './meteor';
import { Overload } from './overload';
import { Radiance } from './radiance';
import { RaiseDead } from './raise_dead';
import { Rewind } from './rewind';
import { RuneLink } from './rune_link';
import { RuneTurret } from './rune_turret';
import { ShadowBolt } from './shadow_bolt';
import { Shatter } from './shatter';
import { Smite } from './smite';
import type { Spell } from './Spell';
import { StasisVolley } from './stasis_volley';
import { StaticCharge } from './static_charge';
import { StormHerald } from './storm_herald';
import { SunRay } from './sun_ray';
import { TimeBubble } from './time_bubble';
import { TrapRune } from './trap_rune';
import { Vampirism } from './vampirism';
import { VoidRift } from './void_rift';
import { Whirlwind } from './whirlwind';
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
  gust_blade: GustBlade, whirlwind: Whirlwind, gale: Gale, storm_herald: StormHerald,
  sun_ray: SunRay, smite: Smite, halo: Halo, radiance: Radiance,
  shadow_bolt: ShadowBolt, void_rift: VoidRift, dread: Dread, eclipse: Eclipse,
  absolute_zero: AbsoluteZero,
};
