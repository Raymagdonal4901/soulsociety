const ENERGY_PLAYER_ID_KEY = 'soul-reaper-energy-player-id';

export function getOrCreateEnergyPlayerId() {
  try {
    const storedId = localStorage.getItem(ENERGY_PLAYER_ID_KEY);
    if (storedId) return storedId;
    const id = `energy_${crypto.randomUUID()}`;
    localStorage.setItem(ENERGY_PLAYER_ID_KEY, id);
    return id;
  } catch {
    return `energy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export async function postEnergyRequest(endpoint, payload) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error('เซิร์ฟเวอร์พลังงานส่งข้อมูลไม่ถูกต้อง');
  }

  if (!response.ok || !result?.ok) {
    const error = new Error(result?.error || 'ไม่สามารถดำเนินการพลังงานได้');
    error.energyState = result?.state || null;
    throw error;
  }
  return result;
}

export function getEnergyRarities(units) {
  return units.map((unit) => String(unit.rarity || 'C').toUpperCase());
}
