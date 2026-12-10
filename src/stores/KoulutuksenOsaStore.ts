import { computed } from 'vue';
import { required, minValue } from '@vuelidate/validators';
import { translated } from '@shared/validators/required';
import { IEditoitava } from '@shared/components/EpEditointi/EditointiStore';
import { AbstractPerusteenOsaViiteStore } from '@/stores/AbstractPerusteenOsaViiteStore';

export class KoulutuksenOsaStore extends AbstractPerusteenOsaViiteStore implements IEditoitava {
  constructor(
    public perusteId: number,
    public koulutuksenosaId: number,
    public versionumero?: number,
  ) {
    super(perusteId, koulutuksenosaId, versionumero);
  }

  public async load() {
    const data = await this.fetchPerusteenOsat();
    if (!data) {
      return data;
    }

    return {
      ...data,
      tavoiteryhmat: (data.tavoiteryhmat || []).map(ryhma => ({
        ...ryhma,
        otsikko: ryhma.otsikko || {},
        tavoitteet: ryhma.tavoitteet || [],
      })),
    };
  }

  public readonly validator = computed(() => {
    const julkaisukielet = KoulutuksenOsaStore.config!.perusteStore.julkaisukielet.value;
    return {
      koulutusOsanKoulutustyyppi: { required },
      koulutusOsanTyyppi: { required },
      nimi: translated(julkaisukielet),
      laajuusMinimi: {
        'min-value': minValue(0),
        required,
      },
      laajuusMaksimi: {
        'min-value': minValue(0),
        required,
      },
    };
  });

  getOsanType() {
    return 'koulutuksenosa';
  }
}
