<template>
  <div class="mt-2 ml-3">
    <ep-tekstikappale-lisays
      v-oikeustarkastelu="{ oikeus: 'muokkaus' }"
      :tallenna="tallennaUusiTekstikappale"
      :tekstikappaleet="perusteenOsat"
      :paatasovalinta="true"
      :osaamisalat="osaamisalat"
    >
      <template #default="{tekstikappale}">
        <span
          v-if="tekstikappale.meta?.numerointi"
          class="text-muted mr-1"
        >
          {{ tekstikappale.meta?.numerointi }}
        </span>
        {{ $kaanna(tekstikappale.label) }}
      </template>
    </ep-tekstikappale-lisays>

    <template v-if="lisasisaltoLisays.length > 0">
      <div
        v-for="(lisasisalto, index) in lisasisaltoLisays"
        :key="'lisasisalto'+index"
        class="mt-1"
      >
        <EpDropdown
          v-if="lisasisalto.groupedSisalto && lisasisalto.groupedSisalto.length > 0"
          class="lisasisalto-dropdown"
          no-caret
          variant="link"
        >
          <template #button-content>
            <span class="navi-button inline-flex items-center">
              <EpMaterialIcon
                class="mr-1"
                size="20px"
              >
                add
              </EpMaterialIcon>
              <span>
                {{ $t(lisasisalto.groupedLinkkiteksti) }}
              </span>
            </span>
          </template>

          <div
            v-for="(groupedLisasisalto, index) in lisasisalto.groupedSisalto"
            :key="'groupedLisasisalto'+index"
          >
            <hr
              v-if="index > 0"
              class="mt-2 mb-2"
            >

            <ep-tekstikappale-lisays
              v-oikeustarkastelu="{ oikeus: 'muokkaus' }"
              :tallenna="groupedLisasisalto.save"
              :tekstikappaleet="perusteenOsat"
              :paatasovalinta="true"
              :otsikko-required="false"
              :modal-id="'groupedLisasisaltoLisays'+index"
              class="mx-2"
            >
              <template #lisays-btn-icon>
                <span />
              </template>
              <template #lisays-btn-text>
                {{ $t(groupedLisasisalto.label['uusi']) }}
              </template>
              <template #modal-title>
                {{ $t(groupedLisasisalto.label['uusi']) }}
              </template>
              <template #footer-lisays-btn-text>
                {{ $t(groupedLisasisalto.label['lisaa']) }}
              </template>
              <template #header>
                {{ $t(groupedLisasisalto.label['sijainti']) }}
              </template>
              <template #default="{tekstikappale}">
                <span
                  v-if="tekstikappale.meta?.numerointi"
                  class="text-muted mr-1"
                >
                  {{ tekstikappale.meta?.numerointi }}
                </span>
                {{ $kaanna(tekstikappale.label) }}
              </template>
            </ep-tekstikappale-lisays>
          </div>
        </EpDropdown>

        <ep-button
          v-else-if="lisasisalto.call"
          v-oikeustarkastelu="{ oikeus: 'muokkaus' }"
          link
          class="navi-button"
          :show-spinner="loading"
          no-padding
          icon="add"
          size="sm"
          @click="makeCall(lisasisalto.call)"
        >
          {{ $t(lisasisalto.label['uusi']) }}
        </ep-button>

        <ep-tekstikappale-lisays
          v-else
          v-oikeustarkastelu="{ oikeus: 'muokkaus' }"
          :tallenna="lisasisalto.save"
          :tekstikappaleet="perusteenOsat"
          :paatasovalinta="true"
          :otsikko-required="false"
          :modal-id="'lisasisaltoLisays'+index"
        >
          <template #lisays-btn-text>
            {{ $t(lisasisalto.label['uusi']) }}
          </template>
          <template #modal-title>
            {{ $t(lisasisalto.label['uusi']) }}
          </template>
          <template #footer-lisays-btn-text>
            {{ $t(lisasisalto.label['lisaa']) }}
          </template>
          <template #header>
            {{ $t(lisasisalto.label['sijainti']) }}
          </template>
          <template #default="{tekstikappale}">
            <span
              v-if="tekstikappale.meta?.numerointi"
              class="text-muted mr-1"
            >
              {{ tekstikappale.meta?.numerointi }}
            </span>
            {{ $kaanna(tekstikappale.label) }}
          </template>
        </ep-tekstikappale-lisays>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import * as _ from 'lodash';
import EpTekstikappaleLisays from '@shared/components/EpTekstikappaleLisays/EpTekstikappaleLisays.vue';
import { Koulutustyyppi, KoulutustyyppiToteutus } from '@shared/tyypit';
import { isTpo2026 } from '@shared/utils/perusteet';
import { PerusteStore } from '@/stores/PerusteStore';
import { TekstikappaleStore } from '@/stores/TekstikappaleStore';
import { OpintokokonaisuusStore } from '@/stores/OpintokokonaisuusStore';
import { KoulutuksenOsaStore } from '@/stores/KoulutuksenOsaStore';
import { LaajaalainenOsaaminenStore } from '@/stores/LaajaalainenOsaaminenStore';
import { TavoitesisaltoalueStore } from '@/stores/TavoitesisaltoalueStore';
import { KotoKielitaitotasoStore } from '@/stores/Koto/KotoKielitaitotasoStore';
import { KotoOpintoStore } from '@/stores/Koto/KotoOpintoStore';
import EpButton from '@shared/components/EpButton/EpButton.vue';
import { EpTreeNavibarStore } from '@shared/components/EpTreeNavibar/EpTreeNavibarStore';
import { NavigationNodeDtoTypeEnum, PerusteDtoTyyppiEnum } from '@shared/api/eperusteet';
import { chapterStringSort } from '@shared/utils/NavigationBuilder';
import { KotoLaajaalainenOsaaminenStore } from '@/stores/Koto/KotoLaajaalainenOsaaminenStore';
import { OsaamiskokonaisuusStore } from '@/stores/OsaamiskokonaisuusStore';
import { TaiteenalaStore } from '@/stores/TaiteenalaStore';
import { TaiteenalaVaiheStore } from '@/stores/TaiteenalaVaiheStore';
import { PerusopetusOppiaineStore } from '@/stores/PerusopetusOppiaineStore';
import EpMaterialIcon from '@shared/components/EpMaterialIcon/EpMaterialIcon.vue';
import { EpDropdown } from '@shared/components/EpDropdown';
import { KielikaantajanTaitoStore } from '@/stores/KielikaantajanTaitoStore';
import { KaantajaTaitotasoasteikkoStore } from '@/stores/KaantajaTaitotasoasteikkoStore';
import { KaantajaKielitaitoStore } from '@/stores/KaantajaKielitaitoStore';
import { KaantajaTaitotasokuvausStore } from '@/stores/KaantajaTaitotasokuvausStore';
import { KaantajaAihealueStore } from '@/stores/KaantajaAihealueStore';
import { KaantajaTodistusmalliStore } from '@/stores/KaantajaTodistusmalliStore';

const props = defineProps<{
  perusteStore: PerusteStore;
  naviStore: EpTreeNavibarStore;
}>();

const router = useRouter();
const route = useRoute();

const loading = ref(false);

const projekti = computed(() => {
  return props.perusteStore.projekti.value;
});

const peruste = computed(() => {
  return props.perusteStore.peruste.value;
});

const tekstikappaleet = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.Viite);
});

const opintokokonaisuudet = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.Opintokokonaisuus);
});

const koulutuksenosat = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.Koulutuksenosa);
});

const laajaalaisetosaamiset = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.Laajaalainenosaaminen);
});

const tavoitesisaltoalueet = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.Tavoitesisaltoalue);
});

const kotoKielitaitotasot = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.KotoKielitaitotaso);
});

const kotoOpinnot = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.KotoOpinto);
});

const taiteenalat = computed(() => {
  return _.filter(props.naviStore!.connected, node => node.type === NavigationNodeDtoTypeEnum.Taiteenala);
});

const perusteenOsat = computed(() => {
  return _.sortBy([
    ...tekstikappaleet.value,
    ...taiteenalat.value,
    ...opintokokonaisuudet.value,
    ...koulutuksenosat.value,
    ...laajaalaisetosaamiset.value,
    ...tavoitesisaltoalueet.value,
    ...kotoKielitaitotasot.value,
    ...kotoOpinnot.value,
  ], osa => chapterStringSort(osa.meta?.numerointi ?? osa.chapter ?? ''));
});

const tekstikappaleRoute = computed(() => {
  if (peruste.value && (peruste.value.tyyppi as any) === 'opas') {
    return 'oppaanTekstikappale';
  }

  return 'tekstikappale';
});

const oppiaineId = computed(() => {
  return route.params?.oppiaineId;
});

const taiteenalaId = computed(() => {
  return route.name === 'taiteenala' || route.name === 'taiteenalavaihe' ? route.params?.taiteenalaId : undefined;
});

const currentLukioOppimaara = computed(() => {
  if (oppiaineId.value) {
    return _.get(_.find(props.naviStore.connected.value, node => node.id === _.toNumber(oppiaineId.value)), 'depth') === 3;
  }

  return undefined;
});

const lukioSisaltoLisays = computed(() => {
  return [
    ...(oppiaineId.value && !currentLukioOppimaara.value ? [
      {
        call: () => uusiLukioOppiaine(oppiaineId.value),
        label: {
          'uusi': 'uusi-oppimaara',
        },
      },
    ] : []),
    ...(oppiaineId.value ? [
      {
        call: () => uusiLukioModuuli(oppiaineId.value),
        label: {
          'uusi': 'uusi-moduuli',
        },
      },
    ] : []),
    {
      call: uusiLukioOppiaine,
      label: {
        'uusi': 'uusi-oppiaine',
      },
    },
  ];
});

const koulutustyypinLisasisaltoLisays = computed(() => {
  return {
    [Koulutustyyppi.aikuistenperusopetus]: [
      {
        groupedSisalto: [],
        call: uusiVaihe,
        label: {
          'uusi': 'uusi-vaihe',
        },
      },
    ],
    [Koulutustyyppi.tpo]: [
      ...(taiteenalaId.value && isTpo2026(peruste.value) ? [
        {
          groupedSisalto: [],
          call: () => uusiTaiteenalaVaihe(_.toNumber(taiteenalaId.value)),
          label: {
            'uusi': 'lisaa-vaihe',
          },
        },
      ] : []),
      {
        groupedSisalto: [],
        call: uusiTaiteenala,
        label: {
          'uusi': 'uusi-taiteenala',
        },
      },
    ],
    [Koulutustyyppi.perusopetus]: [
      {
        groupedSisalto: [],
        call: uusiPerusopetusoppiaine,
        label: {
          'uusi': route.params?.oppiaineId ? 'uusi-oppimaara' : 'uusi-oppiaine',
        },
      },
    ],
    [Koulutustyyppi.lukiokoulutus]: [
      ...lukioSisaltoLisays.value,
    ],
    [Koulutustyyppi.aikuistenlukiokoulutus]: [
      ...lukioSisaltoLisays.value,
    ],
    [Koulutustyyppi.vapaasivistystyo]: [
      {
        groupedSisalto: [],
        save: tallennaUusiOpintokokonaisuus,
        label: {
          'uusi': 'uusi-opintokokonaisuus',
          'lisaa': 'lisaa-opintokokonaisuus',
          'sijainti': 'opintokokonaisuuden-sijainti',
        },
      }],
    [Koulutustyyppi.vapaasivistystyolukutaito]: [
      {
        groupedSisalto: [],
        save: tallennaUusiTavoitesisaltoalue,
        label: {
          'uusi': 'tavoitteet-ja-sisaltoalueet',
          'lisaa': 'lisaa-tavoite-ja-sisaltoalue',
          'sijainti': 'tavoite-ja-sisaltoalue-sijainti',
        },
      }],
    [Koulutustyyppi.lukutaitokoulutus]: [
      {
        groupedSisalto: [],
        save: tallennaUusiTavoitesisaltoalue,
        label: {
          'uusi': 'tavoitteet-ja-sisaltoalueet',
          'lisaa': 'lisaa-tavoite-ja-sisaltoalue',
          'sijainti': 'tavoite-ja-sisaltoalue-sijainti',
        },
      }],
    [Koulutustyyppi.maahanmuuttajienkotoutumiskoulutus]: [
      {
        groupedLinkkiteksti: 'tavoitteet-ja-keskeiset-sisallot',
        groupedSisalto: [
          {
            save: tallennaKotoKielitaito,
            label: {
              'uusi': 'kielitaitotasot',
              'lisaa': 'lisaa-kielitaitotaso',
              'sijainti': 'kielitaitotasot-sijainti',
            },
          },
          {
            save: tallennaKotoOpinto,
            label: {
              'uusi': 'tyoelama-ja-yhteiskuntataitojen-opinnot',
              'lisaa': 'lisaa-tyoelama-ja-yhteiskuntataitojen-opinto',
              'sijainti': 'tyoelama-ja-yhteiskuntataitojen-opinnot-sijainti',
            },
          },
        ],
      },
      {
        groupedSisalto: [],
        save: tallennaUusiKotoLaajaAlainenOsaaminen,
        label: {
          'uusi': 'uusi-laaja-alainen-osaaminen',
          'lisaa': 'lisaa-laaja-alainen-osaaminen-perusteen-osa',
          'sijainti': 'laaja-alaisen-osaamisen-sijainti',
        },
      },
    ],
    [Koulutustyyppi.tutkintoonvalmentava]: [
      {
        groupedSisalto: [],
        save: tallennaUusiKoulutuksenOsa,
        label: {
          'uusi': 'uusi-koulutuksenosa',
          'lisaa': 'lisaa-koulutuksenosa',
          'sijainti': 'koulutuksen-osan-sijainti',
        },
      },
      {
        groupedSisalto: [],
        save: tallennaUusiLaajaAlainenOsaaminen,
        label: {
          'uusi': 'uusi-laaja-alainen-osaaminen',
          'lisaa': 'lisaa-laaja-alainen-osaaminen-perusteen-osa',
          'sijainti': 'laaja-alaisen-osaamisen-sijainti',
        },
      },
    ],
    [Koulutustyyppi.telmavalmentava]: [
      {
        groupedSisalto: [],
        save: tallennaUusiKoulutuksenOsa,
        label: {
          'uusi': 'uusi-koulutuksenosa',
          'lisaa': 'lisaa-koulutuksenosa',
          'sijainti': 'koulutuksen-osan-sijainti',
        },
      },
      {
        groupedSisalto: [],
        save: tallennaUusiLaajaAlainenOsaaminen,
        label: {
          'uusi': 'uusi-laaja-alainen-osaaminen',
          'lisaa': 'lisaa-laaja-alainen-osaaminen-perusteen-osa',
          'sijainti': 'laaja-alaisen-osaamisen-sijainti',
        },
      },
    ],
  };
});

const perusteTyyppiSisaltoLisays = computed(() => {
  return {
    [_.toLower(PerusteDtoTyyppiEnum.DIGITAALINENOSAAMINEN)]: [
      {
        groupedSisalto: [],
        save: tallennaUusiOsaamiskokonaisuus,
        label: {
          'uusi': 'uusi-osaamiskokonaisuus',
          'lisaa': 'lisaa-osaamiskokonaisuus',
          'sijainti': 'osaamiskokonaisuuden-sijainti',
        },
      }],
  };
});

const perusteKoulutustyyppiToteutusSisaltoLisays = computed(() => {
  return {
    [KoulutustyyppiToteutus.kaantajatutkinto]: [
      {
        groupedSisalto: [],
        save: tallennaUusiTaito,
        label: {
          'uusi': 'uusi-taito',
          'lisaa': 'lisaa-taito',
          'sijainti': 'taidon-sijainti',
        },
      },
      {
        groupedSisalto: [],
        save: tallennaUusiTaitotasoasteikko,
        label: {
          'uusi': 'uusi-taitotasoasteikko',
          'lisaa': 'lisaa-taitotasoasteikko',
          'sijainti': 'taitotasoasteikon-sijainti',
        },
      },
    ],
    [KoulutustyyppiToteutus.kielitutkinto]: [
      {
        groupedSisalto: [],
        save: tallennaUusiKielitaito,
        label: {
          'uusi': 'uusi-kielitaito',
          'lisaa': 'lisaa-kielitaito',
          'sijainti': 'kielitaidon-sijainti',
        },
      },
      {
        groupedSisalto: [],
        save: tallennaUusiTaitotasokuvaus,
        label: {
          'uusi': 'uusi-taitotasokuvaus',
          'lisaa': 'lisaa-taitotasokuvaus',
          'sijainti': 'taitotasokuvauksen-sijainti',
        },
      },
      {
        groupedSisalto: [],
        save: tallennaUusiAihealue,
        label: {
          'uusi': 'uusi-aihealue',
          'lisaa': 'lisaa-aihealue',
          'sijainti': 'aihealueen-sijainti',
        },
      },
      {
        groupedSisalto: [],
        save: tallennaUusiTodistusmalli,
        label: {
          'uusi': 'uusi-todistusmalli',
          'lisaa': 'lisaa-todistusmalli',
          'sijainti': 'todistusmallin-sijainti',
        },
      },
    ],
  };
});

const osaamisalat = computed(() => {
  return peruste.value?.osaamisalat;
});

const lisasisaltoLisays = computed(() => {
  return [
    ...(koulutustyypinLisasisaltoLisays.value[peruste.value!.koulutustyyppi!] || []),
    ...(perusteTyyppiSisaltoLisays.value[peruste.value!.tyyppi!] || []),
    ...(perusteKoulutustyyppiToteutusSisaltoLisays.value[peruste.value!.toteutus!] || []),
  ];
});

const makeCall = async (call) => {
  loading.value = true;
  try {
    await call();
  }
  finally {
    loading.value = false;
  }
};

const tallennaUusiTekstikappale = async (otsikko, tekstikappaleIsa, osaamisala) => {
  const tkstore = new TekstikappaleStore(peruste.value!.id!, 0);
  const tallennettu = await tkstore.create(otsikko, tekstikappaleIsa, osaamisala);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: tekstikappaleRoute.value,
    params: {
      tekstiKappaleId: '' + tallennettu!.id,
    },
  });
};

const tallennaUusiOpintokokonaisuus = async (otsikko, tekstikappaleIsa) => {
  const tkstore = new OpintokokonaisuusStore(peruste.value!.id!, 0);
  const tallennettu = await tkstore.create(otsikko, tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'opintokokonaisuus',
    params: {
      opintokokonaisuusId: '' + tallennettu!.id,
    },
  });
};

const tallennaUusiTavoitesisaltoalue = async (otsikko, tekstikappaleIsa) => {
  const tkstore = new TavoitesisaltoalueStore(peruste.value!.id!, 0);
  const tallennettu = await tkstore.create(otsikko, tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'tavoitesisaltoalue',
    params: {
      tavoitesisaltoalueId: '' + tallennettu!.id,
    },
  });
};

const tallennaUusiKoulutuksenOsa = async (otsikko, tekstikappaleIsa) => {
  const tkstore = new KoulutuksenOsaStore(peruste.value!.id!, 0);
  const tallennettu = await tkstore.create(otsikko, tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'koulutuksenosa',
    params: {
      koulutuksenosaId: '' + tallennettu!.id,
    },
  });
};

const tallennaUusiLaajaAlainenOsaaminen = async (otsikko, tekstikappaleIsa) => {
  const tkstore = new LaajaalainenOsaaminenStore(peruste.value!.id!, 0);
  const tallennettu = await tkstore.create(otsikko, tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'laajaalainenosaaminen',
    params: {
      laajaalainenosaaminenId: '' + tallennettu!.id,
    },
  });
};

const tallennaKotoKielitaito = async (otsikko, tekstikappaleIsa) => {
  const tkstore = new KotoKielitaitotasoStore();
  const tallennettu = await tkstore.create(otsikko, tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'koto_kielitaitotaso',
    params: {
      kotokielitaitotasoId: '' + tallennettu!.id,
    },
  });
};

const tallennaKotoOpinto = async (otsikko, tekstikappaleIsa) => {
  const tallennettu = await new KotoOpintoStore().create(otsikko, tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'koto_opinto',
    params: {
      kotoOpintoId: '' + tallennettu!.id,
    },
  });
};

const tallennaUusiKotoLaajaAlainenOsaaminen = async (otsikko, tekstikappaleIsa) => {
  const kotoStore = new KotoLaajaalainenOsaaminenStore(peruste.value!.id!, 0);
  const tallennettu = await kotoStore.create(otsikko, tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'koto_laajaalainenosaaminen',
    params: {
      kotoLaajaalainenOsaaminenId: '' + tallennettu!.id,
    },
  });
};

const tallennaUusiOsaamiskokonaisuus = async (otsikko, tekstikappaleIsa) => {
  const osaamiskokonaisuusStore = new OsaamiskokonaisuusStore(peruste.value!.id!, 0);
  const tallennettu = await osaamiskokonaisuusStore.create(tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'osaamiskokonaisuus',
    params: {
      osaamiskokonaisuusId: '' + tallennettu!.id,
    },
  });
};

const tallennaUusiTaito = async (otsikko, tekstikappaleIsa) => {
  const taitoStore = new KielikaantajanTaitoStore(peruste.value!.id!, 0);
  const tallennettu = await taitoStore.create(tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({ name: 'kaantajataito', params: { kaantajataitoId: '' + tallennettu!.id } });
};

const tallennaUusiTaitotasoasteikko = async (otsikko, tekstikappaleIsa) => {
  const taitotasoasteikkoStore = new KaantajaTaitotasoasteikkoStore(peruste.value!.id!, 0);
  const tallennettu = await taitotasoasteikkoStore.create(tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({ name: 'kaantajataitotasoasteikko', params: { kaantajataitotasoasteikkoId: '' + tallennettu!.id } });
};

const tallennaUusiKielitaito = async (otsikko, tekstikappaleIsa) => {
  const kielitaitoStore = new KaantajaKielitaitoStore(peruste.value!.id!, 0);
  const tallennettu = await kielitaitoStore.create(tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({ name: 'kaantajakielitaito', params: { kaantajakielitaitoId: '' + tallennettu!.id } });
};

const tallennaUusiTaitotasokuvaus = async (otsikko, tekstikappaleIsa) => {
  const taitotasokuvausStore = new KaantajaTaitotasokuvausStore(peruste.value!.id!, 0);
  const tallennettu = await taitotasokuvausStore.create(tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({ name: 'kaantajataitotasokuvaus', params: { kaantajataitotasokuvausId: '' + tallennettu!.id } });
};

const tallennaUusiAihealue = async (otsikko, tekstikappaleIsa) => {
  const aihealueStore = new KaantajaAihealueStore(peruste.value!.id!, 0);
  const tallennettu = await aihealueStore.create(tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({ name: 'kaantajaaihealue', params: { kaantajaaihealueId: '' + tallennettu!.id } });
};

const tallennaUusiTodistusmalli = async (otsikko, tekstikappaleIsa) => {
  const todistusmalliStore = new KaantajaTodistusmalliStore(peruste.value!.id!, 0);
  const tallennettu = await todistusmalliStore.create(tekstikappaleIsa);
  await props.perusteStore.updateNavigation();
  await router.push({ name: 'kaantajatodistusmalli', params: { kaantajatodistusmalliId: '' + tallennettu!.id } });
};

const uusiVaihe = async () => {
  router.push({ name: 'aipevaihe' });
};

const uusiLukioOppiaine = async (oppiaineId?) => {
  router.push({
    name: 'lukio_oppiaine',
    ...(oppiaineId && { query: { parentId: oppiaineId } }),
  });
};

const uusiLukioModuuli = async (oppiaineId) => {
  router.push({
    name: 'moduuli',
    params: {
      oppiaineId,
    },
  });
};

const uusiTaiteenala = async () => {
  const taiteenalaStore = new TaiteenalaStore(peruste.value!.id!, 0);
  const tallennettu = await taiteenalaStore.create();
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'taiteenala',
    params: {
      taiteenalaId: '' + tallennettu!.id,
      uusi: 'uusi',
    },
  });
};

const uusiTaiteenalaVaihe = async (taiteenalaViiteId: number) => {
  const tallennettu = await TaiteenalaVaiheStore.create(taiteenalaViiteId);
  await props.perusteStore.updateNavigation();
  await router.push({
    name: 'taiteenalavaihe',
    params: {
      taiteenalaId: '' + taiteenalaViiteId,
      taiteenalaVaiheId: '' + tallennettu!.id,
      uusi: 'uusi',
    },
  });
};

const uusiPerusopetusoppiaine = async () => {
  const newOppiaine = await PerusopetusOppiaineStore.create(peruste.value!.id!, route.params?.oppiaineId);
  await props.perusteStore.updateNavigation();
  router.push({ name: 'perusopetusoppiaine', params: { oppiaineId: _.toString(newOppiaine.id), uusi: 'uusi' } });
};
</script>

<style lang="scss" scoped>
@import '@shared/styles/_variables';

.navi-button {
  font-size: 14px;
}

.lisasisalto-dropdown :deep(.ep-button) {
  &.dropdown-toggle {
    padding: 0;
    border: 0;

    .navi-button {
      padding-top: 0px;
    }
  }
}

.lisasisalto-dropdown :deep(.dropdown-menu .ep-button) {
  color: $black;
  padding: 0;
}
</style>
