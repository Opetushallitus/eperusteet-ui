import { shallowMount, flushPromises } from '@vue/test-utils';
import { reactive, ref } from 'vue';
import { vi } from 'vitest';
import { globalStubs } from '@shared/utils/__tests__/stubs';
import { Koulutustyyppi } from '@shared/tyypit';
import RouteKoulutuksenOsa from './RouteKoulutuksenOsa.vue';

vi.mock('vue-router', async (importOriginal) => ({
  ...await importOriginal<typeof import('vue-router')>(),
  useRoute: () => ({ params: { koulutuksenosaId: '1' }, query: {} }),
}));

vi.mock('@/stores/KoulutuksenOsaStore', () => ({
  KoulutuksenOsaStore: class {},
}));

vi.mock('@shared/components/EpEditointi/EditointiStore', () => ({
  EditointiStore: class {
    data = { laajuusMinimi: null, laajuusMaksimi: null };
  },
}));

describe('RouteKoulutuksenOsa laaja-alainen osaaminen', () => {
  const data = reactive({
    tavoitteet: [] as Array<{ fi: string }>,
    tavoiteryhmat: [] as Array<{
      id?: number;
      otsikko?: { fi: string };
      tavoitteet: Array<{ fi: string }>;
    }>,
    koulutusOsanKoulutustyyppi: '',
    laajaAlaisenOsaamisenKuvaus: null as { fi?: string | null } | null,
  });
  const isEditing = ref(false);
  const koulutustyyppi = ref<Koulutustyyppi>(Koulutustyyppi.telmavalmentava);

  beforeEach(() => {
    data.laajaAlaisenOsaamisenKuvaus = null;
    data.tavoitteet = [];
    data.tavoiteryhmat = [];
    data.koulutusOsanKoulutustyyppi = '';
    isEditing.value = false;
    koulutustyyppi.value = Koulutustyyppi.telmavalmentava;
  });

  async function render() {
    const wrapper = shallowMount(RouteKoulutuksenOsa, {
      props: {
        perusteStore: {
          perusteId: ref(1),
          peruste: ref({ koulutustyyppi: koulutustyyppi.value }),
          julkaisukielet: ref(['fi']),
          blockUntilInitialized: async () => {},
        } as never,
      },
      global: {
        ...globalStubs,
        provide: { kuvaHandler: null },
        stubs: {
          ...globalStubs.stubs,
          EpKoulutuksenOsaTavoiteryhmat: false,
          EpHeading: false,
          EpEditointi: {
            template: '<div><slot :data="data" :is-editing="isEditing" :validation="{}" /></div>',
            setup: () => ({ data, isEditing }),
          },
          EpFormGroup: {
            props: ['label'],
            template: '<div><span v-if="label">{{ label }}</span><slot name="label" /><slot /></div>',
          },
          EpRadio: {
            props: ['modelValue', 'value'],
            emits: ['update:modelValue'],
            template: '<button :data-value="value" @click="$emit(\'update:modelValue\', value)"><slot /></button>',
          },
        },
      },
    });
    await flushPromises();
    return wrapper;
  }

  it('hides an empty TELMA field in view mode but shows it for editing', async () => {
    const wrapper = await render();
    expect(wrapper.text()).not.toContain('laaja-alainen-osaaminen');

    data.laajaAlaisenOsaamisenKuvaus = { fi: null };
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).not.toContain('laaja-alainen-osaaminen');

    data.laajaAlaisenOsaamisenKuvaus = { fi: '<p>&nbsp;</p>' };
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).not.toContain('laaja-alainen-osaaminen');

    isEditing.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('laaja-alainen-osaaminen');
  });

  it('shows a populated TELMA field and preserves the TUVA view', async () => {
    data.laajaAlaisenOsaamisenKuvaus = { fi: '<p>Osaaminen</p>' };
    const wrapper = await render();
    expect(wrapper.text()).toContain('laaja-alainen-osaaminen');

    data.laajaAlaisenOsaamisenKuvaus = { fi: '<img src="test.png">' };
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('laaja-alainen-osaaminen');

    koulutustyyppi.value = Koulutustyyppi.tutkintoonvalmentava;
    data.laajaAlaisenOsaamisenKuvaus = null;
    const tuva = await render();
    expect(tuva.text()).toContain('laaja-alainen-osaaminen');
  });

  it.each([false, true])('hides central content and assessment for TELMA and shows them for TUVA (isEditing: %s)', async (editing) => {
    isEditing.value = editing;
    data.koulutusOsanKoulutustyyppi = 'tutkintokoulutukseenvalmentava';
    const telma = await render();
    const telmaHeadings = telma.findAll('h3').map(heading => heading.text());
    expect(telmaHeadings).not.toContain('keskeinen-sisalto');
    expect(telmaHeadings).not.toContain('arviointi');

    koulutustyyppi.value = Koulutustyyppi.tutkintoonvalmentava;
    const tuva = await render();
    const tuvaHeadings = tuva.findAll('h3').map(heading => heading.text());
    expect(tuvaHeadings).toContain('keskeinen-sisalto');
    expect(tuvaHeadings).toContain('arviointi');
  });

  it.each([false, true])('hides the TELMA education type field (isEditing: %s)', async (editing) => {
    isEditing.value = editing;
    data.koulutusOsanKoulutustyyppi = 'telma';
    const wrapper = await render();
    expect(wrapper.findAll('span').map(label => label.text())).not.toContain('koulutustyyppi');
    expect(wrapper.find('button[data-value="telma"]').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('koulutustyyppi_32');
  });

  it('keeps the education type options for TUVA', async () => {
    koulutustyyppi.value = Koulutustyyppi.tutkintoonvalmentava;
    isEditing.value = true;
    const tuva = await render();
    expect(tuva.find('button[data-value="telma"]').exists()).toBe(false);
    const valinta = tuva.get('button[data-value="tutkintokoulutukseenvalmentava"]');
    await valinta.trigger('click');
    expect(data.koulutusOsanKoulutustyyppi).toBe('tutkintokoulutukseenvalmentava');
  });

  it('uses the grouped objectives editor only for TELMA and keeps TUVA objectives flat', async () => {
    data.tavoiteryhmat = [
      {
        otsikko: { fi: 'Yhteiskuntataidot' },
        tavoitteet: [{ fi: 'Ensimmäinen tavoite' }],
      },
      {
        otsikko: { fi: 'Opiskelutaidot' },
        tavoitteet: [{ fi: 'Toinen tavoite' }],
      },
    ];
    const telma = await render();
    const text = telma.text();
    const sections = ['osaamistavoitteet', 'Yhteiskuntataidot', 'Ensimmäinen tavoite', 'Opiskelutaidot', 'Toinen tavoite'];
    expect(text.match(/osaamistavoitteet/g)).toHaveLength(1);
    expect(text).not.toContain('opiskelija');
    sections.forEach((section, index) => {
      expect(text.indexOf(section)).toBeGreaterThan(index ? text.indexOf(sections[index - 1]) : -1);
    });
    isEditing.value = true;
    await telma.vm.$nextTick();
    const editor = telma.getComponent({ name: 'EpTelmaTavoitteet' });
    expect(editor.props('modelValue')).toEqual(data.tavoiteryhmat);
    expect(telma.text()).not.toContain('opiskelija');
    const uudetRyhmat = [{ otsikko: { fi: 'Uusi väliotsikko' }, tavoitteet: [{ fi: 'Uusi tavoite' }] }];
    editor.vm.$emit('update:modelValue', uudetRyhmat);
    expect(data.tavoiteryhmat).toEqual(uudetRyhmat);

    koulutustyyppi.value = Koulutustyyppi.tutkintoonvalmentava;
    data.tavoitteet = [{ fi: 'TUVA tavoite' }];
    data.tavoiteryhmat = [];
    isEditing.value = false;
    const tuva = await render();
    expect(tuva.text()).toContain('TUVA tavoite');
    expect(tuva.text()).not.toContain('Yhteiskuntataidot');
    data.tavoitteet = [];
    isEditing.value = true;
    await tuva.vm.$nextTick();
    expect(tuva.findComponent({ name: 'EpTelmaTavoitteet' }).exists()).toBe(false);
    expect(tuva.get('h4').text()).toBe('opiskelija');
    expect(tuva.find('ep-button-stub[icon="add"]').exists()).toBe(true);
  });

  it('shows TELMA objectives as unset when there are no objective groups', async () => {
    const wrapper = await render();
    expect(wrapper.find('h4').exists()).toBe(false);
    expect(wrapper.get('h3 + div p').text()).toBe('ei-asetettu');
  });

  it('shows the heading above a nonempty TUVA objective list in view mode', async () => {
    koulutustyyppi.value = Koulutustyyppi.tutkintoonvalmentava;
    const wrapper = await render();
    expect(wrapper.find('h4').exists()).toBe(false);
    expect(wrapper.get('h3 + div p').text()).toBe('ei-asetettu');

    data.tavoitteet = [{ fi: 'Tavoite' }];
    await wrapper.vm.$nextTick();
    expect(wrapper.get('h4').text()).toBe('opiskelija');
    expect(wrapper.get('h4 + ul').text()).toBe('Tavoite');
  });
});
