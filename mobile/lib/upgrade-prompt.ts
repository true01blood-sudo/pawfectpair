/**
 * Prompt de upgrade pentru module Basic/PetCare+ — plata se face DOAR pe web
 * (decizie produs), aplicația mobilă doar informează și trimite acolo.
 */
import { Alert, Linking } from 'react-native';

const PLANS_URL = 'https://pawfectpair.app/planuri';

export function promptUpgrade(moduleName?: string, tier: 'basic' | 'premium' = 'premium') {
  const planLabel = tier === 'premium' ? 'PetCare+' : 'Basic';
  Alert.alert(
    `Modul ${planLabel}`,
    moduleName
      ? `"${moduleName}" face parte din planul ${planLabel}. Vezi detalii pe site.`
      : `Acest modul face parte din planul ${planLabel}. Vezi detalii pe site.`,
    [
      { text: 'Mai târziu', style: 'cancel' },
      { text: 'Detalii', onPress: () => Linking.openURL(PLANS_URL).catch(() => {}) },
    ]
  );
}
