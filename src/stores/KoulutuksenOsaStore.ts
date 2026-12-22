import { computed } from 'vue';
import { required, minValue } from '@vuelidate/validators';
import { translated } from '@shared/validators/required';
import { IEditoitava } from '@shared/components/EpEditointi/EditointiStore';
import { KoulutuksenOsaDtoKoulutusOsanKoulutustyyppiEnum } from '@shared/api/eperusteet';
import { Koulutustyyppi } from '@shared/tyypit';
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
    return this.fetchPerusteenOsat();
  }

  public async create(otsikko?, tekstikappaleIsa?) {
    const peruste = KoulutuksenOsaStore.config.perusteStore.peruste.value;
    const perusteenOsanTiedot = peruste?.koulutustyyppi === Koulutustyyppi.telmavalmentava
      ? { koulutusOsanKoulutustyyppi: KoulutuksenOsaDtoKoulutusOsanKoulutustyyppiEnum.TELMA.toLowerCase() }
      : undefined;
    return super.create(otsikko, tekstikappaleIsa, perusteenOsanTiedot);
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
