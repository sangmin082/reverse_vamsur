import { Preferences } from '@capacitor/preferences';
import { META, META_ORDER, MONSTERS, MetaId, MonsterId, metaCost } from './config';
import { MetaLevels, NO_META } from './sim/world';

// 진행 상황 저장. Capacitor Preferences 를 쓴다(웹에서는 localStorage, iOS 에서는 UserDefaults).

export interface SaveData {
  v: 1;
  souls: number;
  meta: MetaLevels;
  unlocked: MonsterId[];
  /** 클리어한 가장 높은 스테이지 */
  maxStage: number;
  /** 로비에서 고른 스테이지 */
  stage: number;
  runs: number;
  noAds: boolean;
  sound: boolean;
  haptics: boolean;
}

const KEY = 'save_v1';

const fresh = (): SaveData => ({
  v: 1,
  souls: 0,
  meta: { ...NO_META },
  unlocked: ['bats', 'brute', 'mage'],
  maxStage: 0,
  stage: 1,
  runs: 0,
  noAds: false,
  sound: true,
  haptics: true,
});

export let save: SaveData = fresh();

export async function loadSave() {
  try {
    const { value } = await Preferences.get({ key: KEY });
    if (value) {
      const data = JSON.parse(value) as Partial<SaveData>;
      save = { ...fresh(), ...data, meta: { ...NO_META, ...(data.meta ?? {}) } };
    }
  } catch {
    // 저장 데이터를 읽지 못하면 새로 시작한다
  }
}

export function persist() {
  void Preferences.set({ key: KEY, value: JSON.stringify(save) }).catch(() => undefined);
}

export function buyMeta(id: MetaId): boolean {
  const level = save.meta[id];
  const cost = metaCost(id, level);
  if (level >= META[id].max || save.souls < cost) return false;
  save.souls -= cost;
  save.meta[id] = level + 1;
  persist();
  return true;
}

export function unlockMonster(id: MonsterId): boolean {
  const cost = MONSTERS[id].unlockCost ?? 0;
  if (save.unlocked.includes(id) || save.souls < cost) return false;
  save.souls -= cost;
  save.unlocked.push(id);
  persist();
  return true;
}

export const metaOrder = META_ORDER;
